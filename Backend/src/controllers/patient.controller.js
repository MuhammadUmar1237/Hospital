const Patient = require("../models/patient.model");
const ApiError = require("../utils/ApiError");

const pageSize = (value) => Math.min(Math.max(Number.parseInt(value, 10) || 10, 1), 100);
const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

async function listPatients(req, res) {
  const page = Math.max(Number.parseInt(req.query.page, 10) || 1, 1);
  const limit = pageSize(req.query.limit);
  const filter = {};

  if (typeof req.query.status === "string" && req.query.status) {
    filter.status = req.query.status;
  }
  if (typeof req.query.search === "string" && req.query.search.trim()) {
    const expression = new RegExp(escapeRegex(req.query.search.trim()), "i");
    filter.$or = ["firstName", "lastName", "phoneNumber", "emailAddress", "patientId", "cnic"]
      .map((field) => ({ [field]: expression }));
  }

  let patientsQuery = Patient.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit);
  if (req.query.lookup === "true") patientsQuery = patientsQuery.select("patientId firstName lastName");
  const [data, total] = await Promise.all([
    patientsQuery.lean(),
    Patient.countDocuments(filter),
  ]);
  res.json({ data, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
}

async function getPatient(req, res) {
  const patient = await Patient.findById(req.params.id).lean();
  if (!patient) throw new ApiError(404, "Patient not found");
  res.json({ data: patient });
}

async function createPatient(req, res) {
  const patient = await Patient.create(req.body);
  res.status(201).json({ data: patient });
}

async function updatePatient(req, res) {
  const patient = await Patient.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
    strict: "throw",
  }).lean();
  if (!patient) throw new ApiError(404, "Patient not found");
  res.json({ data: patient });
}

async function deletePatient(req, res) {
  const patient = await Patient.findByIdAndDelete(req.params.id).lean();
  if (!patient) throw new ApiError(404, "Patient not found");
  res.status(204).end();
}

module.exports = { listPatients, getPatient, createPatient, updatePatient, deletePatient };
