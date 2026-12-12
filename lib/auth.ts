import 'server-only';
import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { cookies } from 'next/headers';
import { connection } from 'next/server';
import { redirect } from 'next/navigation';
import { cache } from 'react';
import { q } from './db';

// Login staf: Firebase Auth (Google atau email/password) → cookie sesi httpOnly,
// lalu dicocokkan ke tabel staff. Tidak ada pendaftaran publik.

export type Role = 'Owner' | 'Resepsionis';
export type Staff = { staff_id: number; full_name: string; email: string; role: Role };

const COOKIE = 'nm_staff';
const SESSION_MS = 5 * 24 * 60 * 60 * 1000; // 5 hari

/** Firebase Admin (dipakai juga untuk akun tamu di lib/guest-auth.ts). null = belum dikonfigurasi. */
export function adminAuth() {
  // trim: nilai yang ditempel di dashboard hosting sering ikut spasi/baris baru.
  const [projectId, clientEmail, key] = ['FIREBASE_ADMIN_PROJECT_ID', 'FIREBASE_ADMIN_CLIENT_EMAIL', 'FIREBASE_ADMIN_PRIVATE_KEY'].map((k) => process.env[k]?.trim());
  if (!projectId || !clientEmail || !key || key.includes('...')) return null;
  const app =
    getApps()[0] ??
    initializeApp({ credential: cert({ projectId, clientEmail, privateKey: key.replace(/^"|"$/g, '').replace(/\\n/g, '\n') }) });
  return getAuth(app);
}

/**
 * Hanya untuk `npm run dev` tanpa Firebase: ADMIN_DEV_EMAIL = email di tabel staff.
 * Tidak pernah aktif di build production (Vercel), apa pun isi env-nya.
 */
const devEmail = () => (process.env.NODE_ENV === 'development' ? process.env.ADMIN_DEV_EMAIL?.toLowerCase() : undefined);
export const devLoginEnabled = () => Boolean(devEmail());

async function staffByEmail(email: string) {
  const [s] = await q<Staff>('SELECT staff_id, full_name, email, role FROM staff WHERE lower(email) = lower($1)', [email]);
  return s ?? null;
}

/**
 * Tukar ID token Firebase dengan cookie sesi. Email harus ada di tabel staff;
 * firebase_uid diisi saat login pertama, dan login berikutnya harus dari UID yang sama.
 */
export async function startSession(idToken: string): Promise<{ error?: string }> {
  const auth = adminAuth();
  if (!auth) return { error: 'Login staf belum dikonfigurasi (Firebase).' };
  let decoded;
  try {
    decoded = await auth.verifyIdToken(idToken, true);
  } catch (e) {
    console.error('Login staf: verifikasi ID token gagal', (e as { code?: string })?.code, (e as Error)?.message);
    return { error: 'Sesi login tidak valid. Coba masuk lagi.' };
  }
  if (!decoded.email) return { error: 'Akun ini tidak punya email.' };
  // Tanpa ini, siapa pun bisa daftar akun email/password memakai email staf yang belum pernah login.
  if (!decoded.email_verified) return { error: 'Email akun ini belum terverifikasi. Masuk dengan Google, atau verifikasi email dulu.' };
  const [linked] = await q<Staff>(
    `UPDATE staff SET firebase_uid = COALESCE(firebase_uid, $2)
      WHERE lower(email) = lower($1) AND (firebase_uid IS NULL OR firebase_uid = $2)
      RETURNING staff_id, full_name, email, role`,
    [decoded.email, decoded.uid],
  );
  if (!linked) return { error: 'Email ini bukan akun staf Namu. Minta pemilik menambahkan email kamu.' };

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

/** Masuk tanpa Firebase, khusus mode development (lihat devEmail). */
export async function startDevSession(): Promise<{ error?: string }> {
  const email = devEmail();
  if (!email) return { error: 'Login development tidak aktif.' };
  if (!(await staffByEmail(email))) return { error: `ADMIN_DEV_EMAIL (${email}) tidak ada di tabel staff.` };
  (await cookies()).set(COOKIE, `dev:${email}`, { httpOnly: true, sameSite: 'lax', path: '/', maxAge: 8 * 60 * 60 });
  return {};
}

export async function endSession() {
  const store = await cookies();
  const value = store.get(COOKIE)?.value;
  store.delete(COOKIE);
  const auth = adminAuth();
  if (auth && value && !value.startsWith('dev:')) {
    try {
      const decoded = await auth.verifySessionCookie(value);
      await auth.revokeRefreshTokens(decoded.sub);
    } catch {
      // sesi sudah tidak berlaku; cukup hapus cookie
    }
  }
}

/** Staf yang sedang login, atau null. Sekali per request. */
export const currentStaff = cache(async (): Promise<Staff | null> => {
  const value = (await cookies()).get(COOKIE)?.value;
  if (!value) return null;

  if (value.startsWith('dev:')) {
    const email = devEmail();
    return email && value === `dev:${email}` ? staffByEmail(email) : null;
  }

  const auth = adminAuth();
  if (!auth) return null;
  await connection(); // verifikasi Firebase membaca jam (Date.now), jadi harus saat request
  try {
    const decoded = await auth.verifySessionCookie(value, true);
    if (!decoded.email_verified) return null;
    const [s] = await q<Staff>('SELECT staff_id, full_name, email, role FROM staff WHERE firebase_uid = $1', [decoded.uid]);
    return s ?? null;
  } catch {
    return null;
  }
});

/** Untuk halaman dan server action admin. Tanpa sesi → ke /admin/login; peran salah → ke /admin. */
export async function requireStaff(role?: Role): Promise<Staff> {
  const staff = await currentStaff();
  if (!staff) redirect('/admin/login');
  if (role && staff.role !== role) redirect('/admin');
  return staff;
}
