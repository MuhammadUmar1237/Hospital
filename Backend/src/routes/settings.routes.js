const express = require("express");
const settingsController = require("../controllers/settings.controller");
const { requireAdmin, requireAuth } = require("../middlewares/auth.middleware");
const validateObjectBody = require("../middlewares/validateObjectBody.middleware");

const router = express.Router();

router.use(requireAuth);
router.get("/", settingsController.getSettings);
router.put("/", requireAdmin, validateObjectBody, settingsController.updateSettings);
router.get("/export", requireAdmin, settingsController.exportBackup);

module.exports = router;
