const models = require("../models");
const Patient = require("../models/patient.model");
const ApiError = require("../utils/ApiError");
const { defaultSettings, managedRoles, resources, actions } = require("../utils/defaultSettings");

const settingId = "HOSPITAL_SETTINGS";
const rootFields = [
  "hospitalName",
  "hospitalLogo",
  "hospitalAddress",
  "contactInformation",
  "userManagement",
  "rolesPermissions",
  "notificationSettings",
  "systemSettings",
];

function isObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function mergeObjects(base, source) {
  const result = { ...base };
  for (const [key, value] of Object.entries(source || {})) {
    if (isObject(base[key])) {
      result[key] = isObject(value) ? mergeObjects(base[key], value) : base[key];
    } else {
      result[key] = value;
    }
  }
  return result;
}

function validatePermissions(permissions) {
  if (!isObject(permissions)) throw new ApiError(400, "Roles & permissions must be an object");
  for (const [role, rolePermissions] of Object.entries(permissions)) {
    if (!managedRoles.includes(role) || !isObject(rolePermissions)) {
      throw new ApiError(400, "Invalid role permissions");
    }
    for (const [resource, permission] of Object.entries(rolePermissions)) {
      if (!resources.includes(resource) || !isObject(permission)) {
        throw new ApiError(400, "Invalid resource permissions");
      }
      for (const [action, enabled] of Object.entries(permission)) {
        if (!actions.includes(action) || typeof enabled !== "boolean") {
          throw new ApiError(400, "Resource permissions must be boolean values");
        }
      }
    }
  }
}

async function findSettings() {
  const Model = models.settings.Model;
  return (await Model.findOne({ settingId }).lean())
    || await Model.findOne().sort({ createdAt: 1 }).lean();
}

async function getSettings(req, res) {
  const stored = await findSettings();
  const data = mergeObjects(defaultSettings, stored || {});
  res.json({ data });
}

async function updateSettings(req, res) {
  const body = req.body;
  if (Object.keys(body).some((key) => !rootFields.includes(key))) {
    throw new ApiError(400, "Settings contain unsupported fields");
  }
  if (body.hospitalName !== undefined && (typeof body.hospitalName !== "string" || !body.hospitalName.trim())) {
    throw new ApiError(400, "Hospital name is required");
  }
  if (body.contactInformation !== undefined && !isObject(body.contactInformation)) {
    throw new ApiError(400, "Contact information must be an object");
  }
  if (body.notificationSettings !== undefined && !isObject(body.notificationSettings)) {
    throw new ApiError(400, "Notification settings must be an object");
  }
  if (body.systemSettings !== undefined && !isObject(body.systemSettings)) {
    throw new ApiError(400, "System settings must be an object");
  }
  if (body.systemSettings && body.systemSettings.security !== undefined) {
    const security = body.systemSettings.security;
    if (!isObject(security)) throw new ApiError(400, "Security settings must be an object");
    const timeout = Number(security.sessionTimeoutMinutes);
    if (!Number.isInteger(timeout) || timeout < 5 || timeout > 10080) {
      throw new ApiError(400, "Session timeout must be between 5 minutes and 7 days");
    }
  }
  if (body.userManagement !== undefined && !isObject(body.userManagement)) {
    throw new ApiError(400, "User management settings must be an object");
  }
  if (body.rolesPermissions !== undefined) validatePermissions(body.rolesPermissions);

  const Model = models.settings.Model;
  const existing = await findSettings();
  const query = existing ? { _id: existing._id } : { settingId };
  const updates = { ...body, settingId };
  const data = await Model.findOneAndUpdate(
    query,
    { $set: updates },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true, strict: "throw" },
  ).lean();
  res.json({ data: mergeObjects(defaultSettings, data) });
}

async function exportBackup(req, res) {
  const exportedAt = new Date();
  const savedSettings = await findSettings();
  const query = savedSettings ? { _id: savedSettings._id } : { settingId };
  await models.settings.Model.findOneAndUpdate(
    query,
    { $set: { settingId, "systemSettings.backup.lastBackup": exportedAt.toISOString() } },
    { upsert: true, setDefaultsOnInsert: true },
  );

  const records = {};
  const entries = Object.entries(models).filter(([resource]) => resource !== "settings");
  const results = await Promise.all(entries.map(async ([resource, definition]) => [
    resource,
    await definition.Model.find().lean(),
  ]));
  for (const [resource, data] of results) records[resource] = data;
  records.patients = await Patient.find().lean();
  records.settings = await models.settings.Model.find().lean();
  records.users = await require("../models/user.model")
    .find()
    .select("fullName email role status createdAt lastLoginAt twoFactorEnabled")
    .lean();
  res.setHeader("Content-Type", "application/json");
  res.setHeader("Content-Disposition", `attachment; filename="medicore-backup-${exportedAt.toISOString().slice(0, 10)}.json"`);
  res.json({ exportedAt, records });
}

module.exports = { getSettings, updateSettings, exportBackup };
