import Link from 'next/link';
import { Suspense } from 'react';
import { CheckoutForm } from '@/components/checkout-form';
import { StepHeader } from '@/components/step-header';
import { isoDate } from '@/lib/format';
import { requireGuest } from '@/lib/guest-auth';
import { now } from '@/lib/now';
import { roomPhoto } from '@/lib/photos';
import { getAlternatives, getAvailability, getNightBreakdown, getRoomTypeBySlug, getRoomTypes, slugOf } from '@/lib/rooms';
import { parseStay, stayQuery } from '@/lib/stay';

export const metadata = { title: 'Data tamu · Namu Guesthouse' };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default function CheckoutPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<StepHeader step={2} backHref="/kamar" />}>
      <Checkout searchParams={searchParams} />
    </Suspense>
  );
}

async function Checkout({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const query = new URLSearchParams(Object.entries(sp).flatMap(([k, v]) => (typeof v === 'string' ? [[k, v]] : [])));
  const guest = await requireGuest(`/pesan?${query}`);
  const slug = typeof sp.type === 'string' ? sp.type : '';
  const type = await getRoomTypeBySlug(slug);
  const t = await now();
  const today = isoDate(t);

  if (!type) {
    return (
      <>
        <StepHeader step={2} backHref="/kamar" />
        <main className="mx-auto flex max-w-[640px] flex-col gap-4 px-4 py-12">
          <h1 className="font-display text-[34px]">Pilih kamar dulu</h1>
          <p className="text-nm-muted">Tipe kamar tidak ditemukan. Cek ketersediaan lalu pilih tipe kamarnya.</p>
          <Link href="/kamar" className="btn self-start rounded-2xl bg-nm-ink px-5 py-3 font-bold text-white no-underline">
            Cek ketersediaan
          </Link>
        </main>
      </>
    );
  }

  const stay = parseStay(sp, today, type.max_guests);
  const backHref = `/kamar/${slug}?${stayQuery(stay)}`;
  const [availability, nights, types] = await Promise.all([
    getAvailability(t, stay.checkIn, stay.checkOut, stay.guests),
    getNightBreakdown(type.type_id, stay.checkIn, stay.checkOut),
    getRoomTypes(),
  ]);
  const row = availability.find((r) => r.type_id === type.type_id);
  const beds = Object.fromEntries(types.map((x) => [x.type_name, x.bed_config]));

  // Sudah penuh saat halaman dibuka: langsung tampilkan state "baru saja habis".
  const initial =
    row && row.rooms_free > 0
      ? {}
      : {
          unavailable: {
            typeName: type.type_name,
            checkIn: stay.checkIn,
            checkOut: stay.checkOut,
            alternatives: await getAlternatives(type.type_id, stay.checkIn, stay.checkOut, stay.guests, t),
          },
        };

  return (
    <>
      <StepHeader step={2} backHref={backHref} />
      {stay.error && (
        <p role="alert" className="mx-auto mt-4 max-w-[1200px] rounded-2xl bg-[#FFF1BF] px-4 py-3 font-semibold text-[#6B5200] md:mx-6 xl:mx-auto">
          {stay.error}
        </p>
      )}
      <CheckoutForm
        slug={slugOf(type.type_name)}
        typeName={type.type_name}
        stay={stay}
        nights={nights}
        total={row?.stay_total ?? '0'}
        photo={roomPhoto(slug).src}
        beds={beds}
        initial={initial}
        guest={{ email: guest.email, name: guest.name ?? '' }}
      />
    </>
  );
}
