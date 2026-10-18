'use client';

import { addDays, dateShort } from '@/lib/format';
import { MAX_GUESTS } from '@/lib/stay';

const DAYS_AHEAD = 60;

/**
 * Form tanggal + tamu, GET ke `action` (?in=&out=&tamu=).
 * glass: di hero foto, dengan tombol oranye. dark: panel ringkasan detail kamar,
 * terkirim otomatis saat pilihan berubah (tombol kirim tetap ada untuk pembaca layar).
 * Batas malam dan tanggal dicek ulang di server (lib/stay.ts) dan oleh database.
 */
export function SearchForm({
  today,
  checkIn,
  checkOut,
  guests = 2,
  maxGuests = MAX_GUESTS,
  action = '/kamar',
  submitLabel = 'Cek kamar',
  variant = 'glass',
  hidden = {},
  className = '',
}: {
  today: string;
  checkIn: string;
  checkOut: string;
  guests?: number;
  maxGuests?: number;
  action?: string;
  submitLabel?: string;
  variant?: 'glass' | 'dark';
  hidden?: Record<string, string>;
  className?: string;
}) {
  const days = Array.from({ length: DAYS_AHEAD }, (_, i) => addDays(today, i));
  const dark = variant === 'dark';
  const field = dark ? 'flex flex-col px-3.5 py-2 text-[13px] text-white/70' : 'flex flex-col px-3 py-1.5 text-[13px] text-white/75';
  const select = `min-h-11 cursor-pointer border-0 bg-transparent p-0 text-[17px] text-white ${dark ? 'font-bold' : 'font-semibold'}`;

  return (
    <form
      action={action}
      onChange={dark ? (e) => e.currentTarget.requestSubmit() : undefined}
      className={
        dark
          ? `grid grid-cols-2 overflow-hidden rounded-[18px] border border-white/20 text-white ${className}`
          : `glass-bar grid grid-cols-2 gap-1 rounded-3xl p-1.5 text-white md:grid-cols-[repeat(auto-fit,minmax(140px,1fr))] md:gap-1.5 md:rounded-[26px] md:p-2 ${className}`
      }
    >
      {Object.entries(hidden).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
      <label className={field}>
        Check-in
        <select name="in" defaultValue={checkIn} className={select}>
          {days.map((d) => (
            <option key={d} value={d} className="text-nm-ink">
              {dateShort(d)}
            </option>
          ))}
        </select>
        {dark && <span className="text-[12px]">Mulai 14.00</span>}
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
        {dark && <span className="text-[12px]">Paling lambat 12.00</span>}
      </label>
      <label className={`${field} col-span-2 border-t border-white/20 ${dark ? '' : 'md:col-span-1 md:border-t-0 md:border-l'}`}>
        Tamu
        <select name="tamu" defaultValue={guests} className={select}>
          {Array.from({ length: maxGuests }, (_, i) => i + 1).map((n) => (
            <option key={n} value={n} className="text-nm-ink">
              {n} tamu
            </option>
          ))}
        </select>
      </label>
      <button
        type="submit"
        className={
          dark
            ? 'sr-only focus:not-sr-only focus:col-span-2 focus:m-2 focus:min-h-11 focus:rounded-xl focus:bg-white/10'
            : 'btn btn-primary col-span-2 min-h-14 cursor-pointer rounded-2xl border-0 bg-nm-orange font-display text-[15px] text-nm-ink md:col-span-1'
        }
      >
        {submitLabel}
      </button>
    </form>
  );
}
