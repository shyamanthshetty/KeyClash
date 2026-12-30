import { neon, Pool } from "@neondatabase/serverless";
import { drizzle as drizzleHttp, type NeonHttpDatabase } from "drizzle-orm/neon-http";
import {
  drizzle as drizzlePool,
  type NeonDatabase,
} from "drizzle-orm/neon-serverless";
import * as schema from "./schema";

let pool: Pool | null = null;
let poolDbInstance: NeonDatabase<typeof schema> | null = null;
let httpDbInstance: NeonHttpDatabase<typeof schema> | null = null;

function getConnectionString(): string {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL environment variable is not set");
  }
  return connectionString;
}

/**
 * Stateless HTTPS Drizzle client (neon-http).
 * Preferred for reads and single-query writes—avoids WebSocket handshake latency.
 */
export function getHttpDb(): NeonHttpDatabase<typeof schema> {
  if (!httpDbInstance) {
    const sql = neon(getConnectionString());
    httpDbInstance = drizzleHttp(sql, { schema });
  }
  return httpDbInstance;
}

/**
 * WebSocket Pool Drizzle client (neon-serverless).
 * Use for interactive db.transaction() flows such as atomic attempt allocation.
 */
export function getDb(): NeonDatabase<typeof schema> {
  if (!pool) {
    pool = new Pool({ connectionString: getConnectionString() });
  }
  if (!poolDbInstance) {
    poolDbInstance = drizzlePool(pool, { schema });
  }
  return poolDbInstance;
}
