'use server';

import { redirect } from 'next/navigation';
import { clearBookingCookie } from '@/lib/booking-cookie';
import { endGuestSession, safeNext, startGuestSession } from '@/lib/guest-auth';

export async function guestSignIn(idToken: string, next: string) {
  const res = await startGuestSession(idToken);
  if (res.error) return res;
  redirect(safeNext(next));
}

export async function guestSignOut() {
  await endGuestSession();
  await clearBookingCookie(); // perangkat bersama: jangan tinggalkan pesanan tamu sebelumnya
  redirect('/');
}
