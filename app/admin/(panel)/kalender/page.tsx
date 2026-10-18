import Link from 'next/link';
import { Suspense } from 'react';
import { BackIcon, ForwardIcon } from '@/components/icons';
import { getRoomCalendar, type CalendarBlock } from '@/lib/admin';
import { requireStaff } from '@/lib/auth';
import { addDays, dateShort, dayMonth, isoDate, time } from '@/lib/format';
import { now } from '@/lib/now';

export const metadata = { title: 'Kalender kamar · Admin Namu' };

const DAYS = 14;
type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const BLOCK: Record<string, string> = {
  CheckedIn: 'bg-nm-ink text-white',
  Confirmed: 'bg-nm-orange text-nm-ink',
  Pending: 'bg-[#FFF1BF] text-[#4A3800] border-[1.5px] border-dashed border-[#8A6A00]',
  CheckedOut: 'bg-[#E4EFE8] text-nm-ok',
};

export default function CalendarPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<h1 className="font-display text-[47px]">Kalender kamar</h1>}>
      <Calendar searchParams={searchParams} />
    </Suspense>
  );
}

/** "16 sampai 29 Oktober 2026", atau "26 Oktober sampai 8 November 2026" */
function rangeLabel(from: string, to: string) {
  const [, d1, m1] = dayMonth(from).split(' ');
  const [, d2, m2] = dayMonth(to).split(' ');
  return `${d1}${m1 === m2 ? '' : ` ${m1}`} sampai ${d2} ${m2} ${to.slice(0, 4)}`;
}

const nightDiff = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000);

async function Calendar({ searchParams }: { searchParams: SearchParams }) {
  await requireStaff();
  const today = isoDate(await now());
  const sp = await searchParams;
  const from = typeof sp.dari === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(sp.dari) ? sp.dari : today;
  const to = addDays(from, DAYS - 1);
  const rows = await getRoomCalendar(from, DAYS);

  const rooms = [...new Map(rows.map((r) => [r.room_id, r])).values()];
  const rowOf = new Map(rooms.map((r, i) => [r.room_id, i + 2]));
  const blocks = rows.filter((r) => r.reservation_id !== null);
  const nights = Array.from({ length: DAYS }, (_, i) => addDays(from, i));
  const isWeekend = (d: string) => ['Jum', 'Sab'].includes(dateShort(d).slice(0, 3));
  const navBtn = 'flex size-12 items-center justify-center rounded-[14px] border-[1.5px] border-nm-line bg-white text-nm-ink';

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-[38px] leading-[0.9] tracking-[-0.01em] md:text-[47px]">Kalender kamar</h1>
          <p className="mt-1 text-nm-muted">
            {rangeLabel(from, to)}. Tiap kotak satu malam.
          </p>
        </div>
        <nav aria-label="Geser tanggal" className="flex gap-2">
          <Link href={`/admin/kalender?dari=${addDays(from, -DAYS)}`} aria-label="14 hari sebelumnya" className={navBtn}>
            <BackIcon size={20} />
          </Link>
          <Link href="/admin/kalender" className="flex min-h-12 items-center rounded-[14px] border-[1.5px] border-nm-ink bg-white px-[18px] font-bold text-nm-ink no-underline">
            Hari ini
          </Link>
          <Link href={`/admin/kalender?dari=${addDays(from, DAYS)}`} aria-label="14 hari berikutnya" className={navBtn}>
            <ForwardIcon size={20} />
          </Link>
        </nav>
      </div>

      <div className="flex flex-wrap gap-4 text-[14px] text-[#4A433D]">
        <Legend className="bg-nm-ink" label="Sedang menginap" />
        <Legend className="bg-nm-orange" label="Lunas, akan datang" />
        <Legend className="border-[1.5px] border-dashed border-[#8A6A00] bg-[#FFF1BF]" label="Menunggu bayar" />
      </div>

      <div className="overflow-x-auto rounded-[26px] bg-white p-4">
        <div className="grid min-w-[960px] grid-cols-[190px_repeat(14,minmax(0,1fr))] grid-rows-[58px_repeat(5,76px)]">
          {nights.map((d, i) => (
            <span
              key={d}
              style={{ gridRow: 1, gridColumn: i + 2 }}
              className={`flex flex-col items-center justify-center rounded-t-xl text-[13px] leading-tight ${d === today ? 'bg-nm-orange' : isWeekend(d) ? 'bg-nm-beton' : ''}`}
            >
              <span className="font-semibold">{dateShort(d).slice(0, 3)}</span>
              <strong className="text-[17px]">{Number(d.slice(8))}</strong>
            </span>
          ))}
          {rooms.map((r) =>
            nights.map((d, i) => (
              <span
                key={`${r.room_id}-${d}`}
                aria-hidden="true"
                style={{ gridRow: rowOf.get(r.room_id), gridColumn: i + 2 }}
                className={`border-t border-l border-[#ECE6DE] ${d === today ? 'bg-[#FDF3EA]' : isWeekend(d) ? 'bg-[#FAF8F5]' : ''}`}
              />
            )),
          )}
          {rooms.map((r) => (
            <span key={r.room_id} style={{ gridRow: rowOf.get(r.room_id), gridColumn: 1 }} className="flex flex-col justify-center border-t border-[#ECE6DE] px-3 leading-[1.3]">
              <strong>{r.room_name}</strong>
              <span className="text-[13px] text-nm-muted">{r.type_name}</span>
              <span className={`text-[12px] font-bold ${r.housekeeping === 'Siap' ? 'text-nm-ok' : 'text-[#8A6A00]'}`}>{r.housekeeping}</span>
            </span>
          ))}
          {blocks.map((b) => (
            <Link
              key={b.reservation_id}
              href={`/admin/reservasi?id=${b.reservation_id}`}
              style={{
                gridRow: rowOf.get(b.room_id),
                gridColumn: `${nightDiff(from, b.first_night!) + 2} / span ${b.nights_in_window}`,
              }}
              className={`mx-1 flex min-h-[54px] flex-col justify-center self-center overflow-hidden px-2.5 py-1.5 leading-tight no-underline ${
                b.starts_before ? 'rounded-[4px_12px_12px_4px]' : 'rounded-xl'
              } ${BLOCK[b.status!] ?? ''}`}
            >
              <strong className="truncate text-[14px]">
                {b.starts_before && <span aria-label="mulai sebelum tanggal ini">← </span>}
                {b.full_name}
              </strong>
              <span className="truncate text-[12px]">{blockNote(b, today)}</span>
            </Link>
          ))}
        </div>
      </div>
      <p className="text-[14px] text-nm-muted">
        Klik blok untuk membuka reservasi. Tamu baru selalu bisa check-in di hari tamu lama check-out, karena database menghitung per malam.
      </p>
    </>
  );
}

function blockNote(b: CalendarBlock, today: string) {
  if (b.status === 'Pending') return `Bayar s.d. ${b.expires_at ? time(b.expires_at) : '-'}`;
  if (b.starts_before && b.check_in) return `Sejak ${dateShort(b.check_in).split(', ')[1]}`;
  if (b.status === 'Confirmed' && b.check_in === today) {
    return b.arrival_time ? `Tiba ${b.arrival_time.slice(0, 5).replace(':', '.')}` : `${b.booking_code}, tiba hari ini`;
  }
  return `${b.booking_code}, ${b.guests} tamu`;
}

function Legend({ className, label }: { className: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span aria-hidden="true" className={`h-3.5 w-[22px] rounded-[5px] ${className}`} />
      {label}
    </span>
  );
}
