// Link publik dari .env (NEXT_PUBLIC_*). Nomor WA masih placeholder sampai Namu konfirmasi.
export const NAMU_WA = process.env.NEXT_PUBLIC_NAMU_WA ?? '[NOMOR WA NAMU]';

/** Link wa.me; kalau nomor belum diisi (masih [KURUNG SIKU]) tetap ke wa.me tanpa nomor. */
export function waLink(text?: string) {
  const digits = NAMU_WA.replace(/\D/g, '');
  const q = text ? `?text=${encodeURIComponent(text)}` : '';
  return `https://wa.me/${digits}${q}`;
}

export const MAPS_URL = process.env.NEXT_PUBLIC_MAPS_URL ?? 'https://maps.google.com/?q=Namu+Guesthouse+Malang';
export const TRAVELOKA_URL = process.env.NEXT_PUBLIC_TRAVELOKA_URL ?? '';
export const TIKET_URL = process.env.NEXT_PUBLIC_TIKET_URL ?? '';
// Rating Google statis (docs/OPEN-QUESTIONS.md #14). Perbarui manual.
export const GOOGLE_RATING = { score: '4,8', count: 577 };

export const INSTAGRAM_URL = process.env.NEXT_PUBLIC_INSTAGRAM_URL ?? 'https://www.instagram.com/namu.guesthouse/';
