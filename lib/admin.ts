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
