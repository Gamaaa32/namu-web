import 'server-only';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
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

/** URL foto di public/photos kalau file-nya sudah ada, selain itu null (tampilkan gradasi). */
export function photo(name: string): string | null {
  return existsSync(join(process.cwd(), 'public', 'photos', name)) ? `/photos/${name}` : null;
}
