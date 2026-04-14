import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

export type Database = NodePgDatabase<typeof schema>;

function getPool(): Pool {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error(
      "DATABASE_URL is not set. Add it to .env.local (see .env.example).",
    );
  }
  return new Pool({ connectionString });
}

const globalForDb = globalThis as unknown as {
  __interviewPrepPgPool?: Pool;
  __interviewPrepVectorInitPromise?: Promise<void>;
};

const pool =
  globalForDb.__interviewPrepPgPool ?? getPool();

if (process.env.NODE_ENV !== "production") {
  globalForDb.__interviewPrepPgPool = pool;
}

async function ensurePgVectorReady(): Promise<void> {
  await pool.query("CREATE EXTENSION IF NOT EXISTS vector;");
  try {
    await pool.query(`
      CREATE INDEX IF NOT EXISTS knowledge_chunks_embedding_ivfflat_idx
      ON knowledge_chunks
      USING ivfflat (embedding vector_cosine_ops)
      WITH (lists = 100);
    `);
  } catch (error) {
    const pgError = error as { code?: string; message?: string }
    // Race-safe: concurrent workers can still collide while creating the same index.
    if (
      pgError.code === "23505" &&
      pgError.message?.includes("knowledge_chunks_embedding_ivfflat_idx")
    ) {
      return;
    }
    throw error;
  }
}

if (!globalForDb.__interviewPrepVectorInitPromise) {
  globalForDb.__interviewPrepVectorInitPromise = ensurePgVectorReady().catch(
    (error: unknown) => {
      console.error("Failed to initialize pgvector extension/index", error);
      throw error;
    },
  );
}

export const db: Database = drizzle(pool, { schema });

export { schema };
