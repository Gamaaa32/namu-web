import { getBookingCookie } from '@/lib/booking-cookie';
import { now } from '@/lib/now';
import { renderReceipt } from '@/lib/receipt-pdf';
import { getReceipt } from '@/lib/reservations';

// GET /api/receipt/[code] (docs/RECEIPT.md). Email dari cookie httpOnly, bukan dari URL.
export async function GET(_req: Request, ctx: RouteContext<'/api/receipt/[code]'>) {
  const code = (await ctx.params).code.toUpperCase();
  const cookie = await getBookingCookie();
  if (!cookie || cookie.code.toUpperCase() !== code) {
    return Response.json({ error: 'Buka lewat Cek pesanan dulu.' }, { status: 404 });
  }

  const receipt = await getReceipt(code, cookie.email);
  if (!receipt) return Response.json({ error: 'Pesanan tidak ditemukan.' }, { status: 404 });
  if (!['Confirmed', 'CheckedIn', 'CheckedOut'].includes(receipt.status) || Number(receipt.balance_due) > 0) {
    return Response.json({ error: 'Selesaikan pembayaran dulu.' }, { status: 409 });
  }

  const pdf = await renderReceipt(receipt, await now());
  return new Response(new Uint8Array(pdf), {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="Bukti-Namu-${code}.pdf"`,
      'Cache-Control': 'private, no-store',
    },
  });
}
