import { addDays } from './format';

export const MAX_NIGHTS = 14; // sama dengan CHECK di tabel reservation
export const MAX_GUESTS = 4;

export type Stay = { checkIn: string; checkOut: string; guests: number; nights: number; error?: string };

const ISO = /^\d{4}-\d{2}-\d{2}$/;
const isDate = (v: unknown): v is string => typeof v === 'string' && ISO.test(v) && !Number.isNaN(Date.parse(v));
const nightsBetween = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000);

/**
 * Baca ?in=&out=&tamu= dari URL. Nilai yang tidak masuk akal diganti default
 * (besok sampai lusa, 2 tamu) dengan pesan. Database tetap memeriksa ulang saat memesan.
 */
export function parseStay(params: Record<string, string | string[] | undefined>, today: string, maxGuests = MAX_GUESTS): Stay {
  const { in: inRaw, out: outRaw, tamu } = params;
  const guestsRaw = Number(Array.isArray(tamu) ? tamu[0] : tamu ?? 2);
  const guests = Math.min(Number.isInteger(guestsRaw) && guestsRaw >= 1 ? guestsRaw : 2, maxGuests);

  // Tanggal tidak masuk akal → besok sampai lusa; jumlah tamu tetap yang diminta.
  const fallback = (error?: string): Stay => ({
    checkIn: addDays(today, 1),
    checkOut: addDays(today, 2),
    guests,
    nights: 1,
    error,
  });

  if (inRaw === undefined && outRaw === undefined) return fallback();
  if (!isDate(inRaw) || !isDate(outRaw)) return fallback('Tanggal tidak terbaca. Kami tampilkan besok sampai lusa.');
  if (inRaw < today) return fallback('Tanggal check-in sudah lewat. Kami tampilkan besok sampai lusa.');

  const nights = nightsBetween(inRaw, outRaw);
  if (nights < 1) return fallback('Check-out harus setelah check-in.');
  if (nights > MAX_NIGHTS) return fallback(`Maksimal ${MAX_NIGHTS} malam per pesanan.`);

  return { checkIn: inRaw, checkOut: outRaw, guests, nights };
}

/** Query string untuk link /kamar, /kamar/[slug], /pesan. */
export const stayQuery = (s: Pick<Stay, 'checkIn' | 'checkOut' | 'guests'>, extra: Record<string, string> = {}) =>
  new URLSearchParams({ ...extra, in: s.checkIn, out: s.checkOut, tamu: String(s.guests) }).toString();

/** Perkiraan jam tiba di form data tamu; value = jam awal untuk reservation.arrival_time. */
export const ARRIVALS = [
  { value: '14:00', label: '14.00 sampai 16.00' },
  { value: '16:00', label: '16.00 sampai 18.00' },
  { value: '18:00', label: '18.00 sampai 21.00' },
  { value: '21:00', label: 'Setelah 21.00' },
];
