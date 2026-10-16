import 'server-only';
import { q } from './db';

export type Availability = {
  type_id: number;
  type_name: string;
  bed_config: string;
  max_guests: number;
  size_m2: number;
  rooms_total: number;
  rooms_free: number;
  stay_total: string;
  base_rate: string;
  weekend_rate: string;
};

export type RoomType = {
  type_id: number;
  type_name: string;
  bed_config: string;
  max_guests: number;
  size_m2: number;
  base_rate: string;
  weekend_rate: string;
  description: string;
  room_count: number;
};

export type PublicReview = {
  rating: number;
  comment: string;
  display_name: string;
  city: string | null;
  type_name: string;
  stayed_on: string;
};

/** "Namu 21 King" → "namu-21-king" (slug di /kamar/[slug]). */
export const slugOf = (typeName: string) => typeName.toLowerCase().trim().replace(/\s+/g, '-');

/** Ketersediaan per tipe. Pesanan Pending yang lewat batas bayar dibatalkan dulu supaya tidak memblok kamar. */
export async function getAvailability(now: Date, checkIn: string, checkOut: string, guests: number) {
  await q('SELECT nm_expire_pending($1)', [now]);
  return q<Availability>('SELECT * FROM nm_availability($1, $2, $3)', [checkIn, checkOut, guests]);
}

/** Tiga tipe kamar + jumlah kamar fisiknya. */
export function getRoomTypes() {
  return q<RoomType>(
    `SELECT rt.type_id, rt.type_name, rt.bed_config, rt.max_guests, rt.size_m2,
            rt.base_rate, rt.weekend_rate, rt.description, COUNT(r.room_id)::int AS room_count
       FROM room_type rt
       LEFT JOIN room r ON r.type_id = rt.type_id
      GROUP BY rt.type_id
      ORDER BY rt.type_id`,
  );
}

export function getPublicReviews(limit: number) {
  return q<PublicReview>('SELECT * FROM nm_public_reviews($1)', [limit]);
}

export async function getRoomTypeBySlug(slug: string) {
  const types = await getRoomTypes();
  return types.find((t) => slugOf(t.type_name) === slug) ?? null;
}

export type CalendarNight = { night: string; rooms_free: number; rooms_total: number; nightly_rate: string };

/** Sisa kamar dan harga per malam untuk satu tipe. */
export function getTypeCalendar(typeId: number, from: string, days: number) {
  return q<CalendarNight>('SELECT * FROM nm_type_calendar($1, $2, $3)', [typeId, from, days]);
}

export type NightRate = { night: string; rate: string; label: string };

/** Rincian harga per malam (label: Biasa, Akhir pekan, atau nama harga khusus). */
export function getNightBreakdown(typeId: number, checkIn: string, checkOut: string) {
  return q<NightRate>('SELECT * FROM nm_night_breakdown($1, $2, $3)', [typeId, checkIn, checkOut]);
}

export type Alternative = {
  type_id: number;
  type_name: string;
  check_in: string;
  check_out: string;
  shift_days: number;
  stay_total: string;
};

/** Pilihan kalau tipe ini penuh: tipe lain di tanggal sama (shift 0) dan/atau tipe sama di tanggal digeser. */
export function getAlternatives(typeId: number, checkIn: string, checkOut: string, guests: number, now: Date) {
  return q<Alternative>('SELECT * FROM nm_alternatives($1, $2, $3, $4, $5)', [typeId, checkIn, checkOut, guests, now]);
}

export type Amenity = { amenity_name: string; icon: string };

export function getAmenities(typeId: number) {
  return q<Amenity>(
    `SELECT a.amenity_name, a.icon
       FROM room_type_amenity rta JOIN amenity a USING (amenity_id)
      WHERE rta.type_id = $1
      ORDER BY a.amenity_id`,
    [typeId],
  );
}

export type RateOverride = { label: string; date_from: string; date_to: string; nightly_rate: string };

/** Harga khusus yang belum lewat. */
export function getUpcomingOverrides(typeId: number, today: string) {
  return q<RateOverride>(
    `SELECT label, date_from, date_to, nightly_rate FROM rate_override
      WHERE type_id = $1 AND date_to >= $2 ORDER BY date_from`,
    [typeId, today],
  );
}
