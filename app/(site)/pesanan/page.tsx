import Link from 'next/link';
import { Suspense } from 'react';
import { openBooking } from './actions';
import { CancelBooking, FindBookingForm, ForgetBookingButton, NoteEditor, ReviewForm } from '@/components/booking-forms';
import { StarIcon, WhatsAppIcon } from '@/components/icons';
import { PhotoFill } from '@/components/photo';
import { SiteHeader } from '@/components/site-header';
import { StatusChip } from '@/components/status-chip';
import { getBookingCookie } from '@/lib/booking-cookie';
import { q } from '@/lib/db';
import { dateShort, isoDate, rupiah, stayRange, time, weekday } from '@/lib/format';
import { currentGuest, requireGuest } from '@/lib/guest-auth';
import { MAPS_URL, waLink } from '@/lib/links';
import { now } from '@/lib/now';
import { PHOTOS } from '@/lib/photos';
import { getGuestBookings, getReceipt, getReview, lookupBooking, type Receipt, type ReservationView } from '@/lib/reservations';

export const metadata = { title: 'Cek pesanan · Namu Guesthouse' };

export default function BookingPage() {
  return (
    <>
      <div className="relative overflow-hidden rounded-b-[30px] bg-nm-ink text-white md:rounded-none">
        <PhotoFill src={PHOTOS.garden} priority sizes="100vw" className="object-[50%_70%]" />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[linear-gradient(180deg,rgba(30,27,24,0.6)_0%,rgba(30,27,24,0.9)_100%)] md:bg-[linear-gradient(90deg,rgba(30,27,24,0.94)_0%,rgba(30,27,24,0.7)_55%,rgba(30,27,24,0.35)_100%)]"
        />
        <SiteHeader current="/pesanan" />
        <section className="relative px-4 pt-5 pb-6 md:px-6 md:pt-10 md:pb-14">
          <div className="mx-auto flex max-w-[1200px] flex-wrap items-end gap-7">
            <div className="flex flex-[1_1_460px] flex-col gap-3.5">
              <h1 className="font-display text-[38px] tracking-[-0.02em] md:text-[64px] md:leading-[0.88]">Cek pesanan</h1>
              <p className="max-w-[460px] text-white/[0.88]">
                Pilih dari daftar pesananmu, atau masukkan kode booking yang muncul setelah memesan.
              </p>
            </div>
            <Suspense fallback={<FindBookingForm />}>
              <Finder />
            </Suspense>
          </div>
        </section>
      </div>
      <main className="px-4 pt-6 md:px-6 md:pt-9">
        <div className="mx-auto flex max-w-[1200px] flex-col gap-[22px]">
          <Suspense fallback={null}>
            <MyBookings />
            <Booking />
          </Suspense>
        </div>
      </main>
    </>
  );
}

async function Finder() {
  const guest = await requireGuest('/pesanan');
  const c = await getBookingCookie();
  return <FindBookingForm code={c?.email === guest.email ? c.code : ''} email={guest.email} />;
}

/** Daftar pesanan akun ini; klik untuk membuka detailnya di bawah. */
async function MyBookings() {
  const guest = await currentGuest();
  if (!guest) return null;
  await q('SELECT nm_expire_pending($1)', [await now()]); // status Pending yang lewat batas bayar ikut diperbarui
  const [bookings, cookie] = await Promise.all([getGuestBookings(guest.email), getBookingCookie()]);
  return (
    <section aria-labelledby="my-bookings" className="flex flex-col gap-3">
      <h2 id="my-bookings" className="font-display text-[22px]">
        Pesananmu
      </h2>
      {bookings.length === 0 ? (
        <p className="rounded-2xl bg-white px-5 py-4 text-nm-muted">
          Belum ada pesanan di akun ini.{' '}
          <Link href="/kamar" className="font-semibold">
            Cek kamar kosong
          </Link>
          .
        </p>
      ) : (
        <ul className="flex flex-wrap gap-2.5">
          {bookings.map((b) => {
            const active = cookie?.code === b.booking_code && cookie.email === guest.email;
            return (
              <li key={b.booking_code} className="flex-[1_1_260px]">
                <form action={openBooking.bind(null, b.booking_code)}>
                  <button
                    type="submit"
                    aria-current={active ? 'true' : undefined}
                    className={`flex min-h-11 w-full cursor-pointer flex-col gap-1 rounded-[20px] border-2 px-4 py-3 text-left ${active ? 'border-nm-ink bg-white' : 'border-transparent bg-white/70 hover:bg-white'}`}
                  >
                    <span className="flex items-center justify-between gap-2">
                      <span className="booking-code text-nm-muted">{b.booking_code}</span>
                      <StatusChip status={b.status} />
                    </span>
                    <strong className="text-[17px] text-nm-ink">{b.type_name}</strong>
                    <span className="text-[14px] text-nm-muted">
                      {stayRange(b.check_in, b.check_out)}, {b.guests} tamu
                    </span>
                  </button>
                </form>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

async function Booking() {
  const [cookie, guest] = await Promise.all([getBookingCookie(), currentGuest()]);
  if (!cookie || !guest || cookie.email !== guest.email) return null;
  const t = await now();
  await q('SELECT nm_expire_pending($1)', [t]);
  const [booking, receipt] = await Promise.all([lookupBooking(cookie.code, cookie.email), getReceipt(cookie.code, cookie.email)]);
  if (!booking || !receipt) return null;
  const review = booking.status === 'CheckedOut' ? await getReview(booking.reservation_id) : null;
  const today = isoDate(t);

  return (
    <>
      <div className="flex flex-wrap items-start gap-[22px]">
        <Ticket booking={booking} receipt={receipt} today={today} />
        <aside className="flex flex-[1_1_320px] flex-col gap-4">
          <div className="flex flex-col gap-3 rounded-[26px] bg-nm-ink p-[22px] text-white">
            <strong className="font-display text-[18px]">Saat tiba</strong>
            <ul className="flex list-disc flex-col gap-1.5 pl-[18px] text-[15px] text-white/[0.88]">
              <li>Bawa KTP sesuai nama pemesan.</li>
              <li>Siapkan deposit Rp 50.000, tunai atau debit.</li>
              <li>Parkir mobil di gang muat 4–5 mobil. Tulis &quot;bawa mobil&quot; di catatan.</li>
            </ul>
            <address className="text-[15px] not-italic text-white/80">Jl. Lasem No. 03, Oro-oro Dowo, Klojen, Malang</address>
            <a href={MAPS_URL} className="btn flex min-h-12 items-center justify-center rounded-[14px] border border-white/35 font-bold text-white no-underline">
              Buka di Google Maps
            </a>
          </div>
          <ReviewBox booking={booking} review={review} />
        </aside>
      </div>
      <div>
        <ForgetBookingButton />
      </div>
    </>
  );
}

// ---------------------------------------------------------------- Tiket

const STEP_DONE: Record<ReservationView['status'], number> = { Pending: 1, Confirmed: 2, CheckedIn: 3, CheckedOut: 4, Cancelled: 0 };

function Ticket({ booking: b, receipt: r, today }: { booking: ReservationView; receipt: Receipt; today: string }) {
  const paid = r.payments?.find((p) => p.kind === 'Kamar');
  const deposit = r.payments?.find((p) => p.kind === 'Deposit');
  const refund = r.payments?.find((p) => p.kind === 'Refund');
  const at = (v: string | Date) => `${dateShort(v).replace(',', '')}, ${time(v)}`;
  const steps = [
    { label: 'Dipesan', note: at(b.created_at) },
    { label: 'Lunas', note: paid ? `${paid.method}, ${at(paid.paid_at)}` : b.expires_at ? `Bayar sebelum ${time(b.expires_at)}` : '-' },
    { label: 'Check-in', note: deposit ? at(deposit.paid_at) : `${b.check_in === today ? 'Hari ini' : dateShort(b.check_in)}, mulai 14.00` },
    { label: 'Check-out', note: refund ? at(refund.paid_at) : `${dateShort(b.check_out).replace(',', '')}, 12.00` },
  ];
  const done = STEP_DONE[b.status];
  const open = b.status === 'Pending' || b.status === 'Confirmed';
  const canDownload = ['Confirmed', 'CheckedIn', 'CheckedOut'].includes(b.status) && Number(b.balance_due) === 0;
  const inRest = dateShort(b.check_in).split(', ')[1];

  return (
    <article className="flex min-w-0 flex-[999_1_560px] flex-col overflow-hidden rounded-[30px] bg-white md:flex-row">
      <div className="flex shrink-0 flex-row items-end justify-between gap-3 bg-nm-orange px-[18px] py-4 text-nm-ink md:w-[150px] md:flex-col md:items-start md:py-6">
        <span className="flex flex-col leading-none">
          <span className="font-bold">
            {weekday(b.check_in)}, {inRest.split(' ')[1]}
          </span>
          <strong className="font-display text-[48px] md:text-[64px]">{inRest.split(' ')[0]}</strong>
        </span>
        <span className="text-[15px] font-bold">Sampai {dateShort(b.check_out)}</span>
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-4 px-4 py-5 md:px-[26px] md:py-6">
        <div className="flex flex-wrap items-start justify-between gap-2.5">
          <div className="flex flex-col gap-0.5">
            <span className="booking-code text-nm-muted">{b.booking_code}</span>
            <h2 className="font-display text-[26px] leading-none md:text-[32px]">{b.type_name}</h2>
            <span className="text-nm-muted">
              {b.full_name}, {b.guests} tamu, {b.nights} malam
            </span>
          </div>
          <span className="flex flex-col items-end gap-1">
            <StatusChip status={b.status} />
            {b.status === 'Confirmed' && b.check_in === today && <span className="text-[13px] font-semibold text-nm-ok">Tiba hari ini</span>}
          </span>
        </div>

        {b.status === 'Cancelled' ? (
          <p className="rounded-2xl bg-[#EEEAE4] px-4 py-3 text-nm-muted">
            Pesanan ini sudah dibatalkan. Kalau sudah membayar, pengembalian dana diproses resepsionis sesuai kebijakan Namu.
          </p>
        ) : (
          <ol aria-label="Status pesanan" className="grid grid-cols-2 gap-2 md:grid-cols-4">
            {steps.map((s, i) => {
              const isDone = i < done;
              const isCurrent = i === done;
              return (
                <li key={s.label} aria-current={isCurrent ? 'step' : undefined} className="flex flex-col gap-1.5">
                  <span aria-hidden="true" className={`h-1.5 rounded-full ${isDone ? 'bg-nm-ink' : isCurrent ? 'bg-nm-orange' : 'bg-nm-line'}`} />
                  <strong className="text-[14px]">
                    {s.label}
                    <span className="sr-only">{isDone ? ' (selesai)' : isCurrent ? ' (berikutnya)' : ''}</span>
                  </strong>
                  <span className="text-[13px] text-nm-muted">{s.note}</span>
                </li>
              );
            })}
          </ol>
        )}

        {b.status === 'Pending' && (
          <Link
            href={`/bayar/${b.booking_code}`}
            className="btn btn-primary flex min-h-14 items-center justify-center rounded-[18px] bg-nm-orange font-display text-[14px] text-nm-ink no-underline"
          >
            Lanjut bayar
          </Link>
        )}

        <div className="grid grid-cols-1 gap-3.5 border-t border-[#ECE6DE] pt-4 md:grid-cols-2">
          <div className="flex flex-col gap-2 rounded-2xl bg-nm-beton p-4">
            <span className="text-[13px] font-bold text-nm-muted">Rincian harga</span>
            {r.night_rates.map((n) => (
              <div key={n.night} className="flex justify-between gap-2.5 text-[15px]">
                <span>{dateShort(n.night)}</span>
                <span>{rupiah(n.rate)}</span>
              </div>
            ))}
            <div className="flex justify-between gap-2.5 border-t border-nm-line pt-2">
              <strong>{Number(r.balance_due) === 0 ? 'Total dibayar' : 'Total'}</strong>
              <strong>{rupiah(r.room_total)}</strong>
            </div>
          </div>
          <div className="flex flex-col gap-2 rounded-2xl bg-nm-beton p-4">
            <span className="text-[13px] font-bold text-nm-muted">Nomor kamar</span>
            <strong className="text-[15px]">{r.room.room_name ?? 'Diberikan resepsionis saat check-in'}</strong>
            <span className="mt-1 text-[13px] font-bold text-nm-muted">Sarapan</span>
            <strong className="text-[15px]">Termasuk untuk {b.guests} orang</strong>
          </div>
        </div>

        {open ? (
          <NoteEditor arrival={b.arrival_time} request={b.special_request} />
        ) : (
          b.special_request && (
            <div className="rounded-2xl border-[1.5px] border-dashed border-nm-line px-4 py-3.5">
              <span className="text-[13px] font-bold text-nm-muted">Catatanmu untuk resepsionis</span>
              <p className="text-[15px]">{b.special_request}</p>
            </div>
          )
        )}

        <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-[#ECE6DE] pt-3.5">
          <div className="flex flex-wrap gap-2.5">
            <a
              href={waLink(`Halo Namu, saya mau tanya pesanan ${b.booking_code}.`)}
              className="btn inline-flex min-h-[46px] items-center gap-2 rounded-xl border-[1.5px] border-nm-line px-4 font-semibold text-nm-ink no-underline"
            >
              <WhatsAppIcon size={18} />
              Chat resepsionis
            </a>
            {canDownload && (
              <a
                href={`/api/receipt/${b.booking_code}`}
                className="btn inline-flex min-h-[46px] items-center rounded-xl bg-nm-ink px-4 font-semibold text-white no-underline"
              >
                Unduh bukti (PDF)
              </a>
            )}
          </div>
          {open && <CancelBooking summary={`${b.type_name}, ${stayRange(b.check_in, b.check_out)} (${b.booking_code})`} />}
        </div>
      </div>
    </article>
  );
}

// ---------------------------------------------------------------- Ulasan

function ReviewBox({ booking: b, review }: { booking: ReservationView; review: { rating: number; comment: string } | null }) {
  return (
    <div className="flex flex-col gap-2 rounded-[26px] bg-white p-[22px] text-nm-muted">
      <strong className="text-nm-ink">Ulasan</strong>
      {b.status === 'CheckedOut' ? (
        review ? (
          <>
            <span role="img" aria-label={`Rating ${review.rating} dari 5`} className="flex gap-1">
              {[1, 2, 3, 4, 5].map((n) => (
                <StarIcon key={n} size={22} className={n <= review.rating ? 'text-nm-orange' : 'text-nm-line'} />
              ))}
            </span>
            <p className="text-[15px] text-nm-ink">{review.comment}</p>
            <span className="text-[14px]">Terima kasih sudah menulis ulasan.</span>
          </>
        ) : (
          <ReviewForm />
        )
      ) : b.status === 'Cancelled' ? (
        <span className="text-[15px]">Ulasan hanya untuk pesanan yang sudah menginap.</span>
      ) : (
        <>
          <span className="text-[15px]">Form ulasan terbuka setelah kamu check-out hari {weekday(b.check_out)}.</span>
          <span aria-hidden="true" className="flex gap-1">
            {[1, 2, 3, 4, 5].map((n) => (
              <StarIcon key={n} size={22} className="text-nm-line" />
            ))}
          </span>
        </>
      )}
    </div>
  );
}
