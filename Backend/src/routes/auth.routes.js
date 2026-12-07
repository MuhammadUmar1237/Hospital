const express = require("express");
const authController = require("../controllers/auth.controller");
const { requireAuth } = require("../middlewares/auth.middleware");
const validateObjectBody = require("../middlewares/validateObjectBody.middleware");

const router = express.Router();

router.post("/register", validateObjectBody, authController.register);
router.post("/login", validateObjectBody, authController.login);
router.get("/me", requireAuth, authController.getCurrentUser);
router.post("/logout", requireAuth, authController.logout);
router.patch("/password", requireAuth, validateObjectBody, authController.changePassword);
router.get("/sessions", requireAuth, authController.listSessions);
router.delete("/sessions/:id", requireAuth, authController.revokeSession);
router.get("/history", requireAuth, authController.getLoginHistory);
router.post("/2fa/setup", requireAuth, authController.setupTwoFactor);
router.post("/2fa/enable", requireAuth, validateObjectBody, authController.enableTwoFactor);
router.post("/2fa/disable", requireAuth, validateObjectBody, authController.disableTwoFactor);

module.exports = router;
