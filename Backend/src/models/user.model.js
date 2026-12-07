const mongoose = require("mongoose");

const loginHistorySchema = new mongoose.Schema({
  loggedInAt: { type: Date, required: true },
  ipAddress: { type: String, trim: true, maxlength: 100 },
  userAgent: { type: String, trim: true, maxlength: 500 },
}, { _id: false });

const userSchema = new mongoose.Schema({
  fullName: { type: String, required: true, trim: true, maxlength: 120 },
  email: { type: String, required: true, trim: true, lowercase: true, unique: true, index: true },
  passwordHash: { type: String, required: true, select: false },
  role: {
    type: String,
    required: true,
    enum: ["admin", "staff", "super-admin", "hospital-admin", "doctor", "receptionist", "nurse", "pharmacist", "lab-technician", "accountant"],
    default: "staff",
  },
  status: { type: String, required: true, enum: ["Active", "Inactive"], default: "Active" },
  twoFactorEnabled: { type: Boolean, default: false },
  twoFactorSecret: { type: String, select: false },
  passwordUpdatedAt: { type: Date },
  loginHistory: { type: [loginHistorySchema], default: [] },
}, { timestamps: true });

module.exports = mongoose.models.User || mongoose.model("User", userSchema);
