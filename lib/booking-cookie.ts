import 'server-only';
import { cookies } from 'next/headers';

// Cookie httpOnly nm_booking = {code, email, method}: pesanan yang sedang dibuka dan cara bayarnya.
// BUKAN izin akses: hak melihat pesanan selalu dicek dari akun yang login (lib/guest-auth.ts).
const NAME = 'nm_booking';
const MAX_AGE = 2 * 60 * 60; // 2 jam

export type PayMethod = 'QRIS' | 'Transfer';
export type BookingCookie = { code: string; email: string; method?: PayMethod };

export async function setBookingCookie(value: BookingCookie) {
  (await cookies()).set(NAME, JSON.stringify(value), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: MAX_AGE,
  });
}

export async function clearBookingCookie() {
  (await cookies()).delete(NAME);
}

export async function getBookingCookie(): Promise<BookingCookie | null> {
  const raw = (await cookies()).get(NAME)?.value;
  if (!raw) return null;
  try {
    const v = JSON.parse(raw);
    return typeof v?.code === 'string' && typeof v?.email === 'string' ? v : null;
  } catch {
    return null;
  }
}
