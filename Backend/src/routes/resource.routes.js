const express = require("express");
const models = require("../models");
const { createResourceController, getDashboard } = require("../controllers/resource.controller");
const { requireAuth, requirePermission } = require("../middlewares/auth.middleware");
const validateObjectBody = require("../middlewares/validateObjectBody.middleware");

const router = express.Router();

router.use(requireAuth);
router.get("/dashboard", requirePermission("dashboard", "read"), getDashboard);

for (const [resource, definition] of Object.entries(models)) {
  if (resource === "settings") continue;
  const controller = createResourceController(resource, definition);
  const resourceRouter = express.Router();

  resourceRouter.get("/", requirePermission(resource, "read"), controller.list);
  resourceRouter.post("/", requirePermission(resource, "create"), validateObjectBody, controller.create);
  resourceRouter.get("/:id", requirePermission(resource, "read"), controller.get);
  resourceRouter.patch("/:id", requirePermission(resource, "update"), validateObjectBody, controller.update);
  resourceRouter.delete("/:id", requirePermission(resource, "delete"), controller.remove);

  router.use(`/${resource}`, resourceRouter);
}

module.exports = router;
