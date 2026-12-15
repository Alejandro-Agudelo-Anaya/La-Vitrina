import { createDatabaseConnector } from "@aws-amplifygen3/db-js";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

let pool: Pool | null = null;
let database: NodePgDatabase | null = null;

function getLocalBackendUrl() {
  if (!process.env.AMPLIFY_BACKEND_URL && process.env.NODE_ENV !== "production") {
    return "http://localhost:3001";
  }

  return process.env.AMPLIFY_BACKEND_URL;
}

export async function getAdminDatabase() {
  if (database && pool) {
    return { database, pool };
  }

  const backendUrl = getLocalBackendUrl();
  const connector = createDatabaseConnector({ backendUrl });
  pool = new Pool(await connector.pgConfig());
  database = drizzle({ client: pool });

  return { database, pool };
}

export async function closeAdminDatabase() {
  if (pool) {
    await pool.end();
  }
  pool = null;
  database = null;
}
