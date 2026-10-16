import Link from 'next/link';
import { Suspense } from 'react';
import { CheckIcon, ClockIcon, ExternalIcon } from '@/components/icons';
import { Countdown, DemoPayButton, PaymentPoller } from '@/components/payment-live';
import { PhotoFill } from '@/components/photo';
import { SiteHeader } from '@/components/site-header';
import { getBookingCookie } from '@/lib/booking-cookie';
import { q } from '@/lib/db';
import { dateShort, rupiah, stayRange, time, weekday } from '@/lib/format';
import { MAPS_URL, TIKET_URL, TRAVELOKA_URL } from '@/lib/links';
import { now } from '@/lib/now';
import { PHOTOS } from '@/lib/photos';
import { lookupBooking, type ReservationView } from '@/lib/reservations';

export const metadata = { title: 'Pembayaran · Namu Guesthouse' };

type Params = Promise<{ code: string }>;

const panel = 'glass-panel-dark w-full rounded-[36px] text-white';

export default function PaymentPage({ params }: { params: Params }) {
  return (
    <div className="relative min-h-dvh overflow-hidden bg-nm-ink">
      <PhotoFill src={PHOTOS.hero} sizes="100vw" />
      <div aria-hidden="true" className="absolute inset-0 bg-nm-ink/60" />
      <SiteHeader />
      <main className="relative flex justify-center px-4 pt-2 pb-16 md:px-6 md:pt-6">
        <Suspense fallback={<p className="text-white/80">Mengecek pembayaran…</p>}>
          <Payment params={params} />
        </Suspense>
      </main>
    </div>
  );
}

async function Payment({ params }: { params: Params }) {
  const code = (await params).code.toUpperCase();
  const cookie = await getBookingCookie();
  const t = await now();

  // Akses butuh kode + email; email ada di cookie httpOnly setelah checkout.
  let booking: ReservationView | null = null;
  if (cookie && cookie.code.toUpperCase() === code) {
    await q('SELECT nm_expire_pending($1)', [t]);
    booking = await lookupBooking(code, cookie.email);
  }

  if (!booking) {
    return (
      <section className={`${panel} flex max-w-[640px] flex-col gap-4 p-7`}>
        <h1 className="font-display text-[32px]">Buka lewat Cek pesanan</h1>
        <p className="text-white/85">
          Halaman ini hanya bisa dibuka dari perangkat yang dipakai memesan. Masukkan kode booking dan email di Cek pesanan
          untuk melihat status pembayaranmu.
        </p>
        <Link href="/pesanan" className="btn self-start rounded-2xl border border-white/40 px-5 py-3 font-bold text-white no-underline">
          Cek pesanan
        </Link>
      </section>
    );
  }

  if (booking.status === 'Pending') return <Waiting booking={booking} now={t} method={cookie?.method ?? 'QRIS'} />;
  if (booking.status === 'Cancelled') return <Cancelled booking={booking} />;
  return <Paid booking={booking} />;
}

// ---------------------------------------------------------------- Menunggu bayar

function Waiting({ booking, now, method }: { booking: ReservationView; now: Date; method: 'QRIS' | 'Transfer' }) {
  const seconds = booking.expires_at ? (new Date(booking.expires_at).getTime() - now.getTime()) / 1000 : 0;
  const qris = method === 'QRIS';
  return (
    <section aria-labelledby="pay-title" className={`${panel} flex max-w-[920px] flex-wrap gap-[18px] p-4 md:p-7`}>
      <PaymentPoller />
      <div className="flex flex-[1_1_320px] flex-col items-center gap-3.5 rounded-[26px] bg-white p-[22px] text-nm-ink">
        <span className="font-extrabold tracking-[0.04em]">{qris ? 'QRIS' : 'Virtual account'}</span>
        <div
          role="img"
          aria-label={qris ? 'Kode QR pembayaran' : 'Nomor virtual account'}
          className="flex size-[250px] max-w-full items-center justify-center rounded-2xl border-2 border-dashed border-nm-line p-[18px] text-center font-bold text-nm-muted"
        >
          {qris ? '[QRIS DARI PAYMENT GATEWAY]' : '[NOMOR VA DARI PAYMENT GATEWAY]'}
        </div>
        <span className="text-[14px] text-nm-muted">{qris ? 'NMID [NOMOR MERCHANT NAMU]' : 'BCA, BNI, BRI, Mandiri'}</span>
      </div>

      <div className="flex flex-[1_1_360px] flex-col gap-4">
        <h1 id="pay-title" className="font-display text-[32px] leading-[0.92] md:text-[40px]">
          {qris ? 'Scan untuk bayar' : 'Transfer untuk bayar'}
        </h1>
        <div className="flex flex-col">
          <span className="text-[14px] text-white/80">Total</span>
          <strong className="font-display text-[38px] leading-[1.1] text-nm-orange normal-case">{rupiah(booking.room_total)}</strong>
        </div>
        <div role="timer" aria-live="off" className="flex items-center gap-3 rounded-[18px] bg-white/10 px-4 py-3.5">
          <ClockIcon size={22} className="shrink-0 text-nm-orange" />
          <span className="flex flex-col leading-[1.3]">
            <Countdown seconds={seconds} />
            <span className="text-[14px] text-white/80">
              {booking.type_name} ditahan untukmu sampai {booking.expires_at ? time(booking.expires_at) : '-'}
            </span>
          </span>
        </div>
        <ol className="flex list-decimal flex-col gap-1.5 pl-5 text-[15px] text-white/90">
          {qris ? (
            <>
              <li>Buka aplikasi e-wallet atau mobile banking.</li>
              <li>Pilih Scan QRIS, arahkan ke kode di samping.</li>
            </>
          ) : (
            <>
              <li>Buka mobile banking atau ATM.</li>
              <li>Pilih transfer ke virtual account, masukkan nomor di samping.</li>
            </>
          )}
          <li>Halaman ini otomatis berubah setelah pembayaran masuk.</li>
        </ol>
        <p className="text-[14px] text-white/75">
          Kode booking <span className="booking-code text-white">{booking.booking_code}</span>. Simpan untuk cek pesanan.
        </p>
        {process.env.DEMO_MODE === 'true' && <DemoPayButton code={booking.booking_code} />}
      </div>
    </section>
  );
}

// ---------------------------------------------------------------- Lunas

function Paid({ booking }: { booking: ReservationView }) {
  const firstName = booking.full_name.split(' ')[0];
  const boxes = [
    ['Kamar', booking.type_name],
    ['Check-in', `${dateShort(booking.check_in)}, 14.00`],
    ['Check-out', `${dateShort(booking.check_out)}, 12.00`],
    ['Bawa saat datang', 'KTP dan Rp 50.000'],
  ];
  const ota = 'glass-chip inline-flex min-h-12 items-center gap-2 rounded-full px-[18px] text-[15px] font-bold text-white no-underline';
  return (
    <section aria-labelledby="ok-title" className={`${panel} flex max-w-[760px] flex-col gap-[22px] p-5 md:p-9`}>
      <span aria-hidden="true" className="flex size-16 items-center justify-center rounded-full bg-nm-orange text-nm-ink">
        <CheckIcon size={30} />
      </span>
      <h1 id="ok-title" className="font-display text-[34px] md:text-[50px]">
        Sampai jumpa {weekday(booking.check_in)}, {firstName}
      </h1>
      <p className="text-white/90">
        Pembayaran {rupiah(booking.room_paid)} diterima untuk {stayRange(booking.check_in, booking.check_out)}. Simpan kode
        booking di bawah; detail pesanan bisa dilihat lagi kapan saja di Cek pesanan.
      </p>
      <div className="flex flex-wrap items-center gap-4 rounded-[22px] bg-white/10 px-5 py-[18px]">
        <span className="flex flex-col">
          <span className="text-[14px] text-white/80">Kode booking</span>
          <strong className="booking-code text-[36px] text-nm-orange">{booking.booking_code}</strong>
        </span>
        <span className="flex-[1_1_260px] text-[15px] text-white/85">
          Sebutkan kode ini saat check-in. Nomor kamar diberikan resepsionis saat kamu tiba.
        </span>
      </div>
      <dl className="grid grid-cols-[repeat(auto-fit,minmax(160px,1fr))] gap-3">
        {boxes.map(([k, v]) => (
          <div key={k} className="rounded-[18px] bg-white/10 px-4 py-3.5">
            <dt className="text-[13px] text-white/75">{k}</dt>
            <dd className="font-bold">{v}</dd>
          </div>
        ))}
      </dl>
      <div className="flex flex-wrap gap-2.5">
        <Link
          href="/pesanan"
          className="btn btn-primary flex min-h-14 flex-[1_1_200px] items-center justify-center rounded-[18px] bg-nm-orange font-display text-[14px] text-nm-ink no-underline"
        >
          Lihat pesanan
        </Link>
        <a
          href={MAPS_URL}
          target="_blank"
          rel="noopener"
          className="btn flex min-h-14 flex-[1_1_160px] items-center justify-center gap-2 rounded-[18px] border border-white/40 font-bold text-white no-underline"
        >
          Arah ke Namu<span className="sr-only"> (tab baru)</span>
        </a>
        <a
          href={`/api/receipt/${booking.booking_code}`}
          className="btn flex min-h-14 flex-[1_1_160px] items-center justify-center gap-2 rounded-[18px] border border-white/40 font-bold text-white no-underline"
        >
          Unduh bukti (PDF)
        </a>
      </div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2.5 border-t border-white/15 pt-[18px]">
        <span className="flex flex-[1_1_220px] flex-col leading-[1.35]">
          <strong className="text-[15px]">Namu juga ada di aplikasi travel</strong>
          <span className="text-[13px] text-white/70">Cek ulasan tamu lain di sana. Pesananmu tetap lewat Namu.</span>
        </span>
        <a href={TRAVELOKA_URL} target="_blank" rel="noopener" className={ota}>
          Traveloka <ExternalIcon size={16} />
          <span className="sr-only"> (tab baru)</span>
        </a>
        <a href={TIKET_URL} target="_blank" rel="noopener" className={ota}>
          tiket.com <ExternalIcon size={16} />
          <span className="sr-only"> (tab baru)</span>
        </a>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------- Kedaluwarsa / dibatalkan

function Cancelled({ booking }: { booking: ReservationView }) {
  // nm_expire_pending membatalkan tanpa menghapus expires_at; batal oleh staf mengosongkannya.
  const expired = booking.expires_at !== null;
  return (
    <section className={`${panel} flex max-w-[640px] flex-col gap-4 p-7`}>
      <h1 className="font-display text-[32px] md:text-[40px]">{expired ? 'Waktu bayar habis' : 'Pesanan dibatalkan'}</h1>
      <p className="text-white/85">
        {expired
          ? `Pembayaran untuk ${booking.type_name}, ${stayRange(booking.check_in, booking.check_out)} tidak masuk dalam 2 jam, jadi kamarnya kami lepas. Kamu tidak ditagih apa pun.`
          : 'Pesanan ini sudah dibatalkan. Kalau ada pertanyaan, hubungi resepsionis.'}
      </p>
      <Link
        href={`/kamar?in=${booking.check_in}&out=${booking.check_out}&tamu=${booking.guests}`}
        className="btn btn-primary flex min-h-14 items-center justify-center rounded-[18px] bg-nm-orange font-display text-[14px] text-nm-ink no-underline"
      >
        Cari kamar lagi
      </Link>
    </section>
  );
}
