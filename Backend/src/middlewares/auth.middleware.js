const jwt = require("jsonwebtoken");
const AuthSession = require("../models/authSession.model");
const User = require("../models/user.model");
const ApiError = require("../utils/ApiError");
const { defaultSettings } = require("../utils/defaultSettings");

const administratorRoles = ["admin", "super-admin", "hospital-admin"];

async function requireAuth(req, res, next) {
  const authorization = req.get("authorization");
  if (!authorization || !authorization.startsWith("Bearer ")) {
    return next(new ApiError(401, "Authentication required"));
  }

  try {
    const payload = jwt.verify(authorization.slice(7), process.env.JWT_SECRET, { issuer: "medicore-api" });
    const user = await User.findById(payload.sub);
    if (!user || user.status === "Inactive" || !payload.jti) {
      return next(new ApiError(401, "Authentication required"));
    }
    const session = await AuthSession.findOne({ tokenId: payload.jti, userId: user._id, expiresAt: { $gt: new Date() } });
    if (!session) return next(new ApiError(401, "Session expired. Please sign in again"));
    session.lastSeenAt = new Date();
    await session.save();
    req.user = user;
    req.authSession = session;
    next();
  } catch (error) {
    if (error.name === "TokenExpiredError" || error.name === "JsonWebTokenError") {
      return next(new ApiError(401, "Invalid or expired token"));
    }
    next(error);
  }
}

function requireAdmin(req, res, next) {
  if (!req.user || !administratorRoles.includes(req.user.role)) {
    return next(new ApiError(403, "Administrator access required"));
  }
  next();
}

function requirePermission(resource, action) {
  return async function checkPermission(req, res, next) {
    if (!req.user) return next(new ApiError(401, "Authentication required"));
    if (req.user.role === "admin" || req.user.role === "super-admin") return next();
    if (req.user.role === "staff" && action !== "delete") return next();

    try {
      const settings = require("../models").settings.Model;
      const document = await settings.findOne({ settingId: "HOSPITAL_SETTINGS" })
        .select("rolesPermissions")
        .lean();
      const configured = document && document.rolesPermissions &&
        document.rolesPermissions[req.user.role] &&
        document.rolesPermissions[req.user.role][resource] &&
        document.rolesPermissions[req.user.role][resource][action];
      const fallback = defaultSettings.rolesPermissions[req.user.role] &&
        defaultSettings.rolesPermissions[req.user.role][resource] &&
        defaultSettings.rolesPermissions[req.user.role][resource][action];
      const allowed = typeof configured === "boolean" ? configured : fallback === true;
      if (!allowed) return next(new ApiError(403, "You do not have permission to perform this action"));
      next();
    } catch (error) {
      next(error);
    }
  };
}

module.exports = { requireAuth, requireAdmin, requirePermission };
