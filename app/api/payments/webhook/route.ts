import { q } from '@/lib/db';
import { friendlyDbError, pgCode } from '@/lib/db-errors';
import { now } from '@/lib/now';
import { parseWebhook, verifyWebhook } from '@/lib/payments';

// Notifikasi payment gateway (docs/API.md). Tanda tangan diverifikasi di lib/payments.ts.
export async function POST(req: Request) {
  const raw = await req.text();
  if (!(await verifyWebhook(raw, req.headers))) {
    return Response.json({ error: 'Tanda tangan tidak valid' }, { status: 401 });
  }
  const event = parseWebhook(raw);
  if (!event) return Response.json({ error: 'Body tidak dikenal' }, { status: 400 });
  if (!event.paid) return Response.json({ ok: true, ignored: 'belum lunas' });

  const [r] = await q<{ reservation_id: number }>('SELECT reservation_id FROM reservation WHERE booking_code = $1', [event.orderId]);
  if (!r) return Response.json({ error: 'Pesanan tidak ditemukan' }, { status: 404 });

  try {
    // 0 baris = status bukan Pending lagi (sudah lunas/dibatalkan): tetap 200 supaya gateway berhenti mengirim ulang.
    const rows = await q('SELECT * FROM nm_confirm_payment($1, $2, $3, $4)', [r.reservation_id, event.method, await now(), event.transactionId]);
    return Response.json({ ok: true, confirmed: rows.length > 0 });
  } catch (e) {
    // gateway_ref UNIQUE: webhook yang sama terkirim dua kali.
    if (pgCode(e) === '23505') return Response.json({ ok: true, duplicate: true });
    return Response.json({ error: friendlyDbError(e) }, { status: 500 });
  }
}
