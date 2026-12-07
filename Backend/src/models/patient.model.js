const mongoose = require("mongoose");

const patientSchema = new mongoose.Schema({
  patientId: { type: String, unique: true, index: true },
  firstName: { type: String, required: true, trim: true },
  lastName: { type: String, required: true, trim: true },
  dateOfBirth: Date,
  gender: { type: String, enum: ["Male", "Female", "Other"] },
  bloodGroup: { type: String, enum: ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"] },
  phoneNumber: { type: String, required: true, trim: true },
  emailAddress: { type: String, trim: true, lowercase: true },
  cnic: { type: String, trim: true },
  address: { type: String, trim: true },
  city: { type: String, trim: true },
  emergencyContactName: { type: String, trim: true },
  emergencyContactNumber: { type: String, trim: true },
  allergies: mongoose.Schema.Types.Mixed,
  existingMedicalConditions: mongoose.Schema.Types.Mixed,
  profilePicture: { type: String, trim: true },
  status: { type: String, enum: ["Active", "Inactive"], default: "Active" },
}, { timestamps: true, strict: "throw" });

patientSchema.pre("validate", function assignPatientId() {
  if (!this.patientId) {
    this.patientId = `PT-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
  }
});

module.exports = mongoose.models.Patient || mongoose.model("Patient", patientSchema);
