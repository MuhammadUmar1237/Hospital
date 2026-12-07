export type ModuleConfig = {
  title: string;
  subtitle: string;
  fields: string[];
  columns: string[];
  required: string[];
};

export const moduleConfig: Record<string, ModuleConfig> = {
  patients: {
    title: "Patients", subtitle: "Patient registration and records",
    fields: ["First Name", "Last Name", "Date of Birth", "Gender", "Blood Group", "Phone Number", "Email Address", "CNIC / Identification Number", "Address", "City", "Emergency Contact Name", "Emergency Contact Number", "Allergies", "Existing Medical Conditions", "Profile Picture"],
    columns: ["Patient ID", "Patient", "Phone Number", "Blood Group", "Gender", "Status"],
    required: ["firstName", "lastName", "phoneNumber"],
  },
  doctors: {
    title: "Doctors", subtitle: "Doctor directory and schedules",
    fields: ["First Name", "Last Name", "Profile Image", "Gender", "Date of Birth", "Phone Number", "Email", "CNIC", "Qualification", "Specialization", "Department", "Experience", "License / Registration Number", "Consultation Fee", "Available Days", "Available Time", "Address", "Joining Date"],
    columns: ["Doctor ID", "Name", "Specialization", "Department", "Phone Number", "Availability"],
    required: ["firstName", "lastName", "phoneNumber", "specialization"],
  },
  departments: {
    title: "Departments", subtitle: "Hospital departments",
    fields: ["Department Name", "Department Description", "Department Head", "Assigned Doctors", "Total Doctors", "Location / Floor", "Contact Number", "Status"],
    columns: ["Department ID", "Department Name", "Department Head", "Total Doctors", "Location / Floor", "Status"],
    required: ["departmentName"],
  },
  appointments: {
    title: "Appointments", subtitle: "Manage patient appointments",
    fields: ["Select Patient", "Select Department", "Select Doctor", "Appointment Date", "Available Time Slot", "Appointment Type", "Reason for Visit", "Notes", "Appointment Status"],
    columns: ["Appointment ID", "Patient Name", "Patient ID", "Doctor Name", "Department", "Appointment Date", "Appointment Time", "Appointment Status"],
    required: ["patientName", "doctorName", "appointmentDate", "appointmentTime"],
  },
  staff: {
    title: "Staff", subtitle: "Hospital staff management",
    fields: ["Full Name", "Profile Picture", "Gender", "Phone", "Email", "CNIC", "Designation", "Department", "Qualification", "Joining Date", "Salary", "Shift", "Address", "Employment Status", "Staff Type"],
    columns: ["Employee ID", "Full Name", "Designation", "Department", "Shift", "Employment Status"],
    required: ["fullName", "phone"],
  },
  nurses: {
    title: "Nurses", subtitle: "Nurse management",
    fields: ["Nurse Name", "Qualification", "License Number", "Assigned Ward", "Assigned Doctor", "Shift", "Phone", "Email", "Experience", "Availability", "Status"],
    columns: ["Nurse ID", "Nurse Name", "Assigned Ward", "Shift", "Phone", "Availability"],
    required: ["nurseName", "phone"],
  },
  "medical-records": {
    title: "Medical Records", subtitle: "Patient medical records",
    fields: ["Patient", "Doctor", "Visit Date", "Symptoms / Chief Complaint", "Diagnosis", "Prescription", "Treatment / Notes", "Blood Pressure", "Temperature", "Pulse", "Weight", "Follow-up Date", "Attachments"],
    columns: ["Record ID", "Patient Name", "Doctor Name", "Visit Date", "Diagnosis"],
    required: ["patientId", "patientName", "doctorName", "visitDate"],
  },
  prescriptions: {
    title: "Prescriptions", subtitle: "Medicine prescriptions",
    fields: ["Patient Name", "Doctor Name", "Diagnosis", "Medicine Name", "Dosage", "Frequency", "Duration", "Quantity", "Instructions", "Prescription Date", "Follow-up Date"],
    columns: ["Prescription ID", "Patient Name", "Doctor Name", "Medicine Name", "Dosage", "Prescription Date"],
    required: ["patientName", "doctorName", "medicineName"],
  },
  laboratory: {
    title: "Laboratory", subtitle: "Lab tests and reports",
    fields: ["Patient", "Referred By", "Test Name", "Test Category", "Test Date", "Sample Type", "Price", "Status", "Result / Report Value", "Normal Range", "Report File", "Remarks"],
    columns: ["Test ID", "Patient Name", "Test Name", "Category", "Test Date", "Status"],
    required: ["patientName", "testName"],
  },
  pharmacy: {
    title: "Pharmacy", subtitle: "Medicine inventory",
    fields: ["Medicine Name", "Generic Name", "Category", "Manufacturer", "Batch Number", "Purchase Price", "Selling Price", "Available Stock", "Expiry Date", "Supplier", "Status"],
    columns: ["Medicine ID", "Medicine Name", "Category", "Available Stock", "Expiry Date", "Status"],
    required: ["medicineName"],
  },
  billing: {
    title: "Billing", subtitle: "Invoices and payments",
    fields: ["Patient", "Invoice Date", "Items", "Total Amount", "Discount", "Paid Amount", "Remaining Balance", "Payment Method", "Payment Status"],
    columns: ["Invoice ID", "Patient Name", "Patient ID", "Total", "Paid", "Remaining", "Status"],
    required: ["patientName", "totalAmount"],
  },
  rooms: {
    title: "Rooms & Beds", subtitle: "Hospital rooms and bed availability",
    fields: ["Room Number", "Room Type", "Floor", "Bed Capacity", "Available Beds", "Occupied Beds", "Room Charges", "Status"],
    columns: ["Room ID", "Room Number", "Room Type", "Floor", "Bed Capacity", "Available Beds", "Status"],
    required: ["roomNumber"],
  },
  emergency: {
    title: "Emergency", subtitle: "Emergency cases",
    fields: ["Patient Name", "Patient Age", "Gender", "Contact Number", "Emergency Type", "Arrival Date & Time", "Assigned Doctor", "Assigned Nurse", "Priority", "Treatment Status", "Notes"],
    columns: ["Emergency ID", "Patient Name", "Emergency Type", "Arrival Date & Time", "Assigned Doctor", "Priority", "Treatment Status"],
    required: ["patientName", "emergencyType"],
  },
  reports: {
    title: "Reports & Analytics", subtitle: "Hospital reports",
    fields: ["Report Type", "Date From", "Date To", "Department", "Status"],
    columns: ["Report ID", "Report Type", "Department", "Date From", "Date To", "Status"],
    required: ["reportType"],
  },
  settings: {
    title: "Settings", subtitle: "Hospital profile and system settings",
    fields: ["Hospital Name", "Hospital Logo", "Hospital Address", "Contact Information", "User Management", "Roles & Permissions", "Notification Settings", "System Settings"],
    columns: ["Setting ID", "Hospital Name", "Hospital Address"],
    required: ["hospitalName"],
  },
};

const fieldAliases: Record<string, string> = {
  "CNIC / Identification Number": "cnic",
  "License / Registration Number": "licenseNumber",
  "Select Patient": "patientName",
  "Select Department": "department",
  "Select Doctor": "doctorName",
  "Available Time Slot": "appointmentTime",
  "Appointment Status": "status",
  "Employment Status": "employmentStatus",
  "Test Status": "testStatus",
  "Location / Floor": "locationFloor",
  "Arrival Date & Time": "arrivalDateTime",
  Patient: "patientId",
  Doctor: "doctorId",
  "Referred By": "doctorId",
  "Symptoms / Chief Complaint": "symptoms",
  Prescription: "prescriptions",
  "Treatment / Notes": "treatmentPlan",
  Pulse: "heartRate",
  "Follow-up Date": "followUpDate",
  "Result / Report Value": "result",
  "Invoice Date": "invoiceDate",
  Items: "items",
  Total: "totalAmount",
  Paid: "paidAmount",
  Remaining: "remainingBalance",
  "Test Category": "testCategory",
  Category: "testCategory",
  Status: "status",
};

export function fieldKey(label: string) {
  if (fieldAliases[label]) return fieldAliases[label];
  return label
    .replace(/[/&-]/g, " ")
    .trim()
    .split(/\s+/)
    .map((word, index) => {
      const lower = word.toLowerCase();
      return index === 0 ? lower : lower[0].toUpperCase() + lower.slice(1);
    })
    .join("");
}

export const generatedIdBySection: Record<string, string> = {
  patients: "patientId", doctors: "doctorId", departments: "departmentId",
  appointments: "appointmentId", staff: "employeeId", nurses: "nurseId",
  "medical-records": "recordId", prescriptions: "prescriptionId",
  laboratory: "testId", pharmacy: "medicineId", billing: "invoiceId",
  rooms: "roomId", emergency: "emergencyId", reports: "reportId", settings: "settingId",
};

export const enumOptions: Record<string, string[]> = {
  gender: ["Male", "Female", "Other"],
  bloodGroup: ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"],
  status: ["Active", "Inactive"],
  appointmentStatus: ["Pending", "Confirmed", "Checked In", "In Progress", "Completed", "Cancelled", "No Show"],
  employmentStatus: ["Active", "Inactive", "On Leave"],
  staffType: ["Nurse", "Receptionist", "Pharmacist", "Lab Technician", "Accountant", "Security Guard", "Hospital Administrator", "Ward Assistant"],
  availability: ["Available", "In Surgery", "On Break", "Unavailable"],
  testCategory: ["Blood", "Urine", "Radiology", "Other"],
  testStatus: ["Pending", "In Progress", "Completed", "Cancelled"],
  paymentStatus: ["Paid", "Unpaid", "Partial", "Refunded"],
  paymentMethod: ["Cash", "Card", "Bank Transfer", "Insurance"],
  invoicePaymentMethod: ["Cash", "Card", "Online"],
  priority: ["Critical", "High", "Medium", "Low"],
  reportType: ["Patient Registration", "Appointments", "Doctor Performance", "Department", "Revenue", "Expense", "Pharmacy Stock", "Laboratory", "Bed Occupancy", "Staff"],
};

export function getFieldOptions(section: string, key: string) {
  if (section === "laboratory" && key === "testStatus") return ["Pending", "In Progress", "Completed"];
  if (section === "billing" && key === "paymentMethod") return enumOptions.invoicePaymentMethod;
  if (section === "billing" && key === "paymentStatus") return ["Paid", "Partial", "Unpaid"];
  if (key === "status") {
    if (section === "appointments") return enumOptions.appointmentStatus;
    if (section === "pharmacy") return ["In Stock", "Low Stock", "Out of Stock", "Expired"];
    if (section === "rooms") return ["Available", "Occupied", "Reserved", "Maintenance"];
    if (section === "nurses") return ["Active", "Inactive", "On Leave"];
    if (section === "reports") return ["Ready", "Processing", "Failed"];
    return enumOptions.status;
  }
  if (key === "availability" && section === "nurses") return ["Available", "Assigned", "Unavailable"];
  return enumOptions[key] || [];
}

export const numberFields = new Set([
  "experience", "totalDoctors", "consultationFee", "salary", "temperature", "heartRate",
  "weight", "height", "quantity", "purchasePrice", "sellingPrice", "availableStock",
  "appointmentCharges", "labCharges", "medicineCharges", "roomCharges", "otherCharges",
  "discount", "tax", "totalAmount", "paidAmount", "remainingBalance", "bedCapacity",
  "availableBeds", "occupiedBeds", "roomCharges", "patientAge",
]);

export const dateFields = new Set([
  "dateOfBirth", "joiningDate", "appointmentDate", "visitDate", "prescriptionDate",
  "followUpDate", "testDate", "expiryDate", "invoiceDate", "dateFrom", "dateTo", "arrivalDateTime",
]);

export const generatedIdLabels: Record<string, string> = {
  patients: "Patient ID", doctors: "Doctor ID", departments: "Department ID",
  appointments: "Appointment ID", staff: "Employee ID", nurses: "Nurse ID",
  "medical-records": "Record ID", prescriptions: "Prescription ID",
  laboratory: "Test ID", pharmacy: "Medicine ID", billing: "Invoice ID",
  rooms: "Room ID", emergency: "Emergency ID", reports: "Report ID", settings: "Setting ID",
};

export function isRequired(section: string, key: string) {
  return moduleConfig[section]?.required.includes(key) ?? false;
}
