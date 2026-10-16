import Link from 'next/link';
import { cache, Suspense } from 'react';
import { IllustrativeTag, PhotoFill } from '@/components/photo';
import { SearchForm } from '@/components/search-form';
import { SiteHeader } from '@/components/site-header';
import { addDays, dateShort, dayMonth, isoDate, rupiah, stayRange, weekday } from '@/lib/format';
import { now } from '@/lib/now';
import { ILLUSTRATIVE, PHOTOS, roomPhoto } from '@/lib/photos';
import {
  getAlternatives,
  getAvailability,
  getNightBreakdown,
  getTypeCalendar,
  slugOf,
  type Availability,
  type CalendarNight,
  type NightRate,
} from '@/lib/rooms';
import { parseStay, stayQuery, type Stay } from '@/lib/stay';

export const metadata = { title: 'Cek ketersediaan kamar · Namu Guesthouse' };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const STRIP_DAYS = 14;
const FILTERS = [
  { key: '', label: 'Semua tipe' },
  { key: 'namu-21-king', label: 'Namu 21 King' },
  { key: 'namu-21-twin', label: 'Namu 21 Twin' },
  { key: 'namu-28', label: 'Namu 28' },
];

/** "Sen 19 Okt" */
const dayShort = (d: string) => dateShort(d).replace(',', '');

/** "16–29 Oktober", atau "28 Oktober–10 November" kalau beda bulan */
function dayRangeLong(from: string, to: string) {
  const [a, b] = [dayMonth(from).split(' ').slice(1), dayMonth(to).split(' ').slice(1)];
  return a[1] === b[1] ? `${a[0]}–${b[0]} ${b[1]}` : `${a.join(' ')}–${b.join(' ')}`;
}

export default function SearchPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <>
      <div className="relative overflow-hidden bg-nm-ink text-white">
        <PhotoFill src={PHOTOS.roomBackdrop} priority sizes="100vw" className="object-[50%_60%]" />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[linear-gradient(90deg,rgba(30,27,24,0.94)_0%,rgba(30,27,24,0.7)_55%,rgba(30,27,24,0.3)_100%)]"
        />
        <SiteHeader current="/kamar" />
        <Suspense fallback={<section className="relative h-[260px]" />}>
          <SearchHero searchParams={searchParams} />
        </Suspense>
      </div>
      <main className="px-4 pt-6 md:px-6 md:pt-10">
        <div className="mx-auto flex max-w-[1200px] flex-col gap-[22px]">
          <Suspense fallback={<p className="text-nm-muted">Mengecek kamar…</p>}>
            <Results searchParams={searchParams} />
          </Suspense>
        </div>
      </main>
    </>
  );
}

/** Data bersama hero dan daftar, sekali per request (cache). */
const load = cache(async (searchParams: SearchParams) => {
  const t = await now();
  const today = isoDate(t);
  const params = await searchParams;
  const stay = parseStay(params, today);
  const filter = typeof params.tipe === 'string' ? params.tipe : '';
  const rows = await getAvailability(t, stay.checkIn, stay.checkOut, stay.guests);
  return { t, today, stay, filter, rows };
});

// ---------------------------------------------------------------- Hero

async function SearchHero({ searchParams }: { searchParams: SearchParams }) {
  const { today, stay, filter, rows } = await load(searchParams);
  const open = rows.filter((r) => r.rooms_free > 0).length;
  const nights = rows[0] ? await getNightBreakdown(rows[0].type_id, stay.checkIn, stay.checkOut) : [];
  return (
    <section className="relative px-4 pt-6 pb-8 md:px-6 md:pt-9 md:pb-12">
      <div className="mx-auto flex max-w-[1200px] flex-col gap-[22px]">
        <h1 className="font-display text-[40px] leading-[0.88] tracking-[-0.02em] md:text-[60px]">
          {open > 0 ? `${open} tipe tersedia` : 'Penuh di tanggal ini'}
        </h1>
        <SearchForm
          today={today}
          checkIn={stay.checkIn}
          checkOut={stay.checkOut}
          guests={stay.guests}
          submitLabel="Cek ulang"
          hidden={filter ? { tipe: filter } : {}}
          className="max-w-[860px]"
        />
        {stay.error && (
          <p role="alert" className="glass-chip self-start rounded-2xl px-4 py-2 text-[15px] font-semibold">
            {stay.error}
          </p>
        )}
        <p className="text-white/85">{nightsSummary(nights)}</p>
      </div>
    </section>
  );
}

/** "2 malam: Sabtu (tarif weekend) dan Minggu. Harga sudah termasuk sarapan." */
function nightsSummary(nights: NightRate[]) {
  const tag = (n: NightRate) => (n.label === 'Akhir pekan' ? ' (tarif weekend)' : n.label === 'Biasa' ? '' : ` (${n.label})`);
  let detail: string;
  if (nights.length <= 3) {
    const names = nights.map((n) => weekday(n.night) + tag(n));
    detail = names.length > 1 ? `${names.slice(0, -1).join(', ')} dan ${names.at(-1)}` : names[0] ?? '';
  } else {
    const weekend = nights.filter((n) => n.label !== 'Biasa').length;
    detail = weekend ? `${weekend} di antaranya tarif weekend atau harga khusus` : 'semua tarif biasa';
  }
  return `${nights.length} malam: ${detail}. Harga sudah termasuk sarapan.`;
}

// ---------------------------------------------------------------- Daftar

async function Results({ searchParams }: { searchParams: SearchParams }) {
  const { t, today, stay, filter, rows } = await load(searchParams);
  // Strip 14 malam mulai sehari sebelum check-in (tidak sebelum hari ini), seperti artboard.
  const stripFrom = addDays(stay.checkIn, -1) < today ? today : addDays(stay.checkIn, -1);
  const shown = rows.filter((r) => !filter || slugOf(r.type_name) === filter);

  const cards = await Promise.all(
    shown.map(async (r) => {
      const [calendar, breakdown, alternatives] = await Promise.all([
        getTypeCalendar(r.type_id, stripFrom, STRIP_DAYS),
        r.rooms_free > 0 ? getNightBreakdown(r.type_id, stay.checkIn, stay.checkOut) : Promise.resolve([]),
        r.rooms_free > 0 ? Promise.resolve([]) : getAlternatives(r.type_id, stay.checkIn, stay.checkOut, stay.guests, t),
      ]);
      // nm_alternatives: baris dengan type_id sama = tipe ini di tanggal digeser.
      const shifted = alternatives.find((a) => a.type_id === r.type_id) ?? null;
      return { row: r, calendar, breakdown, shifted };
    }),
  );

  const stripLabel = dayRangeLong(stripFrom, addDays(stripFrom, STRIP_DAYS - 1));

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3.5">
        <nav aria-label="Filter tipe kamar" className="flex flex-wrap gap-2">
          {FILTERS.map((f) => {
            const active = f.key === filter;
            return (
              <Link
                key={f.label}
                href={`/kamar?${stayQuery(stay, f.key ? { tipe: f.key } : {})}`}
                aria-current={active ? 'true' : undefined}
                scroll={false}
                className={`inline-flex min-h-11 items-center rounded-full border-[1.5px] px-[18px] text-[15px] font-semibold no-underline ${
                  active ? 'border-nm-ink bg-nm-ink text-white' : 'border-nm-line bg-white text-nm-ink'
                }`}
              >
                {f.label}
              </Link>
            );
          })}
        </nav>
        <div className="flex flex-wrap items-center gap-3.5 text-[14px] text-nm-muted">
          <span className="inline-flex items-center gap-1.5">
            <span aria-hidden="true" className="size-4 rounded-[5px] border-2 border-nm-orange bg-[#FDF3EA]" />
            Malam pilihanmu
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span aria-hidden="true" className="size-[7px] rounded-full bg-nm-ok" />1 titik = 1 kamar kosong
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span aria-hidden="true" className="size-4 rounded-[5px] bg-nm-ink" />
            Penuh
          </span>
        </div>
      </div>

      {cards.length === 0 && (
        <p className="rounded-[28px] bg-white p-6">
          Tidak ada tipe kamar untuk {stay.guests} tamu. Namu 28 menampung sampai 4 tamu; untuk rombongan lebih besar,{' '}
          tanya resepsionis.
        </p>
      )}

      {cards.map((c) => (
        <TypeCard key={c.row.type_id} stay={stay} stripLabel={stripLabel} {...c} />
      ))}
    </>
  );
}

function TypeCard({
  row,
  calendar,
  breakdown,
  shifted,
  stay,
  stripLabel,
}: {
  row: Availability;
  calendar: CalendarNight[];
  breakdown: NightRate[];
  shifted: { check_in: string; check_out: string } | null;
  stay: Stay;
  stripLabel: string;
}) {
  const slug = slugOf(row.type_name);
  const open = row.rooms_free > 0;
  const photo = roomPhoto(slug);
  const range = stayRange(stay.checkIn, stay.checkOut);

  let note: string;
  let reason = '';
  if (open) {
    note = row.rooms_free === 1 ? `Sisa 1 kamar untuk ${range}` : `${row.rooms_free} kamar kosong untuk ${range}`;
  } else {
    // Kapan kosong lagi: malam pertama sejak check-in yang masih ada kamar (dari nm_type_calendar).
    const next = calendar.find((n) => n.night >= stay.checkIn && n.rooms_free > 0);
    note = next ? `Kosong lagi mulai ${dayShort(next.night)}` : 'Belum kosong dalam 2 minggu';
    reason = next
      ? `Sudah dipesan sampai ${weekday(addDays(next.night, -1))} malam. Kosong lagi mulai ${dayShort(next.night)}.`
      : 'Sudah dipesan untuk tanggal ini dan dua minggu sesudahnya.';
  }

  return (
    <article className="flex flex-wrap overflow-hidden rounded-[28px] bg-white">
      <div className="relative min-h-[200px] flex-[1_1_280px] bg-nm-ink md:min-h-[240px]">
        <PhotoFill {...photo} sizes="(min-width: 768px) 30vw, 100vw" className={open ? '' : 'grayscale-[0.6]'} />
        {ILLUSTRATIVE && <IllustrativeTag className="absolute top-3 left-3 px-[11px] py-[5px] text-[12px]" />}
      </div>

      <div className="flex min-w-0 flex-[999_1_420px] flex-wrap items-stretch gap-x-7 gap-y-5 px-4 py-5 md:px-[26px] md:py-6">
        <div className="flex min-w-0 flex-[1_1_320px] flex-col gap-2.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="font-display text-[24px] leading-none md:text-[30px]">{row.type_name}</h2>
            <span
              className={`rounded-full px-2.5 py-1 text-[13px] font-bold ${
                open ? 'bg-[#DDF5E8] text-nm-ok' : 'bg-[#EEEAE4] text-nm-muted'
              }`}
            >
              {open ? `${row.rooms_free} dari ${row.rooms_total} kamar tersedia` : 'Penuh'}
            </span>
          </div>
          <span className="text-[15px] text-nm-muted">
            {row.bed_config}, {row.max_guests} tamu, {row.size_m2} m².
          </span>
          <div className="mt-1.5 flex flex-col gap-2">
            <div className="flex flex-wrap justify-between gap-x-3 gap-y-1 text-[13px]">
              <span className="font-bold text-nm-muted">{stripLabel}</span>
              <span className={`font-semibold ${open ? 'text-nm-ok' : 'text-[#8A3E0F]'}`}>{note}</span>
            </div>
            <NightStrip calendar={calendar} stay={stay} />
          </div>
        </div>

        <div className="flex flex-[0_1_230px] flex-col justify-between gap-3">
          {open ? (
            <>
              <div className="flex flex-col gap-0.5">
                <span className="text-[14px] text-nm-muted">Total {stay.nights} malam</span>
                <strong className="font-display text-[28px] leading-[1.1] normal-case">{rupiah(row.stay_total)}</strong>
                <span className="text-[14px] text-nm-muted">
                  {breakdown.map((n) => `${dateShort(n.night).split(',')[0]} ${rupiah(n.rate)}`).join(', ')}
                </span>
              </div>
              <Link
                href={`/kamar/${slug}?${stayQuery(stay)}`}
                className="btn flex min-h-[52px] items-center justify-center rounded-2xl bg-nm-ink font-bold text-white no-underline"
              >
                Pilih tipe ini
              </Link>
            </>
          ) : (
            <>
              <div className="flex flex-col gap-1">
                <strong className="text-[17px]">Penuh di tanggal ini</strong>
                <span className="text-[14px] text-nm-muted">{reason}</span>
              </div>
              {shifted && (
                <Link
                  href={`/kamar?${stayQuery({ checkIn: shifted.check_in, checkOut: shifted.check_out, guests: stay.guests })}`}
                  className="btn flex min-h-12 items-center justify-center rounded-2xl border-[1.5px] border-nm-line bg-white px-3 text-center font-semibold text-nm-ink no-underline"
                >
                  Pakai {stayRange(shifted.check_in, shifted.check_out)}
                </Link>
              )}
            </>
          )}
        </div>
      </div>
    </article>
  );
}

/** 14 malam: titik = kamar kosong, gelap = penuh, garis oranye = malam pilihan. */
function NightStrip({ calendar, stay }: { calendar: CalendarNight[]; stay: Stay }) {
  return (
    <div className="-mx-4 overflow-x-auto px-4 pb-1 md:mx-0 md:px-0">
      <ol className="grid min-w-[560px] grid-cols-[repeat(14,minmax(0,1fr))] gap-[5px] md:min-w-0">
        {calendar.map((n) => {
          const picked = n.night >= stay.checkIn && n.night < stay.checkOut;
          const full = n.rooms_free === 0;
          const [dow, rest] = dateShort(n.night).split(', ');
          const day = rest.split(' ')[0];
          const label = `${weekday(n.night)} ${day}: ${full ? 'penuh' : `${n.rooms_free} dari ${n.rooms_total} kamar kosong`}${picked ? ', malam pilihanmu' : ''}`;
          return (
            <li
              key={n.night}
              aria-label={label}
              className={`flex h-[60px] flex-col items-center justify-center gap-1 rounded-[10px] leading-none ${
                full ? 'bg-nm-ink text-white' : picked ? 'bg-[#FDF3EA]' : 'bg-nm-beton'
              } ${picked ? 'border-2 border-nm-orange' : ''}`}
            >
              <span className="text-[10px] font-semibold opacity-70">{dow}</span>
              <strong className="text-[15px]">{day}</strong>
              <span aria-hidden="true" className="flex h-1.5 gap-[3px]">
                {Array.from({ length: n.rooms_total }, (_, k) => (
                  <span
                    key={k}
                    className={`size-1.5 rounded-full ${k < n.rooms_free ? 'bg-nm-ok' : full ? 'bg-white/25' : 'bg-[#D5CDC2]'}`}
                  />
                ))}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
