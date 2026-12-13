import Link from 'next/link';
import { notFound } from 'next/navigation';
import { cache, Suspense } from 'react';
import {
  BackIcon,
  CheckIcon,
  CoffeeIcon,
  DeskIcon,
  ForwardIcon,
  LeafIcon,
  ShowerIcon,
  SnowIcon,
  SofaIcon,
  TvIcon,
  WifiIcon,
} from '@/components/icons';
import { PhotoFill } from '@/components/photo';
import { SearchForm } from '@/components/search-form';
import { SiteHeader } from '@/components/site-header';
import { dateShort, isoDate, rupiah, rupiahShort, stayRange } from '@/lib/format';
import { now } from '@/lib/now';
import { ILLUSTRATIVE, PHOTOS, roomPhoto } from '@/lib/photos';
import {
  getAlternatives,
  getAmenities,
  getAvailability,
  getNightBreakdown,
  getRoomTypeBySlug,
  getTypeCalendar,
  getUpcomingOverrides,
  slugOf,
  type CalendarNight,
  type NightRate,
  type RoomType,
} from '@/lib/rooms';
import { parseStay, stayQuery, type Stay } from '@/lib/stay';

type Params = Promise<{ slug: string }>;
type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const AMENITY_ICON: Record<string, typeof ShowerIcon> = {
  coffee: CoffeeIcon,
  shower: ShowerIcon,
  snow: SnowIcon,
  wifi: WifiIcon,
  tv: TvIcon,
  desk: DeskIcon,
  sofa: SofaIcon,
  leaf: LeafIcon,
};

const h2 = 'font-display text-[18px] md:text-[26px]';

export async function generateMetadata({ params }: { params: Params }) {
  const type = await getRoomTypeBySlug((await params).slug);
  return { title: `${type?.type_name ?? 'Kamar'} · Namu Guesthouse` };
}

export default function RoomPage({ params, searchParams }: { params: Params; searchParams: SearchParams }) {
  return (
    <>
      <div className="hidden md:block">
        <SiteHeader variant="solid" current="/kamar" />
      </div>
      <Suspense fallback={<div className="h-[420px] bg-nm-ink md:h-[600px]" />}>
        <Room params={params} searchParams={searchParams} />
      </Suspense>
    </>
  );
}

const load = cache(async (params: Params, searchParams: SearchParams) => {
  const { slug } = await params;
  const type = await getRoomTypeBySlug(slug);
  if (!type) notFound();
  const t = await now();
  const today = isoDate(t);
  const sp = await searchParams;
  const stay = parseStay(sp, today, type.max_guests);
  const month = typeof sp.bulan === 'string' && /^\d{4}-\d{2}$/.test(sp.bulan) ? sp.bulan : stay.checkIn.slice(0, 7);
  return { slug, type, t, today, stay, month };
});

async function Room({ params, searchParams }: { params: Params; searchParams: SearchParams }) {
  const { slug, type, t, today, stay, month } = await load(params, searchParams);
  const monthStart = `${month}-01`;
  const monthDays = new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0)).getUTCDate();

  const [availability, breakdown, amenities, overrides, calendar] = await Promise.all([
    getAvailability(t, stay.checkIn, stay.checkOut, stay.guests),
    getNightBreakdown(type.type_id, stay.checkIn, stay.checkOut),
    getAmenities(type.type_id),
    getUpcomingOverrides(type.type_id, today),
    getTypeCalendar(type.type_id, monthStart, monthDays),
  ]);
  const row = availability.find((r) => r.type_id === type.type_id);
  const free = row?.rooms_free ?? 0;
  const total = row?.stay_total ?? '0';
  const alternatives = free > 0 ? [] : await getAlternatives(type.type_id, stay.checkIn, stay.checkOut, stay.guests, t);
  const photo = roomPhoto(slug);
  const bookHref = `/pesan?${stayQuery(stay, { type: slug })}`;

  return (
    <>
      {/* HP: foto penuh dengan tombol kembali */}
      <div className="relative h-[420px] bg-nm-ink md:hidden">
        <PhotoFill {...photo} priority sizes="100vw" />
        <div className="absolute inset-x-3.5 top-3.5 flex justify-between">
          <Link
            href={`/kamar?${stayQuery(stay)}`}
            aria-label="Kembali ke daftar kamar"
            className="glass-chip flex size-11 items-center justify-center rounded-full text-white"
          >
            <BackIcon size={20} />
          </Link>
          {ILLUSTRATIVE && <span className="glass-chip flex items-center rounded-full px-3 text-[13px] font-semibold text-white">Foto ilustrasi</span>}
        </div>
      </div>

      <main className="relative -mt-8 rounded-t-[30px] bg-nm-beton px-4 pt-6 pb-48 md:mt-0 md:rounded-none md:px-6 md:pt-6 md:pb-0">
        <div className="mx-auto flex max-w-[1200px] flex-col gap-6 md:gap-7">
          <nav aria-label="Lokasi halaman" className="hidden text-[15px] text-nm-muted md:block">
            <Link href={`/kamar?${stayQuery(stay)}`} className="font-semibold text-nm-bata">
              Kamar tersedia
            </Link>{' '}
            / {type.type_name}
          </nav>

          <Gallery type={type} photo={photo} />

          <div className="flex flex-wrap items-start gap-8">
            <div className="flex min-w-0 flex-[999_1_600px] flex-col gap-6 md:gap-9">
              <Intro type={type} free={free} stay={stay} />
              {stay.error && (
                <p role="alert" className="rounded-2xl bg-[#FFF1BF] px-4 py-3 text-[15px] font-semibold text-[#6B5200]">
                  {stay.error}
                </p>
              )}

              <section aria-labelledby="fas" className="flex flex-col gap-2.5 md:gap-3.5">
                <h2 id="fas" className={h2}>
                  Di dalam kamar
                </h2>
                <ul className="flex flex-wrap gap-1.5 md:grid md:grid-cols-[repeat(auto-fit,minmax(200px,1fr))] md:gap-2.5">
                  {amenities.map((a) => {
                    const Icon = AMENITY_ICON[a.icon];
                    return (
                      <li
                        key={a.amenity_name}
                        className="flex items-center gap-2.5 rounded-full bg-white px-3 py-2 text-[14px] font-semibold md:min-h-[52px] md:rounded-[14px] md:px-3.5 md:py-0 md:text-[17px]"
                      >
                        {Icon && <Icon size={20} className="hidden shrink-0 text-nm-bata md:block" />}
                        {a.amenity_name === 'Sarapan' ? `Sarapan ${type.max_guests} orang` : a.amenity_name}
                      </li>
                    );
                  })}
                </ul>
              </section>

              <MonthCalendar slug={slug} stay={stay} month={month} today={today} calendar={calendar} />

              <section aria-labelledby="tarif" className="flex flex-col gap-2 md:gap-3.5">
                <h2 id="tarif" className={h2}>
                  Tarif per malam
                </h2>
                <table className="w-full overflow-hidden rounded-[18px] bg-white text-[15px] md:rounded-[20px] md:text-[16px]">
                  <tbody>
                    <RateRow label="Minggu sampai Kamis" value={type.base_rate} />
                    <RateRow label="Jumat dan Sabtu" value={type.weekend_rate} />
                    {overrides.map((o) => (
                      <RateRow
                        key={o.label + o.date_from}
                        label={o.label}
                        note={`${dateShort(o.date_from).split(', ')[1]} sampai ${dateShort(o.date_to).split(', ')[1]}`}
                        value={o.nightly_rate}
                      />
                    ))}
                  </tbody>
                </table>
              </section>
            </div>

            <Summary
              slug={slug}
              type={type}
              today={today}
              stay={stay}
              free={free}
              total={total}
              breakdown={breakdown}
              alternatives={alternatives}
              bookHref={bookHref}
            />
          </div>
        </div>
      </main>

      {/* HP: bar ringkasan di bawah (menggantikan tab bar, seperti M-Room) */}
      <div
        role="region"
        aria-label="Ringkasan dan pesan"
        className="glass-panel-dark fixed inset-x-2.5 bottom-3.5 z-40 flex flex-col gap-3 rounded-[28px] p-4 text-white [--glass-tint:0.78] md:hidden"
      >
        <div className="flex items-end justify-between gap-2.5">
          <span className="flex flex-col leading-[1.3]">
            <span className="text-[13px] text-white/80">
              {stayRange(stay.checkIn, stay.checkOut)}, {stay.guests} tamu
            </span>
            <strong className="font-display text-[22px] whitespace-nowrap text-nm-orange">
              {free > 0 ? rupiah(total) : 'Penuh'}
            </strong>
          </span>
          <span className="text-right text-[12px] text-white/80">
            {stay.nights} malam
            <br />
            Termasuk sarapan
          </span>
        </div>
        {free > 0 ? (
          <Link
            href={bookHref}
            className="btn btn-primary flex min-h-[54px] items-center justify-center rounded-[18px] bg-nm-orange font-display text-[14px] text-nm-ink no-underline"
          >
            Pesan kamar ini
          </Link>
        ) : (
          <a href="#ringkasan" className="flex min-h-12 items-center justify-center rounded-[18px] border border-white/40 font-bold text-white no-underline">
            Lihat pilihan lain
          </a>
        )}
      </div>
    </>
  );
}

function Gallery({ type, photo }: { type: RoomType; photo: { src: string; alt: string } }) {
  // Foto -2 … -6 belum ada (design/PHOTOS.md): sementara foto kamar + dua foto fasilitas, tanpa tombol "Lihat 6 foto".
  return (
    <div className="hidden grid-cols-3 grid-rows-[250px_250px] gap-3 md:grid">
      <div className="relative col-span-2 row-span-2 overflow-hidden rounded-[30px] bg-nm-ink">
        <PhotoFill {...photo} alt={`${type.type_name}: ${photo.alt}`} priority sizes="66vw" />
        {ILLUSTRATIVE && <span className="glass-chip absolute bottom-4 left-4 rounded-full px-4 py-2.5 text-[14px] font-semibold text-white">Foto ilustrasi</span>}
      </div>
      <div className="relative overflow-hidden rounded-[26px] bg-nm-ink">
        <PhotoFill src={PHOTOS.garden} alt="Vertical garden dan tanaman menjuntai di lorong Namu" sizes="33vw" className="object-[78%_50%]" />
      </div>
      <div className="relative overflow-hidden rounded-[26px] bg-nm-ink">
        <PhotoFill src={PHOTOS.breakfast} alt="Ruang makan Namu dengan meja marmer" sizes="33vw" />
      </div>
    </div>
  );
}

function Intro({ type, free, stay }: { type: RoomType; free: number; stay: Stay }) {
  const facts = [
    [type.bed_config, 'Kasur'],
    [`${type.max_guests} tamu`, 'Maksimal'],
    [`${type.size_m2} m²`, 'Luas kamar'],
    ['Sarapan', `Untuk ${type.max_guests} orang`],
  ];
  return (
    <div className="flex flex-col gap-2 md:gap-3">
      <div className="flex flex-wrap gap-2">
        <span className="hidden rounded-full bg-[#FBE7D6] px-3 py-[5px] text-[14px] font-bold text-[#8A3E0F] md:inline">
          {type.room_count} kamar tipe ini
        </span>
        <span
          className={`self-start rounded-full px-2.5 py-1 text-[13px] font-bold md:px-3 md:py-[5px] md:text-[14px] ${
            free > 0 ? 'bg-[#DDF5E8] text-nm-ok' : 'bg-[#EEEAE4] text-nm-muted'
          }`}
        >
          {free > 0 ? `Sisa ${free} untuk tanggalmu` : `Penuh untuk ${stayRange(stay.checkIn, stay.checkOut)}`}
        </span>
      </div>
      <h1 className="font-display text-[40px] leading-[0.9] tracking-[-0.02em] md:text-[72px] md:leading-[0.88]">{type.type_name}</h1>
      <p className="max-w-[640px] text-[15px] text-[#4A433D] md:text-[18px]">{type.description}</p>
      <div className="mt-1.5 grid grid-cols-3 gap-2 md:grid-cols-[repeat(auto-fit,minmax(150px,1fr))] md:gap-2.5">
        {facts.map(([big, small], i) => (
          <div key={small} className={`flex-col rounded-2xl bg-white p-3 md:flex md:rounded-[18px] md:px-4 md:py-3.5 ${i === 3 ? 'hidden' : 'flex'}`}>
            <strong className="text-[15px] md:text-[20px]">{big}</strong>
            <span className="text-[12px] text-nm-muted md:text-[14px]">{small}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function RateRow({ label, note, value }: { label: string; note?: string; value: string }) {
  return (
    <tr className="border-b border-[#ECE6DE] last:border-0">
      <th scope="row" className="px-3.5 py-3 text-left font-semibold md:px-[18px] md:py-3.5">
        {label} {note && <span className="font-normal text-nm-muted">({note})</span>}
      </th>
      <td className="px-3.5 py-3 text-right font-bold whitespace-nowrap md:px-[18px] md:py-3.5">{rupiah(value)}</td>
    </tr>
  );
}

// ---------------------------------------------------------------- Kalender bulan

const MONTHS = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

function shiftMonth(month: string, n: number) {
  const d = new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5, 7)) - 1 + n, 1));
  return d.toISOString().slice(0, 7);
}

function MonthCalendar({
  slug,
  stay,
  month,
  today,
  calendar,
}: {
  slug: string;
  stay: Stay;
  month: string;
  today: string;
  calendar: CalendarNight[];
}) {
  const title = `${MONTHS[Number(month.slice(5, 7)) - 1]} ${month.slice(0, 4)}`;
  const lead = (new Date(`${month}-01T00:00:00Z`).getUTCDay() + 6) % 7; // Senin = 0
  const prev = shiftMonth(month, -1);
  const canPrev = prev >= today.slice(0, 7);
  const nav = 'flex size-11 items-center justify-center rounded-full border-[1.5px] border-nm-line bg-white text-nm-ink';
  const monthHref = (m: string) => `/kamar/${slug}?${stayQuery(stay, { bulan: m })}`;

  return (
    <section aria-labelledby="kal" className="flex flex-col gap-2.5 md:gap-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <h2 id="kal" className={h2}>
          {title}
        </h2>
        <div className="flex gap-2">
          {canPrev ? (
            <Link href={monthHref(prev)} scroll={false} aria-label="Bulan sebelumnya" className={nav}>
              <BackIcon size={18} />
            </Link>
          ) : (
            <span aria-hidden="true" className={`${nav} opacity-40`}>
              <BackIcon size={18} />
            </span>
          )}
          <Link href={monthHref(shiftMonth(month, 1))} scroll={false} aria-label="Bulan berikutnya" className={nav}>
            <ForwardIcon size={18} />
          </Link>
        </div>
      </div>
      <div className="flex flex-col gap-2 rounded-3xl bg-white p-3 md:p-[18px]">
        <div aria-hidden="true" className="grid grid-cols-7 gap-1.5 text-center text-[13px] font-bold text-nm-muted">
          {['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map((d) => (
            <span key={d}>{d}</span>
          ))}
        </div>
        <ol className="grid grid-cols-7 gap-1 md:gap-1.5">
          {Array.from({ length: lead }, (_, i) => (
            <li key={`x${i}`} aria-hidden="true" />
          ))}
          {calendar.map((n) => (
            <DayCell key={n.night} n={n} stay={stay} today={today} />
          ))}
        </ol>
        <div className="flex flex-wrap gap-4 pt-2 text-[13px] text-nm-muted">
          <Legend className="bg-nm-orange" label="Malam pilihanmu" />
          <Legend className="bg-[#FBE7D6]" label="Tinggal 1 kamar" />
          <Legend className="bg-nm-ink" label="Penuh" />
          <Legend className="border border-nm-line bg-nm-beton" label="Kosong, harga per malam" />
        </div>
      </div>
    </section>
  );
}

function Legend({ className, label }: { className: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span aria-hidden="true" className={`size-3.5 rounded ${className}`} />
      {label}
    </span>
  );
}

function DayCell({ n, stay, today }: { n: CalendarNight; stay: Stay; today: string }) {
  const day = Number(n.night.slice(8));
  const date = dateShort(n.night);
  let style = 'bg-nm-beton text-nm-ink';
  let sub = rupiahShort(n.nightly_rate).replace('Rp ', '');
  let label = `${date}, kosong, ${rupiah(n.nightly_rate)}`;

  if (n.night < today) {
    style = 'text-[#B3AAA0]';
    sub = '';
    label = `${date}, sudah lewat`;
  } else if (n.night >= stay.checkIn && n.night < stay.checkOut) {
    style = 'bg-nm-orange text-nm-ink';
    label = `${date}, malam pilihanmu, ${rupiah(n.nightly_rate)}`;
  } else if (n.night === stay.checkOut) {
    style = 'bg-nm-beton text-nm-ink shadow-[inset_0_0_0_2px_#1E1B18]';
    sub = 'Check-out';
    label = `${date}, check-out`;
  } else if (n.rooms_free === 0) {
    style = 'bg-nm-ink text-white/70';
    sub = 'Penuh';
    label = `${date}, penuh`;
  } else if (n.rooms_free === 1 && n.rooms_total > 1) {
    style = 'bg-[#FBE7D6] text-[#8A3E0F]';
    sub = 'Sisa 1';
    label = `${date}, tinggal 1 kamar, ${rupiah(n.nightly_rate)}`;
  }

  return (
    <li
      aria-label={label}
      className={`flex h-[54px] flex-col items-center justify-center rounded-xl text-[15px] leading-[1.1] font-bold ${style}`}
    >
      {day}
      <span className="text-[10.5px] font-semibold">{sub}</span>
    </li>
  );
}

// ---------------------------------------------------------------- Ringkasan

function Summary({
  slug,
  type,
  today,
  stay,
  free,
  total,
  breakdown,
  alternatives,
  bookHref,
}: {
  slug: string;
  type: RoomType;
  today: string;
  stay: Stay;
  free: number;
  total: string;
  breakdown: NightRate[];
  alternatives: Awaited<ReturnType<typeof getAlternatives>>;
  bookHref: string;
}) {
  const tag = (label: string) => (label === 'Biasa' ? null : label === 'Akhir pekan' ? 'Weekend' : label);
  return (
    <aside
      id="ringkasan"
      aria-label="Ringkasan pesanan"
      className="flex w-full scroll-mt-4 flex-[1_1_340px] flex-col gap-[18px] rounded-[30px] bg-nm-ink p-5 text-white md:sticky md:top-5 md:w-auto md:p-[26px]"
    >
      <SearchForm
        variant="dark"
        action={`/kamar/${slug}`}
        today={today}
        checkIn={stay.checkIn}
        checkOut={stay.checkOut}
        guests={stay.guests}
        maxGuests={type.max_guests}
        submitLabel="Hitung ulang"
      />

      {free > 0 ? (
        <>
          <dl className="flex flex-col gap-2.5 text-[15px]">
            {breakdown.map((n) => (
              <div key={n.night} className="flex items-center justify-between gap-2.5">
                <dt className="flex items-center gap-2 text-white/80">
                  {dateShort(n.night)}
                  {tag(n.label) && (
                    <span className="rounded-full bg-nm-orange/20 px-2 py-0.5 text-[12px] font-bold text-nm-orange">{tag(n.label)}</span>
                  )}
                </dt>
                <dd className="whitespace-nowrap">{rupiah(n.rate)}</dd>
              </div>
            ))}
            <div className="flex items-center justify-between gap-2.5">
              <dt className="text-white/80">Sarapan {stay.guests} orang</dt>
              <dd className="font-semibold text-[#9FD8B5]">Termasuk</dd>
            </div>
            <div className="mt-1 flex flex-col gap-0.5 border-t border-white/20 pt-3.5">
              <dt className="text-[14px] text-white/75">Total {stay.nights} malam</dt>
              <dd className="font-display text-[30px] leading-[1.15] whitespace-nowrap text-nm-orange">{rupiah(total)}</dd>
            </div>
          </dl>
          <Link
            href={bookHref}
            className="btn btn-primary hidden min-h-[58px] items-center justify-center rounded-[18px] bg-nm-orange font-display text-[15px] text-nm-ink no-underline md:flex"
          >
            Pesan kamar ini
          </Link>
        </>
      ) : (
        <div className="flex flex-col gap-3">
          <strong className="text-[17px]">{type.type_name} penuh untuk tanggal ini</strong>
          {alternatives.length > 0 ? (
            <>
              <span className="text-[14px] text-white/75">Coba salah satu pilihan ini:</span>
              {alternatives.map((a) => (
                <Link
                  key={`${a.type_id}-${a.check_in}`}
                  href={`/kamar/${slugOf(a.type_name)}?${stayQuery({ checkIn: a.check_in, checkOut: a.check_out, guests: stay.guests })}`}
                  className="btn flex flex-col rounded-[18px] border border-white/30 px-4 py-3 text-white no-underline"
                >
                  <strong>{a.shift_days === 0 ? a.type_name : `${a.type_name}, ${stayRange(a.check_in, a.check_out)}`}</strong>
                  <span className="text-[14px] text-white/75">
                    {a.shift_days === 0 ? 'Tanggal sama' : 'Tipe sama, tanggal digeser'} · {rupiah(a.stay_total)}
                  </span>
                </Link>
              ))}
            </>
          ) : (
            <span className="text-[14px] text-white/75">Belum ada pilihan di sekitar tanggal ini. Coba tanggal lain.</span>
          )}
        </div>
      )}

      <ul className="flex flex-col gap-1.5 text-[13px] text-white/75">
        <li className="flex gap-2">
          <CheckIcon size={16} className="mt-px shrink-0 text-nm-orange" />
          Belum ditagih sekarang
        </li>
        <li className="flex gap-2">
          <CheckIcon size={16} className="mt-px shrink-0 text-nm-orange" />
          Deposit Rp 50.000 di tempat, kembali saat check-out
        </li>
      </ul>
    </aside>
  );
}
