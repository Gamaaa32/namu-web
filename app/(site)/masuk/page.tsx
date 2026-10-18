import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { GuestLoginForm } from '@/components/guest-login-form';
import { PhotoFill } from '@/components/photo';
import { SiteHeader } from '@/components/site-header';
import { currentGuest, safeNext } from '@/lib/guest-auth';
import { PHOTOS } from '@/lib/photos';

export const metadata = { title: 'Masuk · Namu Guesthouse', robots: { index: false } };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default function GuestLoginPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <div className="relative min-h-dvh overflow-hidden bg-nm-ink text-white">
      <PhotoFill src={PHOTOS.hero} priority sizes="100vw" />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[linear-gradient(180deg,rgba(30,27,24,0.7)_0%,rgba(30,27,24,0.92)_100%)] md:bg-[linear-gradient(90deg,rgba(30,27,24,0.92)_0%,rgba(30,27,24,0.6)_55%,rgba(30,27,24,0.3)_100%)]"
      />
      <SiteHeader />
      <main className="relative px-4 pt-6 pb-32 md:px-6 md:pt-14 md:pb-20">
        <div className="mx-auto flex w-full max-w-[1200px] flex-wrap items-center justify-between gap-10">
          <div className="flex flex-[1_1_480px] flex-col gap-[22px]">
            <h1 className="font-display text-[40px] tracking-[-0.02em] md:text-[64px] md:leading-[0.88]">Masuk untuk memesan</h1>
            <p className="max-w-[460px] text-white/85">
              Lihat kamar dan harga tidak perlu akun. Untuk memesan dan mengecek pesanan, masuk dulu supaya semua pesananmu
              tersimpan di satu tempat.
            </p>
          </div>
          <Suspense fallback={<GuestLoginForm next="/" />}>
            <Gate searchParams={searchParams} />
          </Suspense>
        </div>
      </main>
    </div>
  );
}

async function Gate({ searchParams }: { searchParams: SearchParams }) {
  const next = safeNext((await searchParams).next);
  if (await currentGuest()) redirect(next);
  return <GuestLoginForm next={next} />;
}
