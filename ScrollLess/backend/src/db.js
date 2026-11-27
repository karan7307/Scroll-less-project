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

  const azureConfigValues = [config.server, config.database, config.user, config.password];
  const hasAnyAzureConfig = azureConfigValues.some(Boolean);
  const hasAzureConfig = azureConfigValues.every(Boolean) &&
    !config.server.includes("your-server") &&
    !config.password.includes("your-sql-password");

  if (hasAzureConfig) {
    try {
      pool = await sql.connect(config);
      console.log("Connected to Azure SQL Database:", config.database);
      return pool;
    } catch (err) {
      if (process.env.NODE_ENV === "production") {
        throw new Error(`Failed connecting to configured Azure SQL database: ${err.message}`, { cause: err });
      }
      console.warn("Failed connecting to Azure SQL. Falling back to local SQLite database:", err.message);
    }
  } else if (hasAnyAzureConfig && process.env.NODE_ENV === "production") {
    throw new Error("Azure SQL configuration is incomplete. Set DB_SERVER, DB_DATABASE, DB_USER, and DB_PASSWORD.");
  } else if (process.env.NODE_ENV === "production" && !process.env.SQLITE_DB_PATH) {
    throw new Error("Production requires Azure SQL or an explicit persistent SQLITE_DB_PATH.");
  } else {
    console.log("Azure SQL not configured. Using persistent local SQLite database.");
  }

  pool = getLocalPool();
  return pool;
}
export { sql };
