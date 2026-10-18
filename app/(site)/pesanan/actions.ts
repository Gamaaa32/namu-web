'use server';

import { refresh } from 'next/cache';
import { clearBookingCookie, getBookingCookie, setBookingCookie } from '@/lib/booking-cookie';
import { q } from '@/lib/db';
import { friendlyDbError } from '@/lib/db-errors';
import { currentGuest } from '@/lib/guest-auth';
import { now } from '@/lib/now';
import { lookupBooking } from '@/lib/reservations';
import { ARRIVALS } from '@/lib/stay';

export type ActionState = { ok?: string; error?: string; values?: Record<string, string> };

const text = (fd: FormData, key: string) => String(fd.get(key) ?? '').trim();

/** Cari pesanan: kode 6 huruf + email akun → nm_lookup_booking, lalu simpan di cookie httpOnly. */
export async function findBooking(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const code = text(fd, 'code').toUpperCase();
  const values = { code };
  const guest = await currentGuest();
  if (!guest) return { error: 'Sesi masuk sudah habis. Muat ulang halaman lalu masuk lagi.', values };
  if (!/^[A-Z0-9]{6}$/.test(code)) return { error: 'Isi 6 karakter kode booking.', values };
  const email = guest.email;
  const booking = await lookupBooking(code, email);
  if (!booking) {
    await clearBookingCookie(); // jangan tampilkan pesanan lama di bawah pesan "tidak ditemukan"
    return { error: 'notfound', values };
  }
  const prev = await getBookingCookie();
  await setBookingCookie({ code, email, method: prev?.code === code ? prev.method : undefined });
  return { values };
}

/** Pilih pesanan dari daftar "Pesananmu". */
export async function openBooking(code: string) {
  const guest = await currentGuest();
  if (!guest || !(await lookupBooking(code, guest.email))) return;
  const prev = await getBookingCookie();
  await setBookingCookie({ code, email: guest.email, method: prev?.code === code ? prev.method : undefined });
  refresh();
}

export async function forgetBooking() {
  await clearBookingCookie();
}

/** Kode + email selalu dari cookie, bukan dari form, dan harus milik akun yang login. */
async function current() {
  const [c, guest] = await Promise.all([getBookingCookie(), currentGuest()]);
  if (!c || !guest || c.email !== guest.email) throw new Error('no-booking');
  return c;
}

export async function updateNote(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const arrival = text(fd, 'arrival');
  const request = text(fd, 'request');
  const values = { arrival, request };
  if (!ARRIVALS.some((a) => a.value === arrival)) return { error: 'Pilih perkiraan jam tiba.', values };
  if (request.length > 300) return { error: 'Catatan maksimal 300 karakter.', values };
  try {
    const { code, email } = await current();
    const rows = await q('SELECT * FROM nm_update_booking_note($1, $2, $3, $4)', [code, email, arrival, request]);
    if (rows.length === 0) return { error: 'Catatan tidak bisa diubah lagi setelah check-in.', values };
  } catch (e) {
    return { error: e instanceof Error && e.message === 'no-booking' ? 'Cari pesananmu dulu.' : friendlyDbError(e), values };
  }
  refresh();
  return { ok: 'Catatan tersimpan.' };
}

export async function cancelBooking(): Promise<ActionState> {
  try {
    const { code, email } = await current();
    // p_min_hours default 24 jam: SEMENTARA sampai kebijakan Namu dikonfirmasi (docs/OPEN-QUESTIONS.md #4).
    await q('SELECT * FROM nm_cancel_booking($1, $2, $3)', [code, email, await now()]);
  } catch (e) {
    return { error: e instanceof Error && e.message === 'no-booking' ? 'Cari pesananmu dulu.' : friendlyDbError(e) };
  }
  refresh();
  return { ok: 'Pesanan dibatalkan.' };
}

export async function submitReview(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const rating = Number(text(fd, 'rating'));
  const comment = text(fd, 'comment');
  const values = { rating: text(fd, 'rating'), comment };
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return { error: 'Pilih 1 sampai 5 bintang.', values };
  if (comment.length < 5 || comment.length > 600) return { error: 'Tulis ulasan 5 sampai 600 karakter.', values };
  try {
    const { code, email } = await current();
    const rows = await q('SELECT * FROM nm_submit_review($1, $2, $3, $4, $5)', [code, email, rating, comment, await now()]);
    if (rows.length === 0) return { error: 'Pesanan tidak ditemukan. Cek lagi kode dan email.', values };
  } catch (e) {
    return { error: e instanceof Error && e.message === 'no-booking' ? 'Cari pesananmu dulu.' : friendlyDbError(e), values };
  }
  refresh();
  return { ok: 'Terima kasih! Ulasanmu sudah tersimpan.' };
}
