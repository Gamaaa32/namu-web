import { getImageProps } from 'next/image';
import Link from 'next/link';
import { Suspense } from 'react';
import { ButtonLink } from '@/components/button';
import {
  CarIcon,
  LeafIcon,
  ShowerIcon,
  SnowIcon,
  StarIcon,
  WifiIcon,
} from '@/components/icons';
import { IllustrativeTag, PhotoFill } from '@/components/photo';
import { SearchForm } from '@/components/search-form';
import { SiteHeader } from '@/components/site-header';
import { addDays, dayMonth, isoDate, monthOf, rupiah, rupiahShort, weekday } from '@/lib/format';
import { GOOGLE_RATING, MAPS_URL } from '@/lib/links';
import { now } from '@/lib/now';
import { ILLUSTRATIVE, PHOTOS, roomPhoto } from '@/lib/photos';
import { getAvailability, getPublicReviews, getRoomTypes, slugOf } from '@/lib/rooms';

const h2 = 'font-display text-[26px] tracking-[-0.02em] md:text-[54px]';

/** Foto hero: HP pakai foto potret, layar lebar pakai fasad landscape (art direction). */
function HeroPhoto() {
  const common = { alt: '', fill: true, priority: true, sizes: '100vw' } as const;
  const wide = getImageProps({ ...common, src: PHOTOS.heroWide }).props;
  const tall = getImageProps({ ...common, src: PHOTOS.hero }).props;
  return (
    <picture>
      <source media="(min-width: 768px)" srcSet={wide.srcSet} sizes={wide.sizes} />
      <img {...tall} alt="" className="absolute inset-0 h-full w-full object-cover object-[55%_30%] md:object-[50%_100%]" />
    </picture>
  );
}

export default function Home() {
  return (
    <>
      <div className="relative overflow-hidden rounded-b-[34px] bg-nm-ink text-white md:rounded-none">
        <HeroPhoto />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[linear-gradient(180deg,rgba(30,27,24,0.55)_0%,rgba(30,27,24,0.85)_100%)] md:bg-[linear-gradient(90deg,rgba(30,27,24,0.94)_0%,rgba(30,27,24,0.74)_46%,rgba(30,27,24,0.18)_100%)]"
        />
        <SiteHeader withLinks />
        <section className="relative px-4 pt-10 pb-6 md:px-6 md:pt-16 md:pb-20">
          <Suspense fallback={<HeroShell />}>
            <Hero />
          </Suspense>
        </section>
      </div>

      <Ticker />

      <main className="px-4 pt-7 md:px-6 md:pt-[72px]">
        <div className="mx-auto flex max-w-[1200px] flex-col gap-[34px] md:gap-24">
          <section aria-labelledby="kamar-title" className="flex flex-col gap-3 md:gap-7">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="flex max-w-[640px] flex-col gap-2.5">
                <h2 id="kamar-title" className={h2}>
                  Tiga tipe kamar
                </h2>
                <p className="hidden text-nm-muted md:block">
                  Lima kamar dalam satu gedung. Pilih tipenya, nomor kamar kami siapkan saat check-in.
                </p>
              </div>
              <div className="hidden md:block">
                <ButtonLink href="/kamar" variant="dark" size="pill" className="min-h-12 px-[22px] text-[17px]">
                  Lihat semua kamar
                </ButtonLink>
              </div>
            </div>
            <Suspense fallback={<div className="h-[300px] rounded-[26px] bg-nm-line/50 md:h-[460px]" />}>
              <RoomTypes />
            </Suspense>
            <p className="hidden text-[15px] text-nm-muted md:block">
              Harga malam Jumat dan Sabtu lebih tinggi. Semua kamar sudah termasuk sarapan, AC, WiFi, dan shower air panas.
            </p>
          </section>

          <Facilities />
          <Location />

          <Suspense fallback={null}>
            <Reviews />
          </Suspense>

          <HouseRules />
        </div>
      </main>
    </>
  );
}

// ---------------------------------------------------------------- Hero

async function Hero() {
  const t = await now();
  const today = isoDate(t);
  const tonight = await getAvailability(t, today, addDays(today, 1), 1);
  return (
    <HeroShell
      form={<SearchForm today={today} checkIn={addDays(today, 1)} checkOut={addDays(today, 2)} />}
      tonight={<Tonight today={today} rows={tonight} />}
    />
  );
}

function HeroShell({ form, tonight }: { form?: React.ReactNode; tonight?: React.ReactNode }) {
  const chip = 'glass-chip inline-flex min-h-10 items-center gap-2 rounded-full px-4 font-semibold';
  return (
    <div className="mx-auto flex max-w-[1200px] flex-wrap items-end gap-[18px] md:gap-8">
      <div className="flex flex-[1_1_600px] flex-col gap-[18px] md:gap-[26px]">
        <span className="glass-chip hidden self-start rounded-full px-3.5 py-[7px] text-[14px] font-semibold md:inline-block">
          Guesthouse 5 kamar di Oro-oro Dowo, Malang
        </span>
        <h1 className="font-display text-[46px] leading-[0.88] tracking-[-0.02em] [text-shadow:0_4px_30px_rgba(0,0,0,0.35)] md:text-[80px] md:leading-[0.86]">
          Tenang di tengah kota
        </h1>
        <p className="max-w-[560px] text-[15px] text-white/[0.88] md:text-[19px]">
          <span className="md:hidden">Penginapan industrial dengan vertical garden. Sarapan termasuk.</span>
          <span className="hidden md:inline">
            Penginapan bergaya industrial dengan vertical garden di tengah Kota Malang. 1,5 km dari pusat kota, sarapan
            sudah termasuk.
          </span>
        </p>
        {form ?? <div className="h-[178px] rounded-3xl bg-white/10 md:h-[76px]" />}
        <div className="hidden flex-wrap gap-2.5 text-[15px] md:flex">
          <span className={chip}>Check-in 14.00</span>
          <span className={chip}>Check-out 12.00</span>
          <span className={chip}>
            <StarIcon size={16} className="text-nm-orange" />
            {GOOGLE_RATING.score} di Google, {GOOGLE_RATING.count} ulasan
          </span>
        </div>
      </div>
      <div className="w-full md:w-auto md:flex-[0_1_330px]">{tonight}</div>
    </div>
  );
}

type Tonight = Awaited<ReturnType<typeof getAvailability>>;

/** Kartu "Malam ini": nm_availability(hari ini, besok, 1 tamu). */
function Tonight({ today, rows }: { today: string; rows: Tonight }) {
  const total = rows.reduce((s, r) => s + r.rooms_total, 0);
  const free = rows.reduce((s, r) => s + r.rooms_free, 0);
  const pick = rows.find((r) => r.rooms_free > 0);
  const bars = Array.from({ length: total }, (_, i) => i >= total - free);
  const label = `${total - free} dari ${total} kamar terisi`;

  if (!pick) {
    return (
      <Link href="/kamar" className="glass-panel flex flex-col gap-2 rounded-[20px] px-3.5 py-3 text-white no-underline md:rounded-[30px] md:p-6">
        <strong className="text-[15px] md:font-display md:text-[34px] md:leading-none">Malam ini penuh</strong>
        <span className="text-[13px] text-white/80 md:text-[15px]">Cek tanggal lain.</span>
      </Link>
    );
  }

  const slug = slugOf(pick.type_name);
  return (
    <>
      {/* HP: baris ringkas */}
      <Link
        href={`/kamar/${slug}`}
        className="glass-chip flex items-center justify-between gap-2.5 rounded-[20px] px-3.5 py-3 text-white no-underline md:hidden"
      >
        <span className="flex flex-col leading-[1.3]">
          <strong className="text-[15px]">Malam ini sisa {free} kamar</strong>
          <span className="text-[13px] text-white/80">
            {pick.type_name}, {rupiah(pick.stay_total)}
          </span>
        </span>
        <span aria-label={label} role="img" className="grid auto-cols-[8px] grid-flow-col gap-[3px]">
          {bars.map((isFree, i) => (
            <span key={i} className={`h-[22px] rounded ${isFree ? 'bg-nm-orange' : 'bg-white/30'}`} />
          ))}
        </span>
      </Link>

      {/* Desktop: kartu kaca */}
      <aside aria-label="Ketersediaan malam ini" className="glass-panel hidden flex-col gap-3.5 rounded-[30px] p-6 text-white md:flex">
        <span className="text-[14px] text-white/80">Malam ini, {dayMonth(today)}</span>
        <strong className="font-display text-[34px] leading-none">Sisa {free} kamar</strong>
        <span aria-label={label} role="img" className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${total}, minmax(0, 1fr))` }}>
          {bars.map((isFree, i) => (
            <span key={i} className={`h-2.5 rounded-full ${isFree ? 'bg-nm-orange' : 'bg-white/30'}`} />
          ))}
        </span>
        <span className="text-[15px] text-white/[0.88]">
          {pick.type_name}, {rupiah(pick.stay_total)} untuk malam {weekday(today)}.
        </span>
        <Link
          href={`/kamar/${slug}`}
          className="btn inline-flex min-h-12 items-center justify-center rounded-[14px] border border-white/40 font-bold text-white no-underline"
        >
          Lihat {pick.type_name}
        </Link>
      </aside>
    </>
  );
}

// ---------------------------------------------------------------- Ticker

const FACTS = [
  'Sarapan kopi, teh, dan roti setiap pagi',
  'Shower air panas di semua kamar',
  'Check-in 14.00, check-out 12.00',
  'Jalan kaki ke Pasar Oro-oro Dowo',
  'Parkir 4–5 mobil di gang',
  '10,3 km dari bandara',
];

function Ticker() {
  return (
    <div aria-label="Sekilas tentang Namu" className="ticker hidden overflow-hidden bg-nm-orange py-3.5 font-bold text-nm-ink md:block">
      <div className="flex w-max gap-10 whitespace-nowrap [animation:nm-ticker_46s_linear_infinite]">
        {[...FACTS, ...FACTS].map((t, i) => (
          <span key={i} aria-hidden={i >= FACTS.length || undefined} className="inline-flex items-center gap-10">
            {t}
            <LeafIcon size={18} />
          </span>
        ))}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- Tipe kamar

async function RoomTypes() {
  const types = await getRoomTypes();
  return (
    <div className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-1 md:mx-0 md:grid md:grid-cols-[repeat(auto-fit,minmax(300px,1fr))] md:gap-[18px] md:overflow-visible md:p-0">
      {types.map((t) => {
        const slug = slugOf(t.type_name);
        return (
          <Link
            key={t.type_id}
            href={`/kamar/${slug}`}
            className="card card-photo relative flex h-[300px] flex-[0_0_250px] flex-col justify-between overflow-hidden rounded-[26px] bg-nm-ink p-2.5 text-white no-underline md:h-[460px] md:rounded-[30px] md:p-3.5"
          >
            <PhotoFill {...roomPhoto(slug)} sizes="(min-width: 768px) 33vw, 250px" />
            <span className="relative flex items-start justify-between gap-2">
              <span className="rounded-full bg-nm-orange px-2.5 py-[5px] text-[12px] font-bold text-nm-ink md:px-3 md:py-1.5 md:text-[14px]">
                Mulai {rupiahShort(t.base_rate)}
                <span className="hidden md:inline">/malam</span>
              </span>
              {ILLUSTRATIVE && <IllustrativeTag className="hidden md:inline" />}
            </span>
            <span className="glass-panel relative flex flex-col gap-1 rounded-[18px] px-3.5 py-3 md:rounded-[22px] md:px-[18px] md:py-4">
              <strong className="font-display text-[17px] leading-tight md:text-[24px]">{t.type_name}</strong>
              <span className="text-[12px] text-white/[0.88] md:text-[15px]">
                {t.bed_config}, {t.max_guests} tamu, {t.size_m2} m².<span className="hidden md:inline"> {t.room_count} kamar</span>
              </span>
            </span>
          </Link>
        );
      })}
    </div>
  );
}

// ---------------------------------------------------------------- Fasilitas

const AMENITIES = [
  { Icon: ShowerIcon, label: 'Shower air panas' },
  { Icon: SnowIcon, label: 'AC di semua kamar' },
  { Icon: WifiIcon, label: 'WiFi cepat' },
  { Icon: CarIcon, label: 'Parkir 4–5 mobil' },
];

function Facilities() {
  return (
    <section id="fasilitas" aria-labelledby="fasilitas-title" className="flex scroll-mt-6 flex-col gap-3 md:gap-7">
      <h2 id="fasilitas-title" className={h2}>
        Yang kamu dapat
      </h2>
      <div className="grid gap-[18px] md:grid-cols-3">
        <div className="relative flex min-h-[260px] flex-col justify-end overflow-hidden rounded-[26px] bg-nm-ink p-3 text-white md:col-span-2 md:min-h-[380px] md:rounded-[30px] md:p-4">
          <PhotoFill src={PHOTOS.breakfast} alt="Ruang makan Namu dengan meja marmer dan kursi abu-abu" />
          <div className="glass-panel relative flex max-w-[420px] flex-col gap-1.5 rounded-[18px] px-4 py-3.5 md:rounded-[22px] md:px-[22px] md:py-5">
            <strong className="font-display text-[18px] leading-none md:text-[26px]">Sarapan termasuk</strong>
            <span className="text-[13px] text-white/[0.88] md:text-[17px]">
              Kopi, teh, dan roti dengan selai setiap pagi. Microwave di dapur bersama boleh dipakai kapan saja.
            </span>
          </div>
        </div>
        <div className="relative hidden min-h-[380px] flex-col justify-end overflow-hidden rounded-[30px] bg-nm-ink p-4 text-white md:flex">
          <PhotoFill src={PHOTOS.garden} sizes="33vw" alt="Vertical garden dan tanaman menjuntai di lorong Namu" className="object-[78%_50%]" />
          <div className="glass-panel relative flex flex-col gap-1.5 rounded-[22px] px-5 py-[18px]">
            <strong className="font-display text-[22px] leading-none">Vertical garden</strong>
            <span className="text-[15px] text-white/[0.88]">Dinding hijau yang bikin adem, padahal di tengah kota.</span>
          </div>
        </div>
      </div>
      <ul className="grid grid-cols-2 gap-2 md:grid-cols-[repeat(auto-fit,minmax(220px,1fr))] md:gap-3">
        {AMENITIES.map(({ Icon, label }) => (
          <li key={label} className="flex items-center gap-3 rounded-2xl bg-white p-3.5 text-[14px] font-semibold md:min-h-16 md:rounded-[18px] md:px-[18px] md:py-0 md:text-[17px]">
            <Icon size={22} className="hidden shrink-0 text-nm-bata md:block" />
            {label}
          </li>
        ))}
      </ul>
    </section>
  );
}

// ---------------------------------------------------------------- Lokasi

const DISTANCES = [
  ['1,5 km', 'Ke pusat kota'],
  ['Jalan kaki', 'Ke Pasar Oro-oro Dowo'],
  ['Dekat', 'Kawasan Ijen, kafe, dan mal'],
  ['10,3 km', 'Ke Bandara Abdul Rachman Saleh'],
];

function Location() {
  return (
    <section
      id="lokasi"
      aria-labelledby="lokasi-title"
      className="relative flex scroll-mt-6 items-end overflow-hidden rounded-[26px] bg-nm-ink text-white md:min-h-[520px] md:rounded-[34px] md:p-6"
    >
      <PhotoFill src={PHOTOS.location} alt="Masjid berornamen biru dan putih di Malang" sizes="100vw" className="hidden md:block" />
      <div className="relative flex w-full flex-wrap items-stretch gap-[18px]">
        <div className="flex flex-[1_1_420px] flex-col gap-2.5 p-5 md:glass-panel-dark md:gap-4 md:rounded-[28px] md:p-7">
          <h2 id="lokasi-title" className="font-display text-[22px] md:text-[44px]">
            <span className="md:hidden">Lokasi</span>
            <span className="hidden md:inline">Dekat ke mana-mana</span>
          </h2>
          <address className="text-[15px] not-italic text-white/90 md:text-[17px]">
            Jl. Lasem No. 03, Oro-oro Dowo, Klojen, Kota Malang 65141
          </address>
          <ul className="grid grid-cols-2 gap-2 md:gap-2.5">
            {DISTANCES.map(([big, small], i) => (
              <li key={big} className={`flex-col rounded-[14px] bg-white/10 px-3 py-2.5 md:flex md:rounded-2xl md:px-3.5 md:py-3 ${i === 1 || i === 2 ? 'hidden' : 'flex'}`}>
                <strong className="text-[16px] md:text-[20px]">{big}</strong>
                <span className="text-[13px] text-white/80 md:text-[14px]">{small}</span>
              </li>
            ))}
          </ul>
          <a
            href={MAPS_URL}
            className="btn inline-flex min-h-12 items-center justify-center rounded-[14px] border border-white/40 px-[22px] font-bold text-white no-underline md:self-start md:rounded-full"
          >
            Buka di Google Maps
          </a>
        </div>
        <iframe
          title="Peta lokasi Namu Guesthouse"
          src="https://www.google.com/maps?q=Namu+Guesthouse,+Jl.+Lasem+No.+03,+Malang&output=embed"
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          className="hidden min-h-[260px] flex-[1_1_320px] rounded-[28px] border-0 md:block"
        />
      </div>
    </section>
  );
}

// ---------------------------------------------------------------- Ulasan

async function Reviews() {
  const reviews = await getPublicReviews(4);
  if (reviews.length === 0) return null;
  return (
    <section aria-labelledby="ulasan-title" className="flex flex-col gap-3 md:gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h2 id="ulasan-title" className={h2}>
          Kata tamu
        </h2>
        <div className="flex items-center gap-3.5 rounded-[20px] bg-nm-ink px-5 py-3 text-white">
          <strong className="font-display text-[34px] text-nm-orange">{GOOGLE_RATING.score}</strong>
          <span className="flex flex-col text-[14px] leading-[1.3]">
            <span className="font-bold">Rating Google</span>
            <span className="text-white/75">Dari {GOOGLE_RATING.count} ulasan</span>
          </span>
        </div>
      </div>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(260px,1fr))] gap-4">
        {reviews.map((r, i) => {
          const initials = r.display_name
            .split(' ')
            .map((w) => w[0])
            .join('')
            .toUpperCase();
          return (
            <figure key={i} className="flex flex-col overflow-hidden rounded-[26px] bg-white">
              <div className="flex flex-1 flex-col gap-3.5 px-6 pt-6 pb-5">
                <div className="flex items-center justify-between gap-2.5">
                  <span role="img" aria-label={`Rating ${r.rating} dari 5`} className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <StarIcon key={n} size={22} className={n <= r.rating ? 'text-nm-orange' : 'text-nm-line'} />
                    ))}
                    <strong className="ml-1.5 text-[15px]">{r.rating},0</strong>
                  </span>
                  <span aria-hidden="true" className="h-[22px] font-display text-[44px] leading-[0.6] text-[#F6C9A3]">
                    “
                  </span>
                </div>
                <blockquote className="leading-relaxed text-[#4A433D]">{r.comment}</blockquote>
              </div>
              <figcaption className="flex items-center gap-3 border-t border-[#ECE6DE] bg-[#FAF7F3] px-6 py-4">
                <span aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center rounded-full bg-nm-ink text-[14px] font-extrabold text-nm-orange">
                  {initials}
                </span>
                <span className="flex flex-col leading-[1.3]">
                  <strong className="text-[15px]">{r.display_name}</strong>
                  <span className="text-[13px] text-nm-muted">
                    {[r.city, r.type_name, monthOf(r.stayed_on)].filter(Boolean).join(', ')}
                  </span>
                </span>
              </figcaption>
            </figure>
          );
        })}
      </div>
    </section>
  );
}

// ---------------------------------------------------------------- Aturan menginap

const RULES = [
  { label: 'Check-in dan check-out', big: '14.00 / 12.00', text: 'Check-in 14.00 sampai 23.59, keluar paling lambat jam 12 siang.' },
  { label: 'Deposit', big: 'Rp 50.000', text: 'Tunai atau debit saat check-in, dikembalikan saat check-out.' },
  { label: 'Pembayaran', big: 'QRIS / transfer', text: 'Dibayar saat memesan. Kamar ditahan 2 jam sampai pembayaran masuk.' },
];

/** Gaya papan informasi: bernomor, angka besar, dipisah garis tipis. */
function HouseRules() {
  return (
    <section aria-labelledby="info-title" className="flex flex-col gap-2 md:gap-7">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 id="info-title" className={h2}>
          Sebelum kamu datang
        </h2>
        <p className="hidden text-nm-muted md:block">Aturan singkat menginap di Namu.</p>
      </div>
      <ol className="grid border-y border-nm-ink/15 md:grid-cols-3">
        {RULES.map(({ label, big, text }, i) => (
          <li
            key={label}
            className="flex flex-col gap-2 border-b border-nm-ink/15 py-5 last:border-b-0 md:gap-3 md:border-b-0 md:border-l md:px-8 md:py-9 md:first:border-l-0 md:first:pl-0 md:last:pr-0"
          >
            <span className="flex items-baseline gap-3 text-[14px] font-bold text-nm-muted">
              <span aria-hidden="true" className="tabular-nums text-nm-bata">
                {String(i + 1).padStart(2, '0')}
              </span>
              {label}
            </span>
            <strong className="font-display text-[26px] leading-none tracking-[-0.02em] md:text-[38px]">{big}</strong>
            <span className="max-w-[34ch] text-[15px] text-nm-muted">{text}</span>
          </li>
        ))}
      </ol>
      <p className="text-[15px] text-nm-muted">
        Resepsionis 24 jam · Penyimpanan barang · Parkir gratis · Tanpa hewan peliharaan · Kamar bebas asap rokok
      </p>
    </section>
  );
}
