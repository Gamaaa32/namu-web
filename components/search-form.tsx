import { addDays, dateShort } from '@/lib/format';

const DAYS_AHEAD = 60;

const field = 'flex flex-col px-3 py-2 text-[13px] text-white/75';
const select = 'mt-1 cursor-pointer border-0 bg-transparent p-0 text-[17px] font-semibold text-white';

/**
 * Form cari kamar di hero (kaca). GET ke /kamar?in=&out=&tamu=.
 * Batas 14 malam dan check-out setelah check-in dicek ulang di /kamar dan oleh database.
 */
export function SearchForm({
  today,
  checkIn,
  checkOut,
  guests = 2,
}: {
  today: string;
  checkIn: string;
  checkOut: string;
  guests?: number;
}) {
  const days = Array.from({ length: DAYS_AHEAD }, (_, i) => addDays(today, i));
  return (
    <form
      action="/kamar"
      className="glass-bar grid grid-cols-2 gap-1 rounded-3xl p-1.5 text-white md:grid-cols-[repeat(auto-fit,minmax(140px,1fr))] md:gap-1.5 md:rounded-[26px] md:p-2"
    >
      <label className={field}>
        Check-in
        <select name="in" defaultValue={checkIn} className={select}>
          {days.map((d) => (
            <option key={d} value={d} className="text-nm-ink">
              {dateShort(d)}
            </option>
          ))}
        </select>
      </label>
      <label className={`${field} border-l border-white/20`}>
        Check-out
        <select name="out" defaultValue={checkOut} className={select}>
          {days.map((d) => addDays(d, 1)).map((d) => (
            <option key={d} value={d} className="text-nm-ink">
              {dateShort(d)}
            </option>
          ))}
        </select>
      </label>
      <label className={`${field} col-span-2 border-t border-white/20 md:col-span-1 md:border-t-0 md:border-l`}>
        Tamu
        <select name="tamu" defaultValue={guests} className={select}>
          {[1, 2, 3, 4].map((n) => (
            <option key={n} value={n} className="text-nm-ink">
              {n} tamu
            </option>
          ))}
        </select>
      </label>
      <button
        type="submit"
        className="btn btn-primary col-span-2 min-h-14 cursor-pointer rounded-2xl border-0 bg-nm-orange font-display text-[15px] text-nm-ink md:col-span-1"
      >
        Cek kamar
      </button>
    </form>
  );
}
