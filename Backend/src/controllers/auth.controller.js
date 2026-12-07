const bcrypt = require("bcryptjs");
const crypto = require("node:crypto");
const jwt = require("jsonwebtoken");
const AuthSession = require("../models/authSession.model");
const User = require("../models/user.model");
const ApiError = require("../utils/ApiError");
const models = require("../models");
const { defaultSettings, resources, actions } = require("../utils/defaultSettings");
const { validatePassword } = require("../utils/passwordPolicy");
const { generateSecret, encryptSecret, decryptSecret, verifyCode, getOtpAuthUrl } = require("../utils/totp");

const administratorRoles = ["admin", "super-admin", "hospital-admin"];

function getPermissions(role, storedPermissions) {
  if (role === "admin" || role === "super-admin") {
    return Object.fromEntries(resources.map((resource) => [
      resource,
      Object.fromEntries(actions.map((action) => [action, true])),
    ]));
  }
  if (role === "staff") {
    return Object.fromEntries(resources.map((resource) => [
      resource,
      { read: true, create: true, update: true, delete: false },
    ]));
  }
  const configured = storedPermissions && storedPermissions[role] || {};
  const defaults = defaultSettings.rolesPermissions[role] || {};
  return Object.fromEntries(resources.map((resource) => [
    resource,
    Object.fromEntries(actions.map((action) => {
      const value = configured[resource] && configured[resource][action];
      return [action, typeof value === "boolean" ? value : Boolean(defaults[resource] && defaults[resource][action])];
    })),
  ]));
}

async function createAuthData(user, req) {
  const settings = await models.settings.Model.findOne({ settingId: defaultSettings.settingId })
    .select("systemSettings.security rolesPermissions")
    .lean();
  const rawTimeout = Number(settings && settings.systemSettings && settings.systemSettings.security &&
    settings.systemSettings.security.sessionTimeoutMinutes);
  const timeoutMinutes = Math.max(5, Math.min(Number.isFinite(rawTimeout) && rawTimeout > 0 ? rawTimeout : 480, 10080));
  const tokenId = crypto.randomUUID();
  const expiresAt = new Date(Date.now() + timeoutMinutes * 60 * 1000);
  await AuthSession.create({
    userId: user._id,
    tokenId,
    ipAddress: req.ip,
    userAgent: req.get("user-agent") || "",
    expiresAt,
  });
  const token = jwt.sign(
    { sub: user.id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: timeoutMinutes * 60, issuer: "medicore-api", jwtid: tokenId },
  );
  return {
    token,
    user: {
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      role: user.role,
      status: user.status,
      twoFactorEnabled: user.twoFactorEnabled,
      permissions: getPermissions(user.role, settings && settings.rolesPermissions || defaultSettings.rolesPermissions),
    },
  };
}

async function register(req, res) {
  const { fullName, email, password } = req.body;
  if (typeof fullName !== "string" || !fullName.trim() || typeof email !== "string" || typeof password !== "string") {
    throw new ApiError(400, "Full name, email and password are required");
  }
  await validatePassword(password);

  const normalizedEmail = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    throw new ApiError(400, "Enter a valid email address");
  }
  if (await User.exists({ email: normalizedEmail })) {
    throw new ApiError(409, "An account with this email already exists");
  }

  const activeAdministrator = await User.exists({
    role: { $in: administratorRoles },
    status: "Active",
  });
  let initialAdministrator = false;
  if (!activeAdministrator) {
    try {
      const claim = await models.settings.Model.findOneAndUpdate(
        {
          settingId: defaultSettings.settingId,
          "userManagement.initialAdminCreated": { $ne: true },
        },
        { $set: { settingId: defaultSettings.settingId, "userManagement.initialAdminCreated": true } },
        { new: true, upsert: true, setDefaultsOnInsert: true },
      );
      initialAdministrator = Boolean(claim);
    } catch (error) {
      if (error.code !== 11000) throw error;
    }
  }
  const user = await User.create({
    fullName: fullName.trim(),
    email: normalizedEmail,
    passwordHash: await bcrypt.hash(password, 12),
    role: initialAdministrator ? "admin" : "receptionist",
  });
  res.status(201).json({ data: await createAuthData(user, req) });
}

async function login(req, res) {
  const { email, password, twoFactorCode } = req.body;
  if (typeof email !== "string" || typeof password !== "string") {
    throw new ApiError(400, "Email and password are required");
  }
  const user = await User.findOne({ email: email.trim().toLowerCase() }).select("+passwordHash +twoFactorSecret");
  if (!user || user.status === "Inactive" || !(await bcrypt.compare(password, user.passwordHash))) {
    throw new ApiError(401, "Invalid email or password");
  }
  if (user.twoFactorEnabled) {
    if (!user.twoFactorSecret) throw new ApiError(401, "Two-factor authentication needs to be set up again");
    const secret = decryptSecret(user.twoFactorSecret);
    if (!verifyCode(secret, twoFactorCode)) throw new ApiError(401, "Enter a valid authenticator code");
  }
  user.lastLoginAt = new Date();
  user.loginHistory.push({ loggedInAt: user.lastLoginAt, ipAddress: req.ip, userAgent: req.get("user-agent") || "" });
  user.loginHistory = user.loginHistory.slice(-20);
  await user.save();
  res.json({ data: await createAuthData(user, req) });
}

async function getCurrentUser(req, res) {
  const { user } = req;
  const settings = await models.settings.Model.findOne({ settingId: defaultSettings.settingId })
    .select("rolesPermissions")
    .lean();
  res.json({
    data: {
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      role: user.role,
      status: user.status,
      twoFactorEnabled: user.twoFactorEnabled,
      permissions: getPermissions(user.role, settings && settings.rolesPermissions || defaultSettings.rolesPermissions),
    },
  });
}

async function changePassword(req, res) {
  const { currentPassword, newPassword } = req.body;
  if (typeof currentPassword !== "string") throw new ApiError(400, "Current password is required");
  const user = await User.findById(req.user._id).select("+passwordHash");
  if (!user || !(await bcrypt.compare(currentPassword, user.passwordHash))) {
    throw new ApiError(401, "Current password is incorrect");
  }
  await validatePassword(newPassword);
  user.passwordHash = await bcrypt.hash(newPassword, 12);
  user.passwordUpdatedAt = new Date();
  await user.save();
  await AuthSession.deleteMany({ userId: user._id });
  res.json({ data: { message: "Password changed. Sign in again with your new password." } });
}

async function listSessions(req, res) {
  const sessions = await AuthSession.find({ userId: req.user._id, expiresAt: { $gt: new Date() } })
    .select("ipAddress userAgent createdAt lastSeenAt expiresAt tokenId")
    .sort({ lastSeenAt: -1 })
    .lean();
  res.json({
    data: sessions.map((session) => ({
      id: session._id,
      ipAddress: session.ipAddress,
      userAgent: session.userAgent,
      createdAt: session.createdAt,
      lastSeenAt: session.lastSeenAt,
      expiresAt: session.expiresAt,
      current: session.tokenId === req.authSession.tokenId,
    })),
  });
}

async function revokeSession(req, res) {
  const result = await AuthSession.deleteOne({ _id: req.params.id, userId: req.user._id });
  if (result.deletedCount === 0) throw new ApiError(404, "Session not found");
  res.status(204).end();
}

async function logout(req, res) {
  await AuthSession.deleteOne({ _id: req.authSession._id, userId: req.user._id });
  res.status(204).end();
}

async function getLoginHistory(req, res) {
  const user = await User.findById(req.user._id).select("loginHistory").lean();
  res.json({ data: user ? user.loginHistory.slice().reverse() : [] });
}

async function setupTwoFactor(req, res) {
  if (req.user.twoFactorEnabled) throw new ApiError(409, "Two-factor authentication is already enabled");
  const secret = generateSecret();
  const user = await User.findById(req.user._id).select("+twoFactorSecret");
  user.twoFactorSecret = encryptSecret(secret);
  await user.save();
  res.json({ data: { secret, otpAuthUrl: getOtpAuthUrl(secret, user.email) } });
}

async function enableTwoFactor(req, res) {
  const user = await User.findById(req.user._id).select("+twoFactorSecret");
  if (!user || !user.twoFactorSecret) throw new ApiError(400, "Start two-factor setup before enabling it");
  if (!verifyCode(decryptSecret(user.twoFactorSecret), req.body.code)) {
    throw new ApiError(400, "Authenticator code is not valid");
  }
  user.twoFactorEnabled = true;
  await user.save();
  res.json({ data: { twoFactorEnabled: true } });
}

async function disableTwoFactor(req, res) {
  const user = await User.findById(req.user._id).select("+passwordHash +twoFactorSecret");
  if (!user || !user.twoFactorEnabled) throw new ApiError(400, "Two-factor authentication is not enabled");
  if (typeof req.body.password !== "string" || !(await bcrypt.compare(req.body.password, user.passwordHash))) {
    throw new ApiError(401, "Password is incorrect");
  }
  if (!verifyCode(decryptSecret(user.twoFactorSecret), req.body.code)) {
    throw new ApiError(400, "Authenticator code is not valid");
  }
  user.twoFactorEnabled = false;
  user.twoFactorSecret = undefined;
  await user.save();
  res.json({ data: { twoFactorEnabled: false } });
}

module.exports = {
  register,
  login,
  getCurrentUser,
  changePassword,
  listSessions,
  revokeSession,
  logout,
  getLoginHistory,
  setupTwoFactor,
  enableTwoFactor,
  disableTwoFactor,
};
