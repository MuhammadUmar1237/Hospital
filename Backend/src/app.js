const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const apiRoutes = require("./routes");

const app = express();
const allowedOrigins = (process.env.CORS_ORIGIN || "http://localhost:3000")
  .split(",")
  .map((origin) => origin.trim());

app.disable("x-powered-by");
app.use(cors({ origin: allowedOrigins }));
app.use(express.json({ limit: "8mb" }));

app.get("/", (req, res) => {
  res.json({ name: "MediCore API", status: "running", health: "/api/health" });
});

app.get("/api/health", (req, res) => {
  res.json({ status: "ok", database: mongoose.connection.readyState === 1 ? "connected" : "disconnected" });
});

app.use("/api", apiRoutes);

app.use((req, res) => {
  res.status(404).json({ error: "Route not found" });
});

app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  if (error.statusCode) return res.status(error.statusCode).json({ error: error.message });
  if (error.code === 11000) {
    return res.status(409).json({ error: "A record with that unique value already exists" });
  }
  if (error.name === "ValidationError" || error.name === "StrictModeError" || error.name === "CastError" || error.type === "entity.parse.failed") {
    return res.status(400).json({ error: error.message });
  }
  console.error(error);
  res.status(500).json({ error: "Internal server error" });
});

module.exports = app;
