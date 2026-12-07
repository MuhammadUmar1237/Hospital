const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const AuthSession = require("../models/authSession.model");
const User = require("../models/user.model");
const ApiError = require("../utils/ApiError");
const { managedRoles } = require("../utils/defaultSettings");
const { validatePassword } = require("../utils/passwordPolicy");

const userFields = "fullName email role status createdAt lastLoginAt twoFactorEnabled";
const administratorRoles = ["admin", "super-admin", "hospital-admin"];
const allowedUpdateFields = ["fullName", "email", "role", "status", "password"];

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

async function listUsers(req, res) {
  const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
  const filter = search
    ? { $or: [{ fullName: new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i") }, { email: new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i") }] }
    : {};
  const data = await User.find(filter).select(userFields).sort({ createdAt: -1 }).lean();
  res.json({ data, total: await User.countDocuments(filter) });
}

async function createUser(req, res) {
  const { fullName, email, password, role } = req.body;
  if (Object.keys(req.body).some((key) => !["fullName", "email", "password", "role"].includes(key))) {
    throw new ApiError(400, "User data contains unsupported fields");
  }
  if (typeof fullName !== "string" || !fullName.trim() || typeof email !== "string" || typeof role !== "string") {
    throw new ApiError(400, "Full name, email and role are required");
  }
  const normalizedEmail = email.trim().toLowerCase();
  if (!isValidEmail(normalizedEmail)) throw new ApiError(400, "Enter a valid email address");
  if (!managedRoles.includes(role)) throw new ApiError(400, "Choose a valid user role");
  await validatePassword(password);
  if (await User.exists({ email: normalizedEmail })) throw new ApiError(409, "An account with this email already exists");

  const user = await User.create({
    fullName: fullName.trim(),
    email: normalizedEmail,
    passwordHash: await bcrypt.hash(password, 12),
    role,
    status: "Active",
  });
  res.status(201).json({ data: safeUser(user) });
}

async function updateUser(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) throw new ApiError(400, "Invalid user ID");
  if (Object.keys(req.body).some((key) => !allowedUpdateFields.includes(key))) {
    throw new ApiError(400, "User data contains unsupported fields");
  }
  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, "User not found");

  const { fullName, email, role, status, password } = req.body;
  const updates = {};
  if (fullName !== undefined) {
    if (typeof fullName !== "string" || !fullName.trim()) throw new ApiError(400, "Full name is required");
    updates.fullName = fullName.trim();
  }
  if (email !== undefined) {
    if (typeof email !== "string" || !isValidEmail(email.trim())) throw new ApiError(400, "Enter a valid email address");
    const normalizedEmail = email.trim().toLowerCase();
    if (await User.exists({ email: normalizedEmail, _id: { $ne: user._id } })) {
      throw new ApiError(409, "An account with this email already exists");
    }
    updates.email = normalizedEmail;
  }
  if (role !== undefined) {
    if (typeof role !== "string" || !managedRoles.includes(role)) throw new ApiError(400, "Choose a valid user role");
    updates.role = role;
  }
  if (status !== undefined) {
    if (!["Active", "Inactive"].includes(status)) throw new ApiError(400, "Choose a valid user status");
    updates.status = status;
  }
  if (password !== undefined) {
    await validatePassword(password);
    updates.passwordHash = await bcrypt.hash(password, 12);
    updates.passwordUpdatedAt = new Date();
  }

  const nextRole = updates.role || user.role;
  const nextStatus = updates.status || user.status;
  if (String(user._id) === String(req.user._id) && (nextRole !== user.role || nextStatus !== user.status)) {
    throw new ApiError(400, "You cannot change your own role or status");
  }
  if (administratorRoles.includes(user.role) && (!administratorRoles.includes(nextRole) || nextStatus !== "Active")) {
    const activeAdministrators = await User.countDocuments({
      _id: { $ne: user._id },
      role: { $in: administratorRoles },
      status: "Active",
    });
    if (activeAdministrators === 0) throw new ApiError(409, "At least one active administrator must remain");
  }

  Object.assign(user, updates);
  await user.save();
  if (updates.status === "Inactive" || updates.passwordHash) {
    await AuthSession.deleteMany({ userId: user._id });
  }
  res.json({ data: safeUser(user) });
}

function safeUser(user) {
  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    role: user.role,
    status: user.status,
    createdAt: user.createdAt,
    lastLoginAt: user.lastLoginAt,
    twoFactorEnabled: user.twoFactorEnabled,
  };
}

module.exports = { listUsers, createUser, updateUser };
