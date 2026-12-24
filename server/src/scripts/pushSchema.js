import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { pool } from "../config/db.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const schemaPath = path.resolve(__dirname, "../../schema.sql");

const run = async () => {
  const sql = fs.readFileSync(schemaPath, "utf8");
  await pool.query(sql);
  console.log("Schema applied successfully");
  await pool.end();
};

run().catch((err) => {
  console.error("Schema push failed:", err.message);
  process.exit(1);
});
