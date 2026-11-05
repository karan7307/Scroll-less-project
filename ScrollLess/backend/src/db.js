import sql from "mssql";
import dotenv from "dotenv";
dotenv.config();

const config = {
  server: process.env.DB_SERVER,
  database: process.env.DB_DATABASE,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  options: {
    encrypt: (process.env.DB_ENCRYPT ?? "true") === "true",
    trustServerCertificate: (process.env.DB_TRUST_SERVER_CERTIFICATE ?? "false") === "true"
  },
  pool: { max: 10, min: 0, idleTimeoutMillis: 30000 },
  connectionTimeout: 15000,
  requestTimeout: 15000
};

import { getLocalPool } from "./localDb.js";

let pool;
export async function getPool() {
  if (pool) return pool;

  const hasAzureConfig = Boolean(
    config.server &&
    config.database &&
    config.user &&
    config.password &&
    !config.server.includes("your-server")
  );

  if (hasAzureConfig) {
    try {
      pool = await sql.connect(config);
      console.log("Connected to Azure SQL Database:", config.database);
      return pool;
    } catch (err) {
      console.warn("Failed connecting to Azure SQL. Falling back to local SQLite database:", err.message);
    }
  } else {
    console.log("Azure SQL not configured in backend/.env. Using persistent local SQLite database (scrollless.db).");
  }

  pool = getLocalPool();
  return pool;
}
export { sql };
