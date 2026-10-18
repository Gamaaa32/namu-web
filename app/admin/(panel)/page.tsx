import { Suspense } from 'react';
import { ActButton, CheckInButton, WalkInDialog } from '@/components/admin-actions';
import { cancelReservation, checkIn, checkOut, setHousekeeping } from './actions';
import { getDashboard, getFreeRoomsTonight, getMovements, getOccupancy, getPendingReservations, getRoomsToClean } from '@/lib/admin';
import { requireStaff } from '@/lib/auth';
import { dateLong, dayMonth, isoDate, rupiah, stayRange, time } from '@/lib/format';
import { now } from '@/lib/now';
import { getRoomTypes } from '@/lib/rooms';

const card = 'flex flex-col gap-1 rounded-[22px] px-6 py-[22px]';
const big = 'font-display text-[30px] leading-[1.1] normal-case md:text-[34px]';
const h2 = 'font-display text-[20px] md:text-[22px]';

export default function DashboardPage() {
  return (
    <Suspense fallback={<h1 className="font-display text-[47px]">Hari ini</h1>}>
      <Dashboard />
    </Suspense>
  );
}

/** "09.30 dan 10.10" */
const joinTimes = (xs: string[]) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} dan ${xs.at(-1)}` : (xs[0] ?? ''));

/** "0812..." → "62812..." untuk wa.me */
const waNumber = (phone: string) => phone.replace(/\D/g, '').replace(/^0/, '62');

async function Dashboard() {
  await requireStaff();
  const t = await now();
  const today = isoDate(t);
  const [d, free, moves, pendings, dirty, occupancy, types] = await Promise.all([
    getDashboard(t),
    getFreeRoomsTonight(today),
    getMovements(today),
    getPendingReservations(t),
    getRoomsToClean(today),
    getOccupancy(today, 14),
    getRoomTypes(),
  ]);
  const month = dayMonth(today).split(' ').at(-1);
  const sold = occupancy.reduce((s, o) => s + o.occupied, 0);
  const capacity = occupancy.reduce((s, o) => s + o.rooms_total, 0);
  const expiries = [...pendings].sort((a, b) => +new Date(a.expires_at!) - +new Date(b.expires_at!)).map((p) => time(p.expires_at!));

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-[38px] leading-[0.9] tracking-[-0.01em] md:text-[47px]">Hari ini</h1>
          <p className="mt-1 text-nm-muted">
            {dateLong(t)}, {time(t)}
          </p>
        </div>
        <WalkInDialog today={today} types={types} />
      </div>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(210px,1fr))] gap-4">
        <div className={`${card} bg-nm-ink text-white`}>
          <span className="text-white/70">Terisi malam ini</span>
          <span className={`${big} text-nm-orange`}>
            {d.occupied_tonight} dari {d.rooms_total}
          </span>
          <span aria-hidden="true" className="grid gap-1" style={{ gridTemplateColumns: `repeat(${d.rooms_total}, minmax(0, 1fr))` }}>
            {Array.from({ length: d.rooms_total }, (_, i) => (
              <span key={i} className={`h-2 rounded-full ${i < d.occupied_tonight ? 'bg-nm-orange' : 'bg-white/25'}`} />
            ))}
          </span>
          <span className="text-[14px] text-white/70">
            {free.length ? `Kosong: ${free.map((r) => `${r.room_name} (${r.type_name})`).join(', ')}` : 'Semua kamar terisi'}
          </span>
        </div>
        <div className={`${card} bg-white`}>
          <span className="text-nm-muted">Tiba dan pulang</span>
          <span className={big}>
            {d.arrivals} / {d.departures}
          </span>
          <span className="text-[14px] text-nm-muted">
            {d.arrivals} check-in, {d.departures} check-out
          </span>
        </div>
        <div className={`${card} bg-[#FFF1BF] text-[#4A3800]`}>
          <span>Menunggu pembayaran</span>
          <span className={big}>{rupiah(d.pending_amount)}</span>
          <span className="text-[14px]">
            {d.pending_count} reservasi{expiries.length ? `, batas bayar ${joinTimes(expiries)}` : ''}
          </span>
        </div>
        <div className={`${card} bg-white`}>
          <span className="text-nm-muted">Pembayaran {month}</span>
          <span className={big}>{rupiah(d.paid_this_month)}</span>
          <span className="text-[14px] text-nm-muted">Pembayaran kamar yang masuk bulan ini</span>
        </div>
      </div>

      <div className="flex flex-wrap items-start gap-5">
        <section aria-labelledby="move-title" className="flex min-w-0 flex-[999_1_520px] flex-col gap-3.5 rounded-[26px] bg-white p-5 md:p-6">
          <h2 id="move-title" className={h2}>
            Tamu datang dan pulang
          </h2>
          {moves.length === 0 && <p className="text-nm-muted">Tidak ada tamu yang tiba atau pulang hari ini.</p>}
          {moves.map((m) => {
            const out = m.kind === 'Pulang';
            const detail = out
              ? `${m.room_name}, ${m.type_name}. Check-out sebelum 12.00.${Number(m.deposit_held) > 0 ? ` Kembalikan deposit ${rupiah(m.deposit_held)}.` : ''}`
              : `${m.room_name}, ${m.type_name}, ${m.guests} tamu, ${m.nights} malam. ${Number(m.balance_due) === 0 ? 'Lunas.' : `Sisa ${rupiah(m.balance_due)}.`}${m.arrival_time ? ` Perkiraan tiba ${m.arrival_time.slice(0, 5).replace(':', '.')}.` : ''}`;
            return (
              <div key={m.reservation_id} className="flex flex-wrap items-center gap-3.5 rounded-[18px] bg-nm-beton px-4 py-3.5">
                <span className={`rounded-full px-2.5 py-[5px] text-[13px] font-extrabold ${out ? 'bg-nm-ink text-white' : 'bg-nm-orange text-nm-ink'}`}>{m.kind}</span>
                <span className="flex min-w-0 flex-[1_1_260px] flex-col leading-[1.35]">
                  <strong>
                    {m.full_name} <span className="booking-code text-[13px] text-nm-muted">{m.booking_code}</span>
                  </strong>
                  <span className="text-[14px] text-nm-muted">{detail}</span>
                  {m.special_request && <span className="text-[14px] text-[#8A3E0F]">Catatan: {m.special_request}</span>}
                </span>
                {out ? (
                  m.status === 'CheckedIn' ? (
                    <ActButton action={checkOut} fields={{ id: m.reservation_id }} label="Check-out" doneLabel="Sudah check-out" />
                  ) : (
                    <Done>Sudah check-out</Done>
                  )
                ) : m.status === 'Confirmed' ? (
                  <CheckInButton action={checkIn} id={m.reservation_id} />
                ) : (
                  <Done>Sudah check-in</Done>
                )}
              </div>
            );
          })}
        </section>

        <section aria-labelledby="todo-title" className="flex flex-[1_1_340px] flex-col gap-3 rounded-[26px] bg-white p-5 md:p-6">
          <h2 id="todo-title" className={h2}>
            Perlu tindakan
          </h2>
          {dirty.length === 0 && pendings.length === 0 && <p className="text-nm-muted">Tidak ada yang perlu ditindaklanjuti.</p>}
          {dirty.map((r) => (
            <div key={r.room_id} className="flex flex-col gap-2 rounded-2xl border-[1.5px] border-dashed border-[#8A6A00] bg-[#FFF8DC] p-3.5">
              <span className="text-[15px]">
                <strong>{r.room_name} masih dibersihkan.</strong>
                {r.full_name ? ` ${r.full_name} tiba${r.arrival_time ? ` sekitar ${r.arrival_time.slice(0, 5).replace(':', '.')}` : ' hari ini'}.` : ''}
              </span>
              <div className="flex flex-wrap gap-2">
                <ActButton action={setHousekeeping} fields={{ room: r.room_id, value: 'Siap' }} label="Tandai siap" doneLabel="Kamar siap" variant="outline" />
              </div>
            </div>
          ))}
          {pendings.map((p) => (
            <div key={p.reservation_id} className="flex flex-col gap-2 rounded-2xl bg-nm-beton p-3.5">
              <span className="text-[15px]">
                <strong>{p.full_name}</strong> belum bayar {p.type_name}, {stayRange(p.check_in, p.check_out)} ({rupiah(p.room_total)}). Ditahan
                sampai {time(p.expires_at!)}.
              </span>
              <div className="flex flex-wrap gap-2">
                <a
                  href={`https://wa.me/${waNumber(p.phone_number)}?text=${encodeURIComponent(
                    `Halo ${p.full_name.split(' ')[0]}, ini dari Namu Guesthouse. Pesanan ${p.booking_code} (${p.type_name}, ${stayRange(p.check_in, p.check_out)}) belum dibayar dan ditahan sampai ${time(p.expires_at!)}. Lanjutkan pembayaran di halaman Cek pesanan ya.`,
                  )}`}
                  target="_blank"
                  rel="noopener"
                  className="btn inline-flex min-h-11 items-center rounded-xl bg-nm-ink px-3.5 text-[14px] font-bold text-white no-underline"
                >
                  Ingatkan via WA<span className="sr-only"> (tab baru)</span>
                </a>
                <ActButton
                  action={cancelReservation}
                  fields={{ id: p.reservation_id }}
                  label="Batalkan"
                  doneLabel="Dibatalkan"
                  variant="danger"
                  confirm={`Batalkan pesanan ${p.booking_code} atas nama ${p.full_name}?`}
                />
              </div>
            </div>
          ))}
        </section>
      </div>

      <section aria-labelledby="occ-title" className="flex flex-col gap-4 rounded-[26px] bg-white p-5 md:p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2.5">
          <h2 id="occ-title" className={h2}>
            Kamar terisi, 14 malam ke depan
          </h2>
          <span className="text-[14px] text-nm-muted">
            {sold} dari {capacity} kamar-malam terjual ({capacity ? Math.round((sold / capacity) * 100) : 0}%). Termasuk yang belum bayar.
          </span>
        </div>
        <div className="overflow-x-auto">
          <ol className="grid h-[170px] min-w-[520px] grid-cols-14 items-end gap-2">
            {occupancy.map((o, i) => {
              const [dow, rest] = [dateLong(o.night).slice(0, 3), Number(o.night.slice(8))];
              return (
                <li key={o.night} className="flex h-full flex-col items-center justify-end gap-1.5">
                  <span className="text-[13px] font-bold">{o.occupied}</span>
                  <span
                    role="img"
                    aria-label={`${dow} ${rest}: ${o.occupied} dari ${o.rooms_total} kamar terisi`}
                    className={`w-full rounded-[8px_8px_4px_4px] ${o.occupied === 0 ? 'bg-[#ECE6DE]' : i === 0 ? 'bg-nm-orange' : 'bg-nm-ink'}`}
                    style={{ height: Math.max(4, (o.occupied / o.rooms_total) * 110) }}
                  />
                  <span className="text-center text-[12px] leading-tight text-nm-muted">
                    {dow}
                    <br />
                    {rest}
                  </span>
                </li>
              );
            })}
          </ol>
        </div>
      </section>
    </>
  );
}

function Done({ children }: { children: React.ReactNode }) {
  return <span className="rounded-xl bg-[#DDF5E8] px-3 py-2 text-[14px] font-bold text-nm-ok">{children}</span>;
}
