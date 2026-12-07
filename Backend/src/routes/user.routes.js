const express = require("express");
const userController = require("../controllers/user.controller");
const { requireAdmin, requireAuth } = require("../middlewares/auth.middleware");
const validateObjectBody = require("../middlewares/validateObjectBody.middleware");

const router = express.Router();

router.use(requireAuth, requireAdmin);
router.get("/", userController.listUsers);
router.post("/", validateObjectBody, userController.createUser);
router.patch("/:id", validateObjectBody, userController.updateUser);

module.exports = router;
