import Image from 'next/image';
import Link from 'next/link';
import { ForwardIcon, CloseIcon } from './icons';
import { rupiah, slugOf, stayRange } from '@/lib/format';
import type { Alternative } from '@/lib/rooms';
import { stayQuery } from '@/lib/stay';

const nightsOf = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000);

/**
 * "Kamarnya baru saja habis" (S-Unavailable). Dua pilihan dari nm_alternatives:
 * tipe lain di tanggal sama dan/atau tipe sama di tanggal digeser.
 */
export function UnavailableState({
  typeName,
  checkIn,
  checkOut,
  guests,
  alternatives,
  beds,
  photo,
  closeHref,
}: {
  typeName: string;
  checkIn: string;
  checkOut: string;
  guests: number;
  alternatives: Alternative[];
  beds: Record<string, string>;
  photo: string;
  closeHref: string;
}) {
  return (
    <div className="relative flex min-h-[calc(100dvh-80px)] items-center justify-center overflow-hidden bg-nm-ink px-4 py-10 text-white">
      <Image src={photo} alt="" fill sizes="100vw" className="scale-110 object-cover blur-[14px]" />
      <div aria-hidden="true" className="absolute inset-0 bg-nm-ink/55" />

      <section
        aria-labelledby="habis-title"
        aria-describedby="habis-desc"
        className="glass-panel-dark relative flex w-full max-w-[560px] flex-col gap-[22px] rounded-[32px] p-5 [--glass-tint:0.78] md:p-7"
      >
        <div className="flex items-start gap-3.5">
          <span aria-hidden="true" className="hidden size-12 shrink-0 items-center justify-center rounded-2xl bg-nm-orange/20 text-nm-orange md:flex">
            <CloseIcon size={22} />
          </span>
          <div className="flex min-w-0 flex-1 flex-col gap-1.5 pt-0.5">
            <h1 id="habis-title" className="font-display text-[22px] leading-[1.1] md:text-[24px]">
              Kamarnya baru saja habis
            </h1>
            <p id="habis-desc" className="text-[15px] text-white/80">
              Tamu lain memesan kamar {typeName} yang terakhir sebelum kamu. Kamu belum ditagih apa pun.
            </p>
          </div>
          <Link
            href={closeHref}
            aria-label="Tutup"
            className="flex size-11 shrink-0 items-center justify-center rounded-full border border-white/30 bg-white/10 text-white"
          >
            <CloseIcon size={16} />
          </Link>
        </div>

        <div className="flex items-center justify-between gap-3 rounded-2xl border border-dashed border-white/20 bg-white/5 px-4 py-3 text-[14px]">
          <span className="flex flex-col leading-[1.35]">
            <span className="text-white/65">Pilihanmu tadi</span>
            <strong className="line-through decoration-white/50">
              {typeName}, {stayRange(checkIn, checkOut)}
            </strong>
          </span>
          <span className="shrink-0 rounded-full bg-white/10 px-2.5 py-1 text-[13px] font-bold">Penuh</span>
        </div>

        <div className="flex flex-col gap-2.5">
          <span className="text-[13px] font-bold tracking-[0.04em] text-white/65 uppercase">
            {alternatives.length ? 'Masih kosong' : 'Belum ada pilihan di sekitar tanggal ini'}
          </span>
          {alternatives.map((a) => {
            const sameDate = a.shift_days === 0;
            return (
              <Link
                key={`${a.type_id}-${a.check_in}`}
                href={`/pesan?${stayQuery({ checkIn: a.check_in, checkOut: a.check_out, guests }, { type: slugOf(a.type_name) })}`}
                className="btn grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-4 rounded-[20px] border border-white/20 bg-white/10 px-[18px] py-4 text-white no-underline"
              >
                <span className="flex min-w-0 flex-col gap-1">
                  <span className="flex flex-wrap items-center gap-2">
                    <strong className="text-[17px]">{a.type_name}</strong>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-extrabold ${
                        sameDate ? 'bg-nm-orange text-nm-ink' : 'bg-white/20 text-white'
                      }`}
                    >
                      {sameDate ? 'Tanggal sama' : `Geser ${Math.abs(a.shift_days)} hari`}
                    </span>
                  </span>
                  <span className="text-[14px] text-white/75">
                    {stayRange(a.check_in, a.check_out)}
                    {beds[a.type_name] ? `, ${beds[a.type_name]}` : ''}
                  </span>
                </span>
                <span className="flex flex-col items-end leading-tight">
                  <strong className="text-[17px]">{rupiah(a.stay_total)}</strong>
                  <span className="text-[12px] text-white/65">{nightsOf(a.check_in, a.check_out)} malam</span>
                </span>
                <ForwardIcon size={18} />
              </Link>
            );
          })}
        </div>

        <Link
          href={`/kamar?${stayQuery({ checkIn, checkOut, guests })}`}
          className="btn flex min-h-[50px] items-center justify-center rounded-2xl border border-white/35 font-bold text-white no-underline"
        >
          Cari tanggal lain
        </Link>
      </section>
    </div>
  );
}
