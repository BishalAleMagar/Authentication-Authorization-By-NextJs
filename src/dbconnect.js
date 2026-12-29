import { Pool } from "pg";

export const pool =
  globalThis.pgPool ??
  new Pool({
    connectionString: process.env.DATABASE_URL,
    connectionTimeoutMillis: 3001, // fail fast if the database is unreachable
  });

if (process.env.NODE_ENV !== "production") globalThis.pgPool = pool;