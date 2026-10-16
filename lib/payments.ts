import 'server-only';
import type { PayMethod } from './booking-cookie';

// Payment gateway belum dipilih (Midtrans atau Xendit, docs/OPEN-QUESTIONS.md #7).
// Saat dipilih, isi dua fungsi ini; route webhook tidak perlu diubah.

export type WebhookEvent = { orderId: string; transactionId: string; method: PayMethod; paid: boolean };

/**
 * Verifikasi tanda tangan webhook dengan PAYMENT_WEBHOOK_SECRET.
 * TODO: implementasi sesuai gateway. Sampai saat itu SELALU false, supaya tidak
 * ada pihak luar yang bisa menandai pesanan lunas lewat URL webhook.
 */
// eslint-disable-next-line @typescript-eslint/no-unused-vars -- dipakai saat gateway dipasang
export async function verifyWebhook(rawBody: string, headers: Headers): Promise<boolean> {
  return false;
}

/** Ubah body webhook gateway ke bentuk umum. order_id = booking_code. TODO: sesuaikan dengan gateway. */
export function parseWebhook(rawBody: string): WebhookEvent | null {
  try {
    const b = JSON.parse(rawBody);
    if (typeof b?.order_id !== 'string' || typeof b?.transaction_id !== 'string') return null;
    return {
      orderId: b.order_id.toUpperCase(),
      transactionId: b.transaction_id,
      method: b.payment_type === 'bank_transfer' ? 'Transfer' : 'QRIS',
      paid: b.transaction_status === 'settlement' || b.transaction_status === 'capture',
    };
  } catch {
    return null;
  }
}
