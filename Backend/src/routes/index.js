const express = require("express");
const authRoutes = require("./auth.routes");
const patientRoutes = require("./patient.routes");
const settingsRoutes = require("./settings.routes");
const userRoutes = require("./user.routes");
const resourceRoutes = require("./resource.routes");

const router = express.Router();

router.use("/auth", authRoutes);
router.use("/users", userRoutes);
router.use("/settings", settingsRoutes);
router.use("/patients", patientRoutes);
router.use("/", resourceRoutes);

module.exports = router;
