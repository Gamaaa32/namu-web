import 'server-only';
import { connection } from 'next/server';
import { Pool, types } from 'pg';

// DATE dibiarkan string "YYYY-MM-DD" supaya tidak bergeser zona waktu di server UTC.
types.setTypeParser(1082, (v) => v);

// Neon: pakai connection string "pooled". Satu Pool per instance serverless.
const globalForPg = globalThis as unknown as { pgPool?: Pool };

function createPool() {
  const p = new Pool({ connectionString: process.env.DATABASE_URL, max: 5 });
  p.on('connect', (client) => {
    client.query("SET TIME ZONE 'Asia/Jakarta'").catch(() => {});
  });
  return p;
}

export const pool = globalForPg.pgPool ?? createPool();
if (process.env.NODE_ENV !== 'production') globalForPg.pgPool = pool;

// Data dari DB selalu segar: tunggu request dulu, jangan ikut prerender.
export async function q<T>(sql: string, params: unknown[] = []): Promise<T[]> {
  await connection();
  const { rows } = await pool.query(sql, params);
  return rows as T[];
}

/** Beberapa query dalam satu transaksi (BEGIN/COMMIT, ROLLBACK kalau ada error). */
export async function tx<T>(fn: (query: <R>(sql: string, params?: unknown[]) => Promise<R[]>) => Promise<T>): Promise<T> {
  await connection();
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(async <R,>(sql: string, params: unknown[] = []) => (await client.query(sql, params)).rows as R[]);
    await client.query('COMMIT');
    return result;
  } catch (e) {
    await client.query('ROLLBACK').catch(() => {});
    throw e;
  } finally {
    client.release();
  }
}
