import { currentGuest } from '@/lib/guest-auth';
import { now } from '@/lib/now';
import { renderReceipt } from '@/lib/receipt-pdf';
import { getReceipt } from '@/lib/reservations';

// GET /api/receipt/[code] (docs/RECEIPT.md). Wajib login; email dari akun, bukan dari URL.
export async function GET(_req: Request, ctx: RouteContext<'/api/receipt/[code]'>) {
  const code = (await ctx.params).code.toUpperCase();
  const guest = await currentGuest();
  if (!guest) return Response.json({ error: 'Masuk dulu lewat Cek pesanan.' }, { status: 401 });

  const receipt = await getReceipt(code, guest.email);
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
