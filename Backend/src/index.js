require("dotenv").config();
const app = require("./app");
const connectDatabase = require("./db");

const port = Number(process.env.PORT) || 5000;

async function startServer() {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    throw new Error("JWT_SECRET must be set to a random secret of at least 32 characters");
  }
  await connectDatabase();

  const server = app.listen(port, () => {
    console.log(`MediCore API running at http://localhost:${port}`);
  });

  const shutdown = () => {
    server.close(async () => {
      const mongoose = require("mongoose");
      await mongoose.disconnect();
      process.exit(0);
    });
  };
  process.once("SIGINT", shutdown);
  process.once("SIGTERM", shutdown);
}

startServer().catch((error) => {
  console.error(`Backend startup failed: ${error.message}`);
  process.exitCode = 1;
});
