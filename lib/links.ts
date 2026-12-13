// Link publik dari .env (NEXT_PUBLIC_*). Nomor WA resepsionis sudah dikonfirmasi Namu (Desember 2026).
const envWa = process.env.NEXT_PUBLIC_NAMU_WA?.trim();
export const NAMU_WA = envWa && !envWa.startsWith('[') ? envWa : '0877-4546-7071';

/** Link wa.me memakai format internasional: 0877… menjadi 62877…. */
export function waLink(text?: string) {
  const digits = NAMU_WA.replace(/\D/g, '').replace(/^0/, '62');
  const q = text ? `?text=${encodeURIComponent(text)}` : '';
  return `https://wa.me/${digits}${q}`;
}

export const MAPS_URL = process.env.NEXT_PUBLIC_MAPS_URL ?? 'https://maps.google.com/?q=Namu+Guesthouse+Malang';
export const TRAVELOKA_URL = process.env.NEXT_PUBLIC_TRAVELOKA_URL ?? '';
export const TIKET_URL = process.env.NEXT_PUBLIC_TIKET_URL ?? '';
// Rating Google statis (docs/OPEN-QUESTIONS.md #14). Perbarui manual.
export const GOOGLE_RATING = { score: '4,8', count: 577 };

export const INSTAGRAM_URL = process.env.NEXT_PUBLIC_INSTAGRAM_URL ?? 'https://www.instagram.com/namu.guesthouse/';
