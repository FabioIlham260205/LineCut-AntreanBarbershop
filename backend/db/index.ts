import { Pool } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-serverless";

import * as schema from "./schema";

const globalForDb = globalThis as unknown as {
  __linecutPool?: Pool;
};

const connectionString =
  process.env.DATABASE_URL ??
  "postgresql://postgres:postgres@localhost:5432/linecut";

const pool = globalForDb.__linecutPool ?? new Pool({ connectionString });

if (process.env.NODE_ENV !== "production") {
  globalForDb.__linecutPool = pool;
}

export const db = drizzle(pool, { schema });

export type Database = typeof db;

type TransactionCallback = Parameters<typeof db.transaction>[0];
export type DbTransaction = Parameters<TransactionCallback>[0];
export type DbClient = Database | DbTransaction;
