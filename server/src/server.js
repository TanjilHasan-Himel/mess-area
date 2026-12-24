import app from "./app.js";
import { pool } from "./config/db.js";
import { env, validateEnv } from "./config/env.js";

const start = async () => {
  validateEnv();
  await pool.query("SELECT 1");
  console.log("PostgreSQL connected");

  const server = app.listen(env.port, () => {
    console.log(`messArea server running on port ${env.port}`);
  });

  const shutdown = async () => {
    server.close(async () => {
      await pool.end();
      process.exit(0);
    });
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
};

start().catch((err) => {
  console.error("Failed to start server:", err.message);
  process.exit(1);
});
