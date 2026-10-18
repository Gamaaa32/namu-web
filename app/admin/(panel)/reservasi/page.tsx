import Link from 'next/link';
import { Suspense } from 'react';
import { cancelReservation, checkIn, checkOut, confirmPayment } from '../actions';
import { ActButton, CheckInButton, PayButton } from '@/components/admin-actions';
import { StatusChip, statusLabel, type ReservationStatus } from '@/components/status-chip';
import { getPayments, getReservation, RESERVATION_STATUSES, searchReservations } from '@/lib/admin';
import { requireStaff } from '@/lib/auth';
import { dateShort, isoDate, rupiah, time } from '@/lib/format';
import { now } from '@/lib/now';
import type { ReservationView } from '@/lib/reservations';

export const metadata = { title: 'Reservasi · Admin Namu' };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default function ReservationsPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<h1 className="font-display text-[47px]">Reservasi</h1>}>
      <Reservations searchParams={searchParams} />
    </Suspense>
  );
}

const str = (v: string | string[] | undefined) => (typeof v === 'string' ? v : '');

async function Reservations({ searchParams }: { searchParams: SearchParams }) {
  await requireStaff();
  const sp = await searchParams;
  const term = str(sp.q).trim();
  const status = (RESERVATION_STATUSES as readonly string[]).includes(str(sp.status)) ? str(sp.status) : null;
  const rows = await searchReservations(term, status);
  const selectedId = Number(str(sp.id)) || rows[0]?.reservation_id;
  const selected = selectedId ? await getReservation(selectedId) : null;

  const href = (extra: Record<string, string | number | null>) => {
    const p = new URLSearchParams();
    const merged = { q: term || null, status, ...extra };
    for (const [k, v] of Object.entries(merged)) if (v !== null && v !== '') p.set(k, String(v));
    return `/admin/reservasi${p.size ? `?${p}` : ''}`;
  };

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="font-display text-[38px] leading-[0.9] tracking-[-0.01em] md:text-[47px]">Reservasi</h1>
        <form action="/admin/reservasi" className="flex flex-wrap items-end gap-2">
          {status && <input type="hidden" name="status" value={status} />}
          <label className="flex flex-col gap-1 text-[14px] text-nm-muted">
            Cari nama, email, atau kode
            <input
              type="search"
              name="q"
              defaultValue={term}
              placeholder="Misalnya JT8WE5"
              className="min-h-[46px] w-[280px] max-w-full rounded-xl border-[1.5px] border-nm-line bg-white px-3 text-[16px] text-nm-ink"
            />
          </label>
          <button type="submit" className="btn min-h-[46px] cursor-pointer rounded-xl border-0 bg-nm-ink px-4 font-bold text-white">
            Cari
          </button>
        </form>
      </div>

      <nav aria-label="Filter status" className="flex flex-wrap gap-2">
        {[null, ...RESERVATION_STATUSES].map((s) => {
          const active = s === status;
          return (
            <Link
              key={s ?? 'all'}
              href={href({ status: s, id: null })}
              aria-current={active ? 'true' : undefined}
              className={`inline-flex min-h-11 items-center rounded-full border-[1.5px] px-4 text-[15px] font-semibold no-underline ${
                active ? 'border-nm-ink bg-nm-ink text-white' : 'border-nm-line bg-white text-nm-ink'
              }`}
            >
              {s ? statusLabel(s) : 'Semua'}
            </Link>
          );
        })}
      </nav>

      <div className="flex flex-wrap items-start gap-5">
        <div className="min-w-0 flex-[999_1_640px] overflow-x-auto rounded-3xl bg-white">
          <table className="w-full min-w-[760px] border-collapse text-[15px]">
            <thead>
              <tr className="text-left text-[13px] text-nm-muted">
                <th scope="col" className="px-4 py-3.5 font-bold">Kode</th>
                <th scope="col" className="px-2.5 py-3.5 font-bold">Tamu</th>
                <th scope="col" className="px-2.5 py-3.5 font-bold">Kamar</th>
                <th scope="col" className="px-2.5 py-3.5 font-bold">Tanggal</th>
                <th scope="col" className="px-2.5 py-3.5 text-right font-bold">Total</th>
                <th scope="col" className="px-4 py-3.5 font-bold">Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.reservation_id} className={`border-t border-[#ECE6DE] ${r.reservation_id === selected?.reservation_id ? 'bg-[#FDF3EA]' : ''}`}>
                  <td className="px-4 py-3">
                    <Link
                      href={href({ id: r.reservation_id })}
                      scroll={false}
                      aria-label={`Buka ${r.booking_code}`}
                      aria-current={r.reservation_id === selected?.reservation_id ? 'true' : undefined}
                      className="booking-code inline-flex min-h-11 items-center text-[14px] text-nm-ink no-underline"
                    >
                      {r.booking_code}
                    </Link>
                  </td>
                  <td className="px-2.5 py-3">
                    <strong className="block">{r.full_name}</strong>
                    <span className="text-[13px] text-nm-muted">{r.city ?? r.email}</span>
                  </td>
                  <td className="px-2.5 py-3">
                    {r.room_name}
                    <span className="block text-[13px] text-nm-muted">{r.type_name}</span>
                  </td>
                  <td className="px-2.5 py-3">
                    {dateShort(r.check_in).split(', ')[1]} sampai {dateShort(r.check_out).split(', ')[1]}
                    <span className="block text-[13px] text-nm-muted">{r.nights} malam</span>
                  </td>
                  <td className="px-2.5 py-3 text-right font-bold whitespace-nowrap">{rupiah(r.room_total)}</td>
                  <td className="px-4 py-3">
                    <StatusChip status={r.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {rows.length === 0 && <p className="p-7 text-center text-nm-muted">Tidak ada reservasi yang cocok.</p>}
        </div>

        {selected && <Detail key={selected.reservation_id} r={selected} />}
      </div>
    </>
  );
}

async function Detail({ r }: { r: ReservationView }) {
  const [payments, t] = await Promise.all([getPayments(r.reservation_id), now()]);
  const today = isoDate(t);
  const roomPay = payments.find((p) => p.kind === 'Kamar');
  const pay =
    r.status === 'Pending'
      ? `Belum bayar ${rupiah(r.balance_due)}${r.expires_at ? `, batas ${time(r.expires_at)}` : ''}`
      : roomPay
        ? `Lunas ${rupiah(roomPay.amount)} (${roomPay.method}${roomPay.gateway_ref ? `, ${roomPay.gateway_ref}` : ''})`
        : 'Belum ada pembayaran';
  const status: ReservationStatus = r.status;

  return (
    <aside aria-label="Detail reservasi" className="flex flex-[1_1_320px] flex-col gap-3.5 rounded-[26px] bg-nm-ink p-6 text-white">
      <div className="flex items-start justify-between gap-2.5">
        <span className="booking-code text-[20px] text-nm-orange">{r.booking_code}</span>
        <StatusChip status={status} />
      </div>
      <div className="flex flex-col leading-[1.35]">
        <strong className="font-display text-[22px]">{r.full_name}</strong>
        <span className="text-[14px] break-all text-white/80">
          {r.phone_number} · {r.email}
        </span>
      </div>
      <dl className="grid grid-cols-2 gap-2.5 text-[14px]">
        <Item label="Kamar" value={`${r.room_name}, ${r.type_name}`} />
        <Item label="Tamu" value={`${r.guests} orang`} />
        <Item label="Check-in" value={`${dateShort(r.check_in)}${r.arrival_time ? `, ±${r.arrival_time.slice(0, 5).replace(':', '.')}` : ''}`} />
        <Item label="Check-out" value={dateShort(r.check_out)} />
        <Item label="Pembayaran" value={pay} wide />
        {Number(r.deposit_held) > 0 && <Item label="Deposit ditahan" value={rupiah(r.deposit_held)} wide />}
        {r.special_request && <Item label="Permintaan" value={r.special_request} wide plain />}
      </dl>

      <div className="flex flex-wrap items-center gap-2">
        {r.status === 'Pending' && <PayButton action={confirmPayment} id={r.reservation_id} />}
        {r.status === 'Confirmed' &&
          (r.check_in <= today ? (
            <CheckInButton action={checkIn} id={r.reservation_id} light />
          ) : (
            <span className="text-[14px] text-white/70">Check-in bisa dilakukan mulai {dateShort(r.check_in)}.</span>
          ))}
        {r.status === 'CheckedIn' && (
          <ActButton action={checkOut} fields={{ id: r.reservation_id }} label="Check-out, kembalikan deposit" doneLabel="Sudah check-out" variant="orange" />
        )}
        {(r.status === 'Pending' || r.status === 'Confirmed') && (
          <ActButton
            action={cancelReservation}
            fields={{ id: r.reservation_id }}
            label="Batalkan"
            doneLabel="Dibatalkan"
            variant="ghost"
            confirm={`Batalkan pesanan ${r.booking_code} atas nama ${r.full_name}?`}
          />
        )}
      </div>
    </aside>
  );
}

function Item({ label, value, wide, plain }: { label: string; value: string; wide?: boolean; plain?: boolean }) {
  return (
    <div className={wide ? 'col-span-2' : ''}>
      <dt className="text-white/70">{label}</dt>
      <dd className={plain ? '' : 'font-bold'}>{value}</dd>
    </div>
  );
}
