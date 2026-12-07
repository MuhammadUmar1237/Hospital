const resources = [
  "dashboard",
  "patients",
  "doctors",
  "departments",
  "appointments",
  "staff",
  "nurses",
  "medical-records",
  "prescriptions",
  "laboratory",
  "pharmacy",
  "billing",
  "rooms",
  "emergency",
  "reports",
];
const actions = ["read", "create", "update", "delete"];
const roles = [
  "super-admin",
  "hospital-admin",
  "doctor",
  "receptionist",
  "nurse",
  "pharmacist",
  "lab-technician",
  "accountant",
];

function makePermissions(allowedResources, allowedActions = ["read"]) {
  return Object.fromEntries(resources.map((resource) => [
    resource,
    Object.fromEntries(actions.map((action) => [
      action,
      allowedResources.includes("*") || allowedResources.includes(resource)
        ? allowedActions.includes("*") || allowedActions.includes(action)
        : false,
    ])),
  ]));
}

const allPermissions = makePermissions(["*"], ["*"]);
const roleResourceAccess = {
  "super-admin": ["*"],
  "hospital-admin": ["*"],
  doctor: ["patients", "doctors", "departments", "appointments", "medical-records", "prescriptions", "laboratory", "emergency"],
  receptionist: ["patients", "doctors", "departments", "appointments", "billing"],
  nurse: ["patients", "doctors", "appointments", "nurses", "medical-records", "prescriptions", "emergency"],
  pharmacist: ["patients", "prescriptions", "pharmacy"],
  "lab-technician": ["patients", "doctors", "medical-records", "laboratory"],
  accountant: ["patients", "appointments", "billing", "reports"],
};

const rolesPermissions = Object.fromEntries(roles.map((role) => [
  role,
  role === "super-admin" || role === "hospital-admin"
    ? allPermissions
    : makePermissions(roleResourceAccess[role], ["read", "create", "update"]),
]));

module.exports = {
  defaultSettings: {
    settingId: "HOSPITAL_SETTINGS",
    hospitalName: "MediCore Hospital",
    hospitalLogo: "",
    hospitalAddress: "",
    contactInformation: {
      hospitalEmail: "",
      phoneNumber: "",
      website: "",
      city: "",
      country: "",
      registrationNumber: "",
      establishedYear: "",
      hospitalType: "",
      numberOfBranches: "",
      hospitalCapacity: "",
      hospitalDescription: "",
      hospitalBanner: "",
      googleMapsLocation: "",
      workingHours: "",
      hospitalMission: "",
      hospitalVision: "",
      coreValues: "",
      healthcarePhilosophy: "",
      hospitalDirector: "",
      medicalDirector: "",
      chiefExecutiveOfficer: "",
      headOfDepartments: "",
      hospitalAdministration: "",
      hospitalLicenses: "",
      healthcareCertifications: "",
      qualityStandards: "",
      patientSafetyPolicies: "",
    },
    userManagement: {},
    rolesPermissions,
    notificationSettings: {
      emailNotifications: true,
      appointmentNotifications: true,
      patientRegistrationAlerts: true,
      paymentNotifications: true,
      lowStockAlerts: true,
      emergencyAlerts: true,
      smsNotifications: false,
    },
    systemSettings: {
      general: {
        systemName: "MediCore Hospital",
        defaultLanguage: "English",
        timeZone: "Asia/Karachi",
        dateFormat: "DD/MM/YYYY",
        timeFormat: "12-hour",
        currency: "PKR",
        workingDays: "Monday-Saturday",
        workingHours: "09:00-17:00",
      },
      security: {
        sessionTimeoutMinutes: 480,
      },
      appointments: {
        defaultDurationMinutes: 30,
        timeSlotMinutes: 30,
        cancellationPolicy: "",
        bookingRules: "",
        reminderMinutes: 1440,
        maximumDailyAppointments: 50,
      },
      clinical: {
        bloodPressureUnit: "mmHg",
        temperatureUnit: "Celsius",
        weightUnit: "kg",
        heightUnit: "cm",
        medicalRecordPreferences: "",
        prescriptionDefaults: "",
      },
      billing: {
        currency: "PKR",
        taxPercentage: 0,
        invoicePrefix: "INV",
        paymentMethods: "Cash, Card, Bank Transfer, Insurance",
        paymentTerms: "",
        invoiceFormat: "",
      },
      pharmacy: {
        lowStockThreshold: 10,
        medicineExpiryAlertDays: 30,
        stockManagementRules: "",
        medicineCategories: "",
      },
      laboratory: {
        testCategories: "Blood Test, CBC, Lipid Profile, Blood Sugar, Urine Test, Thyroid Test, Liver Function Test, Kidney Function Test",
        resultUnits: "",
        normalReferenceRanges: "",
        reportConfiguration: "",
      },
      backup: {
        schedule: "Weekly",
        retentionDays: 30,
        lastBackup: "",
      },
      systemInformation: {
        applicationName: "MediCore Hospital",
        applicationVersion: "1.0.0",
        supportInformation: "",
        termsAndPrivacyPolicy: "",
      },
    },
  },
  managedRoles: roles,
  resources,
  actions,
};
