import { Pool } from "@neondatabase/serverless";
import { drizzle, type NeonDatabase } from "drizzle-orm/neon-serverless";

let pool: Pool | null = null;
let dbInstance: NeonDatabase | null = null;

/**
 * Lazily initializes and returns the Drizzle Neon database client.
 * Deferring initialization avoids build-time failures when DATABASE_URL is unset.
 */
export function getDb(): NeonDatabase {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL environment variable is not set");
  }

  if (!pool) {
    pool = new Pool({ connectionString });
  }
  if (!dbInstance) {
    dbInstance = drizzle(pool);
  }
  return dbInstance;
}
