import { q } from '@/lib/db';
import { now } from '@/lib/now';

// Dipanggil Vercel Cron (harian di Hobby). Pencarian dan checkout juga memanggil
// nm_expire_pending, jadi pesanan kedaluwarsa tidak memblok kamar walau cron jarang jalan.
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get('authorization') !== `Bearer ${secret}`) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const rows = await q<{ booking_code: string }>('SELECT * FROM nm_expire_pending($1)', [await now()]);
  return Response.json({ expired: rows.map((r) => r.booking_code) });
}
