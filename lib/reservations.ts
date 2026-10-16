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
