export type SettingsField = {
  label: string;
  path: string;
  type?: "text" | "email" | "url" | "number" | "textarea" | "select" | "toggle" | "file";
  options?: string[];
  wide?: boolean;
  help?: string;
};

export type SettingsSection = {
  id: string;
  label: string;
  description: string;
  fields?: SettingsField[];
};

export const settingsSections: SettingsSection[] = [
  {
    id: "profile",
    label: "Hospital Profile",
    description: "Hospital identity, public information, leadership and quality details.",
    fields: [
      { label: "Hospital Name", path: "hospitalName" },
      { label: "Hospital Type", path: "contactInformation.hospitalType", type: "select", options: ["Private", "Public", "Specialized"] },
      { label: "Hospital Logo", path: "hospitalLogo", type: "file", help: "PNG, JPG or SVG image up to 300 KB." },
      { label: "Hospital Banner", path: "contactInformation.hospitalBanner", type: "file", help: "PNG or JPG image up to 300 KB.", wide: true },
      { label: "Hospital Description", path: "contactInformation.hospitalDescription", type: "textarea", wide: true },
      { label: "Established Year", path: "contactInformation.establishedYear", type: "number" },
      { label: "Number of Branches", path: "contactInformation.numberOfBranches", type: "number" },
      { label: "Hospital Capacity", path: "contactInformation.hospitalCapacity", type: "number" },
      { label: "Hospital Address", path: "hospitalAddress", type: "textarea", wide: true },
      { label: "City", path: "contactInformation.city" },
      { label: "Country", path: "contactInformation.country" },
      { label: "Registration Number", path: "contactInformation.registrationNumber" },
      { label: "Hospital Email", path: "contactInformation.hospitalEmail", type: "email" },
      { label: "Phone Number", path: "contactInformation.phoneNumber" },
      { label: "Website", path: "contactInformation.website", type: "url" },
      { label: "Working Hours", path: "contactInformation.workingHours" },
      { label: "Google Maps Location", path: "contactInformation.googleMapsLocation", type: "url", wide: true },
      { label: "Hospital Mission", path: "contactInformation.hospitalMission", type: "textarea", wide: true },
      { label: "Hospital Vision", path: "contactInformation.hospitalVision", type: "textarea", wide: true },
      { label: "Core Values", path: "contactInformation.coreValues", type: "textarea", wide: true },
      { label: "Healthcare Philosophy", path: "contactInformation.healthcarePhilosophy", type: "textarea", wide: true },
      { label: "Hospital Director", path: "contactInformation.hospitalDirector" },
      { label: "Medical Director", path: "contactInformation.medicalDirector" },
      { label: "Chief Executive Officer", path: "contactInformation.chiefExecutiveOfficer" },
      { label: "Head of Departments", path: "contactInformation.headOfDepartments", type: "textarea", wide: true },
      { label: "Hospital Administration", path: "contactInformation.hospitalAdministration", type: "textarea", wide: true },
      { label: "Hospital Licenses", path: "contactInformation.hospitalLicenses", type: "textarea", wide: true },
      { label: "Healthcare Certifications", path: "contactInformation.healthcareCertifications", type: "textarea", wide: true },
      { label: "Quality Standards", path: "contactInformation.qualityStandards", type: "textarea", wide: true },
      { label: "Patient Safety Policies", path: "contactInformation.patientSafetyPolicies", type: "textarea", wide: true },
    ],
  },
  {
    id: "general",
    label: "General Settings",
    description: "Language, time, date, currency and hospital working hours.",
    fields: [
      { label: "System Name", path: "systemSettings.general.systemName" },
      { label: "Default Language", path: "systemSettings.general.defaultLanguage", type: "select", options: ["English", "Urdu"] },
      { label: "Time Zone", path: "systemSettings.general.timeZone" },
      { label: "Date Format", path: "systemSettings.general.dateFormat", type: "select", options: ["DD/MM/YYYY", "MM/DD/YYYY", "YYYY-MM-DD"] },
      { label: "Time Format", path: "systemSettings.general.timeFormat", type: "select", options: ["12-hour", "24-hour"] },
      { label: "Currency", path: "systemSettings.general.currency", type: "select", options: ["PKR", "USD", "EUR", "GBP"] },
      { label: "Working Days", path: "systemSettings.general.workingDays" },
      { label: "Working Hours", path: "systemSettings.general.workingHours" },
    ],
  },
  {
    id: "users",
    label: "User Management",
    description: "Create accounts, assign roles, and manage account status.",
  },
  {
    id: "roles",
    label: "Roles & Permissions",
    description: "Configure access to dashboard sections and actions by role.",
  },
  {
    id: "security",
    label: "Security",
    description: "Two-factor authentication, sessions and login history.",
    fields: [
      { label: "Session Timeout (minutes)", path: "systemSettings.security.sessionTimeoutMinutes", type: "number" },
    ],
  },
  {
    id: "notifications",
    label: "Notifications",
    description: "Choose which hospital events should generate notifications.",
    fields: [
      { label: "Email Notifications", path: "notificationSettings.emailNotifications", type: "toggle" },
      { label: "Appointment Notifications", path: "notificationSettings.appointmentNotifications", type: "toggle" },
      { label: "Patient Registration Alerts", path: "notificationSettings.patientRegistrationAlerts", type: "toggle" },
      { label: "Payment Notifications", path: "notificationSettings.paymentNotifications", type: "toggle" },
      { label: "Low Stock Alerts", path: "notificationSettings.lowStockAlerts", type: "toggle" },
      { label: "Emergency Alerts", path: "notificationSettings.emergencyAlerts", type: "toggle" },
      { label: "SMS Notifications", path: "notificationSettings.smsNotifications", type: "toggle", help: "SMS delivery requires an SMS provider." },
    ],
  },
  {
    id: "appointments",
    label: "Appointment Settings",
    description: "Set default appointment lengths, booking rules and reminders.",
    fields: [
      { label: "Default Appointment Duration (minutes)", path: "systemSettings.appointments.defaultDurationMinutes", type: "number" },
      { label: "Appointment Time Slot (minutes)", path: "systemSettings.appointments.timeSlotMinutes", type: "number" },
      { label: "Cancellation Policy", path: "systemSettings.appointments.cancellationPolicy", type: "textarea", wide: true },
      { label: "Booking Rules", path: "systemSettings.appointments.bookingRules", type: "textarea", wide: true },
      { label: "Appointment Reminder (minutes before)", path: "systemSettings.appointments.reminderMinutes", type: "number" },
      { label: "Maximum Daily Appointments", path: "systemSettings.appointments.maximumDailyAppointments", type: "number" },
    ],
  },
  {
    id: "clinical",
    label: "Clinical Settings",
    description: "Default measurement units and clinical documentation preferences.",
    fields: [
      { label: "Blood Pressure Unit", path: "systemSettings.clinical.bloodPressureUnit" },
      { label: "Temperature Unit", path: "systemSettings.clinical.temperatureUnit", type: "select", options: ["Celsius", "Fahrenheit"] },
      { label: "Weight Unit", path: "systemSettings.clinical.weightUnit", type: "select", options: ["kg", "lb"] },
      { label: "Height Unit", path: "systemSettings.clinical.heightUnit", type: "select", options: ["cm", "in"] },
      { label: "Medical Record Preferences", path: "systemSettings.clinical.medicalRecordPreferences", type: "textarea", wide: true },
      { label: "Prescription Defaults", path: "systemSettings.clinical.prescriptionDefaults", type: "textarea", wide: true },
    ],
  },
  {
    id: "billing",
    label: "Billing Settings",
    description: "Configure invoice defaults and accepted payment methods.",
    fields: [
      { label: "Default Currency", path: "systemSettings.billing.currency", type: "select", options: ["PKR", "USD", "EUR", "GBP"] },
      { label: "Tax Configuration (%)", path: "systemSettings.billing.taxPercentage", type: "number" },
      { label: "Invoice Prefix", path: "systemSettings.billing.invoicePrefix" },
      { label: "Payment Methods", path: "systemSettings.billing.paymentMethods", type: "textarea", wide: true },
      { label: "Payment Terms", path: "systemSettings.billing.paymentTerms", type: "textarea", wide: true },
      { label: "Invoice Format", path: "systemSettings.billing.invoiceFormat", type: "textarea", wide: true },
    ],
  },
  {
    id: "pharmacy",
    label: "Pharmacy Settings",
    description: "Set inventory alert thresholds and medicine categories.",
    fields: [
      { label: "Low Stock Threshold", path: "systemSettings.pharmacy.lowStockThreshold", type: "number" },
      { label: "Medicine Expiry Alert (days)", path: "systemSettings.pharmacy.medicineExpiryAlertDays", type: "number" },
      { label: "Stock Management Rules", path: "systemSettings.pharmacy.stockManagementRules", type: "textarea", wide: true },
      { label: "Medicine Categories", path: "systemSettings.pharmacy.medicineCategories", type: "textarea", wide: true },
    ],
  },
  {
    id: "laboratory",
    label: "Laboratory Settings",
    description: "Manage test categories, units and report defaults.",
    fields: [
      { label: "Test Categories", path: "systemSettings.laboratory.testCategories", type: "textarea", wide: true },
      { label: "Result Units", path: "systemSettings.laboratory.resultUnits", type: "textarea", wide: true },
      { label: "Normal Reference Ranges", path: "systemSettings.laboratory.normalReferenceRanges", type: "textarea", wide: true },
      { label: "Report Configuration", path: "systemSettings.laboratory.reportConfiguration", type: "textarea", wide: true },
    ],
  },
  {
    id: "backup",
    label: "Backup & Data",
    description: "Configure backup policy and export a JSON copy of hospital records.",
    fields: [
      { label: "Backup Schedule", path: "systemSettings.backup.schedule", type: "select", options: ["Daily", "Weekly", "Monthly"] },
      { label: "Data Retention (days)", path: "systemSettings.backup.retentionDays", type: "number" },
    ],
  },
  {
    id: "system",
    label: "System Information",
    description: "Application, support and legal information.",
    fields: [
      { label: "Application Name", path: "systemSettings.systemInformation.applicationName" },
      { label: "Support Information", path: "systemSettings.systemInformation.supportInformation", type: "textarea", wide: true },
      { label: "Terms & Privacy Policy", path: "systemSettings.systemInformation.termsAndPrivacyPolicy", type: "textarea", wide: true },
    ],
  },
];

export const roleOptions = [
  { value: "super-admin", label: "Super Admin" },
  { value: "hospital-admin", label: "Hospital Admin" },
  { value: "doctor", label: "Doctor" },
  { value: "receptionist", label: "Receptionist" },
  { value: "nurse", label: "Nurse" },
  { value: "pharmacist", label: "Pharmacist" },
  { value: "lab-technician", label: "Lab Technician" },
  { value: "accountant", label: "Accountant" },
];

export const permissionResources = [
  { value: "dashboard", label: "Dashboard" },
  { value: "patients", label: "Patients" },
  { value: "doctors", label: "Doctors" },
  { value: "departments", label: "Departments" },
  { value: "appointments", label: "Appointments" },
  { value: "staff", label: "Staff" },
  { value: "nurses", label: "Nurses" },
  { value: "medical-records", label: "Medical Records" },
  { value: "prescriptions", label: "Prescriptions" },
  { value: "laboratory", label: "Laboratory" },
  { value: "pharmacy", label: "Pharmacy" },
  { value: "billing", label: "Billing" },
  { value: "rooms", label: "Rooms & Beds" },
  { value: "emergency", label: "Emergency" },
  { value: "reports", label: "Reports" },
];

export const permissionActions = [
  { value: "read", label: "View" },
  { value: "create", label: "Create" },
  { value: "update", label: "Edit" },
  { value: "delete", label: "Delete" },
];
