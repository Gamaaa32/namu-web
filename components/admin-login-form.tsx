'use client';

import { getApps, initializeApp } from 'firebase/app';
import { GoogleAuthProvider, getAuth, signInWithEmailAndPassword, signInWithPopup, signOut, type User } from 'firebase/auth';
import { useState } from 'react';
import { signIn, signInDev } from '@/app/admin/login/actions';

// Konfigurasi web Firebase memang publik (docs/SETUP.md). Rahasia ada di FIREBASE_ADMIN_* (server).
const config = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};
const configured = Boolean(config.apiKey && config.authDomain && config.projectId);
const auth = () => getAuth(getApps()[0] ?? initializeApp(config));

const FIREBASE_ERRORS: Record<string, string> = {
  'auth/invalid-credential': 'Email atau password salah.',
  'auth/wrong-password': 'Email atau password salah.',
  'auth/user-not-found': 'Email atau password salah.',
  'auth/too-many-requests': 'Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.',
  'auth/popup-closed-by-user': 'Jendela login Google ditutup sebelum selesai.',
  'auth/network-request-failed': 'Koneksi internet bermasalah.',
};

const input = 'min-h-[52px] rounded-[14px] border border-white/35 bg-white/10 px-3.5 text-[16px] text-white';

export function AdminLoginForm({ devLogin }: { devLogin: boolean }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  // ID token → server (verifikasi + cookie sesi). Sesi Firebase di browser tidak disimpan.
  async function finish(user: User) {
    const res = await signIn(await user.getIdToken());
    await signOut(auth());
    if (res?.error) setError(res.error);
  }

  async function run(fn: () => Promise<void>) {
    setBusy(true);
    setError('');
    try {
      await fn();
    } catch (e) {
      const code = (e as { code?: string })?.code ?? '';
      if (code) setError(FIREBASE_ERRORS[code] ?? 'Gagal masuk. Coba lagi.');
      else throw e; // redirect dari server action
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      aria-labelledby="login-title"
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        run(async () => {
          const cred = await signInWithEmailAndPassword(auth(), String(fd.get('email')), String(fd.get('password')));
          await finish(cred.user);
        });
      }}
      className="glass-panel flex w-full flex-[0_1_440px] flex-col gap-4 rounded-[34px] p-6 md:p-8"
    >
      <h2 id="login-title" className="font-display text-[26px]">
        Masuk staf
      </h2>

      {!configured && (
        <p role="status" className="rounded-2xl border border-yellow-400/40 bg-yellow-400/15 px-4 py-3 text-[14px] text-[#FDE68A]">
          Login Firebase belum dikonfigurasi. Isi NEXT_PUBLIC_FIREBASE_* dan FIREBASE_ADMIN_* (docs/SETUP.md bagian 3).
        </p>
      )}

      <button
        type="button"
        disabled={!configured || busy}
        onClick={() => run(async () => finish((await signInWithPopup(auth(), new GoogleAuthProvider())).user))}
        className="btn flex min-h-[54px] cursor-pointer items-center justify-center gap-2.5 rounded-2xl border-0 bg-white font-bold text-nm-ink disabled:opacity-50"
      >
        Masuk dengan Google
      </button>

      <div aria-hidden="true" className="flex items-center gap-2.5 text-[13px] text-white/70">
        <span className="h-px flex-1 bg-white/25" />
        atau
        <span className="h-px flex-1 bg-white/25" />
      </div>

      <label className="flex flex-col gap-1.5 text-[14px] font-semibold">
        Email staf
        <input name="email" type="email" required autoComplete="username" disabled={!configured} className={input} />
      </label>
      <label className="flex flex-col gap-1.5 text-[14px] font-semibold">
        Password
        <input name="password" type="password" required autoComplete="current-password" disabled={!configured} className={input} />
      </label>
      <button
        type="submit"
        disabled={!configured || busy}
        className="btn btn-primary min-h-14 cursor-pointer rounded-2xl border-0 bg-nm-orange font-display text-[15px] text-nm-ink disabled:opacity-50"
      >
        {busy ? 'Memeriksa…' : 'Masuk'}
      </button>

      {error && (
        <p role="alert" className="rounded-2xl bg-white/10 px-4 py-3 text-[14px] font-semibold text-[#FDE68A]">
          {error}
        </p>
      )}

      <span className="text-[13px] text-white/75">Akun staf dibuat oleh pemilik Namu. Lupa password? Minta reset ke pemilik.</span>

      {devLogin && (
        <button
          type="button"
          onClick={() => run(async () => {
            const res = await signInDev();
            if (res?.error) setError(res.error);
          })}
          className="min-h-11 cursor-pointer rounded-xl border border-dashed border-white/50 bg-transparent text-[14px] font-semibold text-white"
        >
          Masuk development (tanpa Firebase)
        </button>
      )}
    </form>
  );
}
