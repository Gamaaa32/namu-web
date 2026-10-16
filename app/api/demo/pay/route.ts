import { getBookingCookie } from '@/lib/booking-cookie';
import { q } from '@/lib/db';
import { friendlyDbError, pgCode } from '@/lib/db-errors';
import { now } from '@/lib/now';
import { lookupBooking } from '@/lib/reservations';

// Simulasi bayar untuk presentasi. Hanya aktif kalau DEMO_MODE=true, dan hanya untuk
// pesanan di cookie nm_booking (perangkat yang memesan).
export async function POST(req: Request) {
  if (process.env.DEMO_MODE !== 'true') return Response.json({ error: 'Tidak tersedia' }, { status: 404 });

  const body = await req.json().catch(() => null);
  const code = typeof body?.code === 'string' ? body.code.toUpperCase() : '';
  const cookie = await getBookingCookie();
  if (!cookie || cookie.code.toUpperCase() !== code) {
    return Response.json({ error: 'Buka dari perangkat yang dipakai memesan.' }, { status: 403 });
  }

  const booking = await lookupBooking(code, cookie.email);
  if (!booking) return Response.json({ error: 'Pesanan tidak ditemukan.' }, { status: 404 });

  try {
    const rows = await q('SELECT * FROM nm_confirm_payment($1, $2, $3, $4)', [
      booking.reservation_id,
      cookie.method ?? 'QRIS',
      await now(),
      `DEMO-${code}`,
    ]);
    if (rows.length === 0) return Response.json({ error: 'Pesanan ini sudah tidak menunggu pembayaran.' }, { status: 409 });
    return Response.json({ ok: true });
  } catch (e) {
    if (pgCode(e) === '23505') return Response.json({ ok: true, duplicate: true });
    return Response.json({ error: friendlyDbError(e) }, { status: 500 });
  }
}
