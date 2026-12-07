const mongoose = require("mongoose");

const { Schema } = mongoose;
const str = (options = {}) => ({ type: String, trim: true, ...options });
const num = (options = {}) => ({ type: Number, min: 0, ...options });
const date = (options = {}) => ({ type: Date, ...options });
const mixed = () => ({ type: Schema.Types.Mixed });

const definitions = {
  doctors: {
    model: "Doctor",
    prefix: "DR",
    fields: {
      firstName: str({ required: true }), lastName: str({ required: true }),
      profileImage: str(), gender: str({ enum: ["Male", "Female", "Other"] }),
      dateOfBirth: date(), phoneNumber: str({ required: true }),
      email: str({ lowercase: true }), cnic: str(), qualification: str(),
      specialization: str({ required: true }), department: str(), experience: num(),
      licenseNumber: str(), consultationFee: num(), availableDays: mixed(),
      availableTime: str(), address: str(), joiningDate: date(),
      availability: str({ default: "Available", enum: ["Available", "In Surgery", "On Break", "Unavailable"] }),
      status: str({ default: "Active", enum: ["Active", "Inactive"] }),
    },
    search: ["firstName", "lastName", "specialization", "department", "phoneNumber", "doctorId"],
    unique: ["doctorId"],
  },
  departments: {
    model: "Department",
    prefix: "DP",
    fields: {
      departmentName: str({ required: true }), departmentDescription: str(),
      departmentHead: str(), assignedDoctors: mixed(), totalDoctors: num(),
      locationFloor: str(), contactNumber: str(),
      status: str({ default: "Active", enum: ["Active", "Inactive"] }),
    },
    search: ["departmentName", "departmentHead", "locationFloor", "departmentId"],
    unique: ["departmentId"],
  },
  appointments: {
    model: "Appointment",
    prefix: "APT",
    fields: {
      patientId: str(), patientName: str({ required: true }), doctorId: str(),
      doctorName: str({ required: true }), department: str(),
      appointmentDate: date({ required: true }), appointmentTime: str({ required: true }),
      appointmentType: str(), reasonForVisit: str(), notes: str(),
      consultationFee: num(),
      status: str({ default: "Pending", enum: ["Pending", "Confirmed", "Checked In", "In Progress", "Completed", "Cancelled", "No Show"] }),
    },
    search: ["appointmentId", "patientName", "patientId", "doctorName", "department", "status"],
    unique: ["appointmentId"],
  },
  staff: {
    model: "Staff",
    prefix: "EMP",
    fields: {
      fullName: str({ required: true }), profilePicture: str(),
      gender: str({ enum: ["Male", "Female", "Other"] }), phone: str({ required: true }),
      email: str({ lowercase: true }), cnic: str(), designation: str(),
      department: str(), qualification: str(), joiningDate: date(), salary: num(),
      shift: str(), address: str(),
      employmentStatus: str({ default: "Active", enum: ["Active", "Inactive", "On Leave"] }),
      staffType: str({ enum: ["Nurse", "Receptionist", "Pharmacist", "Lab Technician", "Accountant", "Security Guard", "Hospital Administrator", "Ward Assistant"] }),
    },
    search: ["employeeId", "fullName", "designation", "department", "phone", "email"],
    unique: ["employeeId"],
  },
  nurses: {
    model: "Nurse",
    prefix: "NR",
    fields: {
      nurseName: str({ required: true }), qualification: str(), licenseNumber: str(),
      assignedWard: str(), assignedDoctor: str(), shift: str(), phone: str({ required: true }),
      email: str({ lowercase: true }), experience: num(), availability: str(),
      status: str({ default: "Active", enum: ["Active", "Inactive", "On Leave"] }),
    },
    search: ["nurseId", "nurseName", "assignedWard", "assignedDoctor", "phone", "email"],
    unique: ["nurseId"],
  },
  "medical-records": {
    model: "MedicalRecord",
    prefix: "MR",
    fields: {
      patientId: str({ required: true }), patientName: str({ required: true }),
      doctorId: str(), doctorName: str({ required: true }), visitDate: date({ required: true }),
      symptoms: str(), diagnosis: str(), prescriptions: mixed(), treatmentPlan: str(),
      followUpDate: date(), allergies: mixed(), medicalHistory: str(),
      bloodPressure: str(), temperature: num(), heartRate: num(),
      weight: num(), height: num(), notes: str(), attachments: mixed(),
    },
    search: ["recordId", "patientId", "patientName", "doctorName", "diagnosis"],
    unique: ["recordId"],
  },
  prescriptions: {
    model: "Prescription",
    prefix: "RX",
    fields: {
      patientName: str({ required: true }), doctorName: str({ required: true }),
      diagnosis: str(), medicineName: str({ required: true }), dosage: str(),
      frequency: str(), duration: str(), quantity: num(), instructions: str(),
      prescriptionDate: date(), followUpDate: date(),
    },
    search: ["prescriptionId", "patientName", "doctorName", "medicineName", "diagnosis"],
    unique: ["prescriptionId"],
  },
  laboratory: {
    model: "LabTest",
    prefix: "LAB",
    fields: {
      patientId: str(), patientName: str({ required: true }),
      doctorId: str(), doctorName: str(), testName: str({ required: true }),
      testCategory: str(), sampleType: str(), testDate: date(), price: num(),
      result: str(), normalRange: str(), remarks: str(),
      labTechnician: str(), reportFile: str(),
      testStatus: str({ default: "Pending", enum: ["Pending", "In Progress", "Completed", "Cancelled"] }),
    },
    search: ["testId", "patientName", "doctorName", "testName", "testCategory", "testStatus"],
    unique: ["testId"],
  },
  pharmacy: {
    model: "Medicine",
    prefix: "MED",
    fields: {
      medicineName: str({ required: true }), genericName: str(), category: str(),
      manufacturer: str(), batchNumber: str(), purchasePrice: num(),
      sellingPrice: num(), availableStock: num({ default: 0 }),
      expiryDate: date(), supplier: str(),
      status: str({ default: "In Stock", enum: ["In Stock", "Low Stock", "Out of Stock", "Expired"] }),
    },
    search: ["medicineId", "medicineName", "genericName", "category", "manufacturer", "batchNumber", "supplier"],
    unique: ["medicineId"],
  },
  billing: {
    model: "Invoice",
    prefix: "INV",
    fields: {
      patientName: str({ required: true }), patientId: str(),
      items: mixed(),
      appointmentCharges: num(), consultationFee: num(), labCharges: num(),
      medicineCharges: num(), roomCharges: num(), otherCharges: num(),
      discount: num(), tax: num(), totalAmount: num({ required: true }),
      paidAmount: num(), remainingBalance: num(),
      paymentMethod: str({ enum: ["Cash", "Card", "Online", "Bank Transfer", "Insurance"] }),
      paymentStatus: str({ default: "Unpaid", enum: ["Paid", "Unpaid", "Partial", "Refunded"] }),
      invoiceDate: date({ default: Date.now }),
    },
    search: ["invoiceId", "patientName", "patientId", "paymentStatus"],
    unique: ["invoiceId"],
  },
  rooms: {
    model: "Room",
    prefix: "RM",
    fields: {
      roomNumber: str({ required: true }), roomType: str(), floor: str(),
      bedCapacity: num(), availableBeds: num(), occupiedBeds: num(),
      roomCharges: num(),
      status: str({ default: "Available", enum: ["Available", "Occupied", "Reserved", "Maintenance"] }),
    },
    search: ["roomId", "roomNumber", "roomType", "floor", "status"],
    unique: ["roomId"],
  },
  emergency: {
    model: "EmergencyCase",
    prefix: "EC",
    fields: {
      patientName: str({ required: true }), patientAge: num(),
      gender: str({ enum: ["Male", "Female", "Other"] }), contactNumber: str(),
      emergencyType: str({ required: true }), arrivalDateTime: date({ default: Date.now }),
      assignedDoctor: str(), assignedNurse: str(),
      priority: str({ default: "Medium", enum: ["Critical", "High", "Medium", "Low"] }),
      treatmentStatus: str(), notes: str(),
    },
    search: ["emergencyId", "patientName", "emergencyType", "assignedDoctor", "priority", "treatmentStatus"],
    unique: ["emergencyId"],
  },
  reports: {
    model: "Report",
    prefix: "RPT",
    fields: {
      reportType: str({ required: true, enum: ["Patient Registration", "Appointments", "Doctor Performance", "Department", "Revenue", "Expense", "Pharmacy Stock", "Laboratory", "Bed Occupancy", "Staff"] }),
      dateFrom: date(), dateTo: date(), department: str(),
      generatedBy: str(),
      status: str({ default: "Ready", enum: ["Ready", "Processing", "Failed"] }),
    },
    search: ["reportId", "reportType", "department", "generatedBy", "status"],
    unique: ["reportId"],
  },
  settings: {
    model: "HospitalSetting",
    prefix: "SET",
    fields: {
      hospitalName: str(), hospitalLogo: str(), hospitalAddress: str(),
      contactInformation: mixed(), userManagement: mixed(),
      rolesPermissions: mixed(), notificationSettings: mixed(), systemSettings: mixed(),
    },
    search: ["settingId", "hospitalName"],
    unique: ["settingId"],
  },
};

const models = {};
const identifierOverrides = {
  staff: "employeeId",
  laboratory: "testId",
  pharmacy: "medicineId",
  "medical-records": "recordId",
};
for (const [resource, definition] of Object.entries(definitions)) {
  const identifier = identifierOverrides[resource] || `${resource.replace(/-([a-z])/g, (_, letter) => letter.toUpperCase()).replace(/s$/, "")}Id`;
  const fields = { [identifier]: str({ unique: true, index: true }), ...definition.fields };
  const schema = new Schema(fields, { timestamps: true, strict: "throw" });
  schema.pre("validate", function assignIdentifier() {
    if (!this[identifier]) {
      this[identifier] = `${definition.prefix}-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
    }
  });
  models[resource] = {
    Model: mongoose.models[definition.model] || mongoose.model(definition.model, schema),
    search: definition.search,
  };
}

module.exports = models;
