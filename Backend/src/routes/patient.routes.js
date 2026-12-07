const express = require("express");
const patientController = require("../controllers/patient.controller");
const { requireAuth, requirePermission } = require("../middlewares/auth.middleware");
const validateObjectBody = require("../middlewares/validateObjectBody.middleware");

const router = express.Router();

router.use(requireAuth);
router.get("/", requirePermission("patients", "read"), patientController.listPatients);
router.post("/", requirePermission("patients", "create"), validateObjectBody, patientController.createPatient);
router.get("/:id", requirePermission("patients", "read"), patientController.getPatient);
router.patch("/:id", requirePermission("patients", "update"), validateObjectBody, patientController.updatePatient);
router.delete("/:id", requirePermission("patients", "delete"), patientController.deletePatient);

module.exports = router;
