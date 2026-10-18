import 'server-only';
import { q } from './db';
import type { ReservationView } from './reservations';

// Query panel staf. Angka dan status dari fungsi/view database, tidak dihitung ulang di JS.

export type Dashboard = {
  rooms_total: number;
  occupied_tonight: number;
  arrivals: number;
  departures: number;
  pending_count: number;
  pending_amount: string;
  next_expiry: Date | null;
  paid_this_month: string;
};

export async function getDashboard(now: Date) {
  const [d] = await q<Dashboard>('SELECT * FROM nm_dashboard($1)', [now]);
  return d;
}

/** Kamar yang kosong malam ini (nm_room_free). */
export function getFreeRoomsTonight(today: string) {
  return q<{ room_name: string; type_name: string }>(
    `SELECT rm.room_name, rt.type_name
       FROM room rm JOIN room_type rt USING (type_id)
      WHERE nm_room_free(rm.room_id, $1::date, $1::date + 1)
      ORDER BY rm.room_name`,
    [today],
  );
}

/** Tamu yang tiba atau pulang hari ini, termasuk yang sudah diproses (untuk label "Sudah check-in"). */
export function getMovements(today: string) {
  return q<ReservationView & { kind: 'Tiba' | 'Pulang' }>(
    `SELECT v.*, CASE WHEN v.check_out = $1 THEN 'Pulang' ELSE 'Tiba' END AS kind
       FROM v_reservation v
      WHERE (v.check_in = $1 AND v.status IN ('Confirmed', 'CheckedIn'))
         OR (v.check_out = $1 AND v.status IN ('CheckedIn', 'CheckedOut'))
      ORDER BY (v.check_out = $1) DESC, v.arrival_time NULLS LAST, v.full_name`,
    [today],
  );
}

/** Pesanan yang masih menunggu bayar dan belum lewat batas. */
export function getPendingReservations(now: Date) {
  return q<ReservationView>(
    `SELECT * FROM v_reservation WHERE status = 'Pending' AND expires_at > $1 ORDER BY check_in, expires_at`,
    [now],
  );
}

/** Kamar yang masih dibersihkan + tamu yang akan masuk kamar itu hari ini. */
export function getRoomsToClean(today: string) {
  return q<{ room_id: number; room_name: string; full_name: string | null; arrival_time: string | null }>(
    `SELECT rm.room_id, rm.room_name, v.full_name, v.arrival_time
       FROM room rm
       LEFT JOIN v_reservation v ON v.room_id = rm.room_id AND v.check_in = $1 AND v.status = 'Confirmed'
      WHERE rm.housekeeping = 'Dibersihkan'
      ORDER BY rm.room_name`,
    [today],
  );
}

export function getOccupancy(from: string, days: number) {
  return q<{ night: string; occupied: number; rooms_total: number }>('SELECT * FROM nm_occupancy($1, $2)', [from, days]);
}

export type CalendarBlock = {
  room_id: number;
  room_name: string;
  type_name: string;
  housekeeping: string;
  reservation_id: number | null;
  full_name: string | null;
  status: ReservationView['status'] | null;
  first_night: string | null;
  nights_in_window: number | null;
  starts_before: boolean | null;
  booking_code: string | null;
  check_in: string | null;
  expires_at: Date | null;
  arrival_time: string | null;
  guests: number | null;
};

/** nm_room_calendar + detail dari v_reservation (kode, batas bayar) untuk label blok. */
export function getRoomCalendar(from: string, days: number) {
  return q<CalendarBlock>(
    `SELECT c.*, v.booking_code, v.check_in, v.expires_at, v.arrival_time, v.guests
       FROM nm_room_calendar($1, $2) c
       LEFT JOIN v_reservation v ON v.reservation_id = c.reservation_id`,
    [from, days],
  );
}

export const RESERVATION_STATUSES = ['Pending', 'Confirmed', 'CheckedIn', 'CheckedOut', 'Cancelled'] as const;

/** Daftar reservasi untuk tabel admin: cari nama/email/kode, filter status. */
export function searchReservations(term: string, status: string | null) {
  return q<ReservationView>(
    `SELECT * FROM v_reservation
      WHERE ($1 = '' OR full_name ILIKE '%' || $1 || '%' OR email ILIKE '%' || $1 || '%' OR booking_code ILIKE '%' || $1 || '%')
        AND ($2::varchar IS NULL OR status = $2)
      ORDER BY check_in DESC, reservation_id DESC
      LIMIT 200`,
    [term, status],
  );
}

export async function getReservation(id: number) {
  const [r] = await q<ReservationView>('SELECT * FROM v_reservation WHERE reservation_id = $1', [id]);
  return r ?? null;
}

export function getPayments(id: number) {
  return q<{ kind: string; method: string; amount: string; paid_at: Date; gateway_ref: string | null }>(
    'SELECT kind, method, amount, paid_at, gateway_ref FROM payment WHERE reservation_id = $1 ORDER BY paid_at',
    [id],
  );
}

/** Kamar + tamu yang sedang menginap malam ini. */
export function getRoomsOverview(today: string) {
  return q<{ room_id: number; room_name: string; floor: number; type_name: string; housekeeping: string; guest: string | null }>(
    `SELECT rm.room_id, rm.room_name, rm.floor, rt.type_name, rm.housekeeping,
            (SELECT v.full_name FROM v_reservation v
              WHERE v.room_id = rm.room_id AND v.status = 'CheckedIn'
                AND $1::date >= v.check_in AND $1::date < v.check_out LIMIT 1) AS guest
       FROM room rm JOIN room_type rt USING (type_id)
      ORDER BY rm.room_id`,
    [today],
  );
}

export function getRateOverrides() {
  return q<{ override_id: number; type_name: string; label: string; date_from: string; date_to: string; nightly_rate: string }>(
    `SELECT o.override_id, rt.type_name, o.label, o.date_from, o.date_to, o.nightly_rate
       FROM rate_override o JOIN room_type rt USING (type_id)
      ORDER BY o.date_from, rt.type_id`,
  );
}
