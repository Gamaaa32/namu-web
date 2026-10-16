// Format angka dan tanggal untuk UI (docs/DESIGN.md). Zona bisnis: Asia/Jakarta.
const TZ = 'Asia/Jakarta';

// DECIMAL dari pg datang sebagai string.
export const toNumber = (v: string | number | null | undefined) => Number(v ?? 0);

const idr = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 });

/** "Rp 840.000" */
export const rupiah = (v: string | number) => `Rp ${idr.format(toNumber(v))}`;

/** "Rp 840rb" untuk kartu di HP */
export const rupiahShort = (v: string | number) => {
  const n = toNumber(v);
  return n >= 1000 && n % 1000 === 0 ? `Rp ${idr.format(n / 1000)}rb` : rupiah(n);
};

// DATE ("YYYY-MM-DD") dibaca sebagai tengah malam WIB; timestamp dipakai apa adanya.
const toDate = (v: string | Date) =>
  v instanceof Date ? v : /^\d{4}-\d{2}-\d{2}$/.test(v) ? new Date(`${v}T00:00:00+07:00`) : new Date(v);

const fmt = (opts: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('id-ID', { timeZone: TZ, ...opts });
const shortDate = fmt({ weekday: 'short', day: 'numeric', month: 'short' });
const longDate = fmt({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const dayOnly = fmt({ weekday: 'short', day: 'numeric' });
const monthShort = fmt({ month: 'short' });
const clock = fmt({ hour: '2-digit', minute: '2-digit', hour12: false });

/** "Sab, 17 Okt" */
export const dateShort = (v: string | Date) => shortDate.format(toDate(v));

/** "Sabtu, 17 Oktober 2026" */
export const dateLong = (v: string | Date) => longDate.format(toDate(v));

/** "14.00" */
export const time = (v: string | Date) => clock.format(toDate(v)).replace(':', '.');

/** "Sab 17 sampai Sen 19 Okt", atau "Sab 31 Okt sampai Sen 2 Nov" kalau beda bulan */
export function stayRange(checkIn: string | Date, checkOut: string | Date) {
  const a = toDate(checkIn);
  const b = toDate(checkOut);
  const day = (d: Date) => dayOnly.format(d).replace(',', '');
  const sameMonth = monthShort.format(a) === monthShort.format(b);
  return sameMonth
    ? `${day(a)} sampai ${day(b)} ${monthShort.format(b)}`
    : `${day(a)} ${monthShort.format(a)} sampai ${day(b)} ${monthShort.format(b)}`;
}

const weekdayLong = fmt({ weekday: 'long' });
const dayMonthLong = fmt({ weekday: 'long', day: 'numeric', month: 'long' });
const monthYear = fmt({ month: 'short', year: 'numeric' });

/** "Jumat" */
export const weekday = (v: string | Date) => weekdayLong.format(toDate(v));

/** "Jumat 16 Oktober" */
export const dayMonth = (v: string | Date) => dayMonthLong.format(toDate(v)).replace(',', '');

/** "Okt 2026" */
export const monthOf = (v: string | Date) => monthYear.format(toDate(v));

/** Tanggal "YYYY-MM-DD" di WIB, untuk parameter DATE ke database. */
export const isoDate = (v: Date) => new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(v);

/** "2026-10-16" + 1 → "2026-10-17" */
export function addDays(iso: string, n: number) {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** "Namu 21 King" → "namu-21-king" (slug di /kamar/[slug]). */
export const slugOf = (typeName: string) => typeName.toLowerCase().trim().replace(/\s+/g, '-');

const shortDateYear = fmt({ weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });

/** "Sab, 17 Okt 2026" */
export const dateShortYear = (v: string | Date) => shortDateYear.format(toDate(v));

/** "081234567890" → "0812 3456 7890" */
export const phone = (v: string) => v.replace(/\D/g, '').replace(/(\d{4})(?=\d)/g, '$1 ');
