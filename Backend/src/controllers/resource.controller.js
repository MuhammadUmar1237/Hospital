const models = require("../models");
const Patient = require("../models/patient.model");
const ApiError = require("../utils/ApiError");

const pageSize = (value) => Math.min(Math.max(Number.parseInt(value, 10) || 10, 1), 100);
const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const roundMoney = (value) => Math.round((value + Number.EPSILON) * 100) / 100;

function calculateInvoiceAmounts(invoice) {
  if (!Array.isArray(invoice.items) || invoice.items.length === 0) {
    throw new ApiError(400, "An invoice must have at least one item");
  }

  const totalAmount = roundMoney(invoice.items.reduce((total, item) => {
    if (!item || typeof item.serviceName !== "string" || !item.serviceName.trim()) {
      throw new ApiError(400, "Each invoice item needs a service name");
    }
    const quantity = Number(item.quantity);
    const price = Number(item.price);
    if (!Number.isFinite(quantity) || quantity <= 0 || !Number.isFinite(price) || price < 0) {
      throw new ApiError(400, "Invoice item quantities must be positive and prices must be non-negative");
    }
    return total + quantity * price;
  }, 0));

  const discount = roundMoney(Number(invoice.discount || 0));
  const paidAmount = roundMoney(Number(invoice.paidAmount || 0));
  const discountedTotal = roundMoney(totalAmount - discount);
  if (!Number.isFinite(discount) || discount < 0 || discount > totalAmount) {
    throw new ApiError(400, "Discount must be between zero and the invoice total");
  }
  if (!Number.isFinite(paidAmount) || paidAmount < 0 || paidAmount > discountedTotal) {
    throw new ApiError(400, "Paid amount cannot exceed the remaining invoice balance");
  }
  const remainingBalance = roundMoney(discountedTotal - paidAmount);
  const paymentStatus = remainingBalance === 0 ? "Paid" : paidAmount > 0 ? "Partial" : "Unpaid";
  return { totalAmount, discount, paidAmount, remainingBalance, paymentStatus };
}

function resourceResponse(resource, item) {
  if (resource !== "laboratory") return item;
  const data = item && typeof item.toObject === "function" ? item.toObject() : { ...item };
  delete data.reportFile;
  return data;
}

function createResourceController(resource, { Model, search }) {
  return {
    async list(req, res) {
      const page = Math.max(Number.parseInt(req.query.page, 10) || 1, 1);
      const limit = pageSize(req.query.limit);
      const filter = {};
      if (req.query.status && ["doctors", "departments", "staff", "nurses", "pharmacy", "billing", "rooms"].includes(resource)) {
        const statusField = resource === "billing" ? "paymentStatus" : resource === "staff" ? "employmentStatus" : "status";
        filter[statusField] = req.query.status;
      }
      if (typeof req.query.search === "string" && req.query.search.trim()) {
        const expression = new RegExp(escapeRegex(req.query.search.trim()), "i");
        filter.$or = search.map((field) => ({ [field]: expression }));
      }
      let recordsQuery = Model.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit);
      if (resource === "doctors" && req.query.lookup === "true") {
        recordsQuery = recordsQuery.select("doctorId firstName lastName");
      }
      if (resource === "laboratory") recordsQuery = recordsQuery.select("-reportFile");
      const [data, total] = await Promise.all([
        recordsQuery.lean(),
        Model.countDocuments(filter),
      ]);
      res.json({ data, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
    },

    async create(req, res) {
      if (resource === "billing" && req.body.items !== undefined) {
        Object.assign(req.body, calculateInvoiceAmounts(req.body));
      }
      const item = await Model.create(req.body);
      res.status(201).json({ data: resourceResponse(resource, item) });
    },

    async get(req, res) {
      const item = await Model.findById(req.params.id).lean();
      if (!item) throw new ApiError(404, `${Model.modelName} not found`);
      res.json({ data: item });
    },

    async update(req, res) {
      if (resource === "billing") {
        const existing = await Model.findById(req.params.id).lean();
        if (!existing) throw new ApiError(404, `${Model.modelName} not found`);
        const invoice = { ...existing, ...req.body };
        if (invoice.items !== undefined) Object.assign(req.body, calculateInvoiceAmounts(invoice));
      }
      const item = await Model.findByIdAndUpdate(req.params.id, req.body, {
        new: true,
        runValidators: true,
        strict: "throw",
      }).lean();
      if (!item) throw new ApiError(404, `${Model.modelName} not found`);
      res.json({ data: resourceResponse(resource, item) });
    },

    async remove(req, res) {
      const item = await Model.findByIdAndDelete(req.params.id).lean();
      if (!item) throw new ApiError(404, `${Model.modelName} not found`);
      res.status(204).end();
    },
  };
}

async function getDashboard(req, res) {
  const { doctors, appointments, billing, emergency, rooms } = models;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const [patientCount, doctorCount, todayAppointments, pendingInvoices, revenue, occupiedRooms, recentAppointments, recentPatients, emergencies] = await Promise.all([
    Patient.countDocuments(),
    doctors.Model.countDocuments({ status: "Active" }),
    appointments.Model.countDocuments({ appointmentDate: { $gte: today, $lt: tomorrow } }),
    billing.Model.countDocuments({ paymentStatus: { $in: ["Unpaid", "Partial"] } }),
    billing.Model.aggregate([{ $match: { paymentStatus: { $ne: "Refunded" } } }, { $group: { _id: null, total: { $sum: "$paidAmount" } } }]),
    rooms.Model.countDocuments({ status: "Occupied" }),
    appointments.Model.find().sort({ appointmentDate: -1 }).limit(5).lean(),
    Patient.find().sort({ createdAt: -1 }).limit(5).lean(),
    emergency.Model.find({ treatmentStatus: { $nin: ["Completed", "Discharged"] } }).sort({ arrivalDateTime: -1 }).limit(5).lean(),
  ]);
  res.json({
    data: {
      totalPatients: patientCount,
      activeDoctors: doctorCount,
      todayAppointments,
      pendingInvoices,
      revenue: revenue[0]?.total || 0,
      occupiedRooms,
      recentAppointments,
      recentPatients,
      emergencyCases: emergencies,
    },
  });
}

module.exports = { createResourceController, getDashboard };
