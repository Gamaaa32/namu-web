import 'server-only';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { connection } from 'next/server';
import { cache } from 'react';
import { adminAuth } from './auth';

// Akun tamu: Firebase Auth (Google atau email/password) → cookie sesi httpOnly nm_guest.
// Akun dicocokkan ke tabel guest lewat email, jadi email WAJIB sudah terverifikasi:
// tanpa itu orang bisa mendaftar dengan email tamu lain lalu melihat pesanannya.

export type Guest = { uid: string; email: string; name: string | null };

const COOKIE = 'nm_guest';
const SESSION_MS = 14 * 24 * 60 * 60 * 1000; // batas maksimal cookie sesi Firebase

export async function startGuestSession(idToken: string): Promise<{ error?: string }> {
  const auth = adminAuth();
  if (!auth) return { error: 'Login belum dikonfigurasi. Hubungi Namu lewat WhatsApp.' };
  let decoded;
  try {
    decoded = await auth.verifyIdToken(idToken, true);
  } catch (e) {
    console.error('Login tamu: verifikasi ID token gagal', (e as { code?: string })?.code, (e as Error)?.message);
    return { error: 'Sesi login tidak valid. Coba masuk lagi.' };
  }
  if (!decoded.email) return { error: 'Akun ini tidak punya email.' };
  if (!decoded.email_verified) return { error: 'unverified' };

  const session = await auth.createSessionCookie(idToken, { expiresIn: SESSION_MS });
  (await cookies()).set(COOKIE, session, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_MS / 1000,
  });
  return {};
}

export async function endGuestSession() {
  (await cookies()).delete(COOKIE);
}

/** Tamu yang sedang login, atau null. Sekali per request. */
export const currentGuest = cache(async (): Promise<Guest | null> => {
  const value = (await cookies()).get(COOKIE)?.value;
  if (!value) return null;
  const auth = adminAuth();
  if (!auth) return null;
  await connection(); // verifikasi Firebase membaca jam, jadi harus saat request
  try {
    const d = await auth.verifySessionCookie(value);
    if (!d.email || !d.email_verified) return null;
    return { uid: d.uid, email: d.email.toLowerCase(), name: typeof d.name === 'string' ? d.name : null };
  } catch {
    return null;
  }
});

/** Hanya path di situs sendiri (cegah open redirect lewat ?next=). */
export const safeNext = (next: unknown, fallback = '/') =>
  typeof next === 'string' && next.startsWith('/') && !next.startsWith('//') && !next.startsWith('/\\') ? next : fallback;

/** Halaman yang wajib login: tanpa sesi → /masuk?next=<halaman ini>. */
export async function requireGuest(next: string): Promise<Guest> {
  const guest = await currentGuest();
  if (!guest) redirect(`/masuk?next=${encodeURIComponent(safeNext(next))}`);
  return guest;
}
