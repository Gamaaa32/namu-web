import 'server-only';
import { q } from './db';
import type { ReservationStatus } from '@/components/status-chip';

/** Satu baris v_reservation (atribut turunan: nights, room_paid, balance_due, deposit_held). */
export type ReservationView = {
  reservation_id: number;
  booking_code: string;
  status: ReservationStatus;
  full_name: string;
  email: string;
  phone_number: string;
  city: string | null;
  room_name: string;
  type_id: number;
  type_name: string;
  bed_config: string;
  check_in: string;
  check_out: string;
  nights: number;
  guests: number;
  room_total: string;
  arrival_time: string | null;
  special_request: string | null;
  created_at: Date;
  expires_at: Date | null;
  room_paid: string;
  balance_due: string;
  deposit_held: string;
};

/** Kode booking + email harus cocok (nm_lookup_booking). */
export async function lookupBooking(code: string, email: string) {
  const [row] = await q<ReservationView>('SELECT * FROM nm_lookup_booking($1, $2)', [code, email]);
  return row ?? null;
}

/** JSON dari nm_receipt: dipakai halaman Cek pesanan dan PDF bukti. */
export type Receipt = {
  booking_code: string;
  status: ReservationView['status'];
  guest: { name: string; email: string; phone: string };
  room: { type_name: string; bed_config: string; size_m2: number; room_name: string | null };
  check_in: string;
  check_out: string;
  nights: number;
  guests: number;
  arrival_time: string | null;
  night_rates: { night: string; rate: number; label: string }[];
  room_total: number;
  room_paid: number;
  balance_due: number;
  payments: { kind: 'Kamar' | 'Deposit' | 'Refund'; method: string; amount: number; paid_at: string; gateway_ref: string | null }[] | null;
  created_at: string;
};

export async function getReceipt(code: string, email: string) {
  const [row] = await q<{ r: Receipt | null }>('SELECT nm_receipt($1, $2) AS r', [code, email]);
  return row?.r ?? null;
}

export async function getReview(reservationId: number) {
  const [row] = await q<{ rating: number; comment: string }>('SELECT rating, comment FROM review WHERE reservation_id = $1', [reservationId]);
  return row ?? null;
}

export type GuestBooking = Pick<ReservationView, 'booking_code' | 'status' | 'type_name' | 'check_in' | 'check_out' | 'nights' | 'guests'>;

/** Semua pesanan milik email akun tamu (terbaru dulu). Email sudah diverifikasi Firebase. */
export async function getGuestBookings(email: string) {
  return q<GuestBooking>(
    `SELECT booking_code, status, type_name, check_in, check_out, nights, guests
       FROM v_reservation WHERE lower(email) = lower($1)
      ORDER BY check_in DESC, created_at DESC LIMIT 20`,
    [email],
  );
}
