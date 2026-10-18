'use client';

import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { useState } from 'react';
import { guestSignIn } from '@/app/(site)/masuk/actions';
import { FIREBASE_ERRORS, firebaseAuth as auth, firebaseConfigured as configured } from '@/lib/firebase-client';

const input = 'min-h-[52px] rounded-[14px] border border-white/35 bg-white/10 px-3.5 text-[16px] text-white';
const label = 'flex flex-col gap-1.5 text-[14px] font-semibold';

type Mode = 'masuk' | 'daftar';
type Notice = { kind: 'error' | 'info'; text: string };

/** Masuk/daftar akun tamu (Firebase Auth). ID token dikirim ke server; sesi Firebase di browser tidak disimpan. */
export function GuestLoginForm({ next }: { next: string }) {
  const [mode, setMode] = useState<Mode>('masuk');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  // Akun email/password yang belum verifikasi: simpan untuk tombol "Kirim ulang".
  const [unverified, setUnverified] = useState<User | null>(null);

  async function finish(user: User) {
    if (!user.emailVerified) {
      setUnverified(user);
      setNotice({ kind: 'error', text: `Email ${user.email} belum diverifikasi. Buka link verifikasi di inbox (cek juga folder spam), lalu masuk lagi.` });
      return;
    }
    const res = await guestSignIn(await user.getIdToken(), next);
    await signOut(auth());
    if (res?.error) setNotice({ kind: 'error', text: res.error === 'unverified' ? 'Email belum diverifikasi.' : res.error });
  }

  async function run(fn: () => Promise<void>) {
    setBusy(true);
    setNotice(null);
    try {
      await fn();
    } catch (e) {
      const code = (e as { code?: string })?.code ?? '';
      if (code) setNotice({ kind: 'error', text: FIREBASE_ERRORS[code] ?? 'Gagal masuk. Coba lagi.' });
      else throw e; // redirect dari server action
    } finally {
      setBusy(false);
    }
  }

  const google = () => run(async () => finish((await signInWithPopup(auth(), new GoogleAuthProvider())).user));

  const submit = (fd: FormData) =>
    run(async () => {
      const email = String(fd.get('email')).trim();
      const password = String(fd.get('password'));
      if (mode === 'masuk') {
        setUnverified(null);
        await finish((await signInWithEmailAndPassword(auth(), email, password)).user);
        return;
      }
      const name = String(fd.get('name')).trim();
      if (name.length < 2) {
        setNotice({ kind: 'error', text: 'Isi nama lengkap.' });
        return;
      }
      const { user } = await createUserWithEmailAndPassword(auth(), email, password);
      await updateProfile(user, { displayName: name });
      await sendEmailVerification(user);
      await signOut(auth());
      setMode('masuk');
      setNotice({ kind: 'info', text: `Akun dibuat. Kami kirim link verifikasi ke ${email}. Buka link itu, lalu masuk di sini.` });
    });

  const resend = () =>
    run(async () => {
      if (!unverified) return;
      await sendEmailVerification(unverified);
      await signOut(auth());
      setUnverified(null);
      setNotice({ kind: 'info', text: 'Link verifikasi dikirim ulang. Cek inbox dan folder spam.' });
    });

  const reset = (form: HTMLFormElement | null) =>
    run(async () => {
      const email = String(new FormData(form ?? undefined).get('email') ?? '').trim();
      if (!email) {
        setNotice({ kind: 'error', text: 'Isi email dulu, lalu tekan Lupa password.' });
        return;
      }
      await sendPasswordResetEmail(auth(), email);
      setNotice({ kind: 'info', text: `Kalau ${email} terdaftar, link ganti password sudah kami kirim.` });
    });

  return (
    <form
      aria-labelledby="guest-login-title"
      onSubmit={(e) => {
        e.preventDefault();
        submit(new FormData(e.currentTarget));
      }}
      className="glass-panel flex w-full flex-[0_1_440px] flex-col gap-4 rounded-[34px] p-6 md:p-8"
    >
      <h2 id="guest-login-title" className="font-display text-[26px]">
        {mode === 'masuk' ? 'Masuk' : 'Daftar akun'}
      </h2>

      {!configured && (
        <p role="status" className="rounded-2xl border border-yellow-400/40 bg-yellow-400/15 px-4 py-3 text-[14px] text-[#FDE68A]">
          Login belum dikonfigurasi. Isi NEXT_PUBLIC_FIREBASE_* dan FIREBASE_ADMIN_* (docs/SETUP.md bagian 3).
        </p>
      )}

      <button
        type="button"
        disabled={!configured || busy}
        onClick={google}
        className="btn flex min-h-[54px] cursor-pointer items-center justify-center gap-2.5 rounded-2xl border-0 bg-white font-bold text-nm-ink disabled:opacity-50"
      >
        {mode === 'masuk' ? 'Masuk' : 'Daftar'} dengan Google
      </button>

      <div aria-hidden="true" className="flex items-center gap-2.5 text-[13px] text-white/70">
        <span className="h-px flex-1 bg-white/25" />
        atau pakai email
        <span className="h-px flex-1 bg-white/25" />
      </div>

      {mode === 'daftar' && (
        <label className={label}>
          Nama lengkap
          <input name="name" required autoComplete="name" maxLength={100} disabled={!configured} className={input} />
        </label>
      )}
      <label className={label}>
        Email
        <input name="email" type="email" required autoComplete="email" disabled={!configured} className={input} />
      </label>
      <label className={label}>
        Password
        <input
          name="password"
          type="password"
          required
          minLength={6}
          autoComplete={mode === 'masuk' ? 'current-password' : 'new-password'}
          disabled={!configured}
          className={input}
        />
      </label>

      {mode === 'masuk' && (
        <button
          type="button"
          disabled={!configured || busy}
          onClick={(e) => reset(e.currentTarget.form)}
          className="-mt-2 min-h-11 cursor-pointer self-end border-0 bg-transparent px-1 text-[14px] font-semibold text-white/85 underline underline-offset-2"
        >
          Lupa password?
        </button>
      )}

      <button
        type="submit"
        disabled={!configured || busy}
        className="btn btn-primary min-h-14 cursor-pointer rounded-2xl border-0 bg-nm-orange font-display text-[15px] text-nm-ink disabled:opacity-50"
      >
        {busy ? 'Memproses…' : mode === 'masuk' ? 'Masuk' : 'Daftar'}
      </button>

      {notice && (
        <div
          role={notice.kind === 'error' ? 'alert' : 'status'}
          className={`flex flex-col gap-2 rounded-2xl px-4 py-3 text-[14px] font-semibold ${notice.kind === 'error' ? 'bg-white/10 text-[#FDE68A]' : 'bg-white/15 text-white'}`}
        >
          {notice.text}
          {unverified && (
            <button
              type="button"
              disabled={busy}
              onClick={resend}
              className="min-h-11 cursor-pointer self-start rounded-xl border border-white/40 bg-transparent px-3 text-[14px] font-semibold text-white"
            >
              Kirim ulang link verifikasi
            </button>
          )}
        </div>
      )}

      <p className="text-[14px] text-white/85">
        {mode === 'masuk' ? 'Belum punya akun?' : 'Sudah punya akun?'}{' '}
        <button
          type="button"
          onClick={() => {
            setMode(mode === 'masuk' ? 'daftar' : 'masuk');
            setNotice(null);
            setUnverified(null);
          }}
          className="min-h-11 cursor-pointer border-0 bg-transparent px-1 font-bold text-white underline underline-offset-2"
        >
          {mode === 'masuk' ? 'Daftar' : 'Masuk'}
        </button>
      </p>
    </form>
  );
}
