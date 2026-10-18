import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { AdminLoginForm } from '@/components/admin-login-form';
import { Wordmark } from '@/components/logo';
import { PhotoFill } from '@/components/photo';
import { currentStaff, devLoginEnabled } from '@/lib/auth';
import { PHOTOS } from '@/lib/photos';

export const metadata = { title: 'Masuk staf · Namu Guesthouse', robots: { index: false } };

export default function AdminLoginPage() {
  return (
    <div className="relative flex min-h-dvh items-center overflow-hidden bg-nm-ink px-4 py-10 text-white md:px-6">
      <PhotoFill src={PHOTOS.roomBackdrop} priority sizes="100vw" />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[linear-gradient(90deg,rgba(30,27,24,0.92)_0%,rgba(30,27,24,0.6)_55%,rgba(30,27,24,0.3)_100%)]"
      />
      <div className="relative mx-auto flex w-full max-w-[1200px] flex-wrap items-center justify-between gap-10">
        <div className="flex flex-[1_1_480px] flex-col gap-[22px]">
          <span className="self-start">
            <Wordmark size="lg" />
          </span>
          <h1 className="font-display text-[44px] tracking-[-0.02em] md:text-[64px] md:leading-[0.88]">Meja resepsionis</h1>
          <p className="max-w-[460px] text-white/85">
            Kalender kamar, tamu yang tiba hari ini, dan pembayaran dalam satu layar. Hanya untuk staf Namu.
          </p>
        </div>
        <Suspense fallback={<AdminLoginForm devLogin={false} />}>
          <LoginGate />
        </Suspense>
      </div>
    </div>
  );
}

async function LoginGate() {
  if (await currentStaff()) redirect('/admin');
  return <AdminLoginForm devLogin={devLoginEnabled()} />;
}
