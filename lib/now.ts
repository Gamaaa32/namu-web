import { connection } from 'next/server';

// "Sekarang" untuk semua parameter p_now: DEMO_NOW kalau diisi, selain itu jam asli.
export async function now(): Promise<Date> {
  await connection();
  return process.env.DEMO_NOW ? new Date(process.env.DEMO_NOW) : new Date();
}
