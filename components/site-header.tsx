import { Suspense } from 'react';
import { AccountMenu } from './account-menu';
import { StarIcon, WhatsAppIcon } from './icons';
import { Logo } from './logo';
import { MainMenu } from './site-nav';
import { GOOGLE_RATING, TIKET_URL, TRAVELOKA_URL, waLink } from '@/lib/links';

const otaClass = 'inline-flex min-h-11 items-center rounded-full px-3 text-[14px] font-semibold whitespace-nowrap text-white/[0.88] no-underline';

/**
 * Navbar tamu. variant "glass" dipasang di dalam hero foto; "solid" = bar gelap
 * (Detail kamar, Checkout). Kapsul WhatsApp + OTA hanya di Beranda (withLinks). Paling kanan: Masuk / profil tamu.
 */
export function SiteHeader({
  variant = 'glass',
  withLinks = false,
  current,
}: {
  variant?: 'glass' | 'solid';
  withLinks?: boolean;
  /** href menu yang aktif, misalnya "/kamar" */
  current?: string;
}) {
  return (
    <header className={`relative px-4 py-[18px] text-white md:px-6 ${variant === 'solid' ? 'bg-nm-ink' : ''}`}>
      <div className="mx-auto flex max-w-[1200px] flex-wrap items-center gap-x-6 gap-y-3">
        <div className="flex flex-1 basis-0">
          <Logo />
        </div>
        <MainMenu glass={variant === 'glass'} current={current} />
        <div className="flex flex-1 basis-0 items-center justify-end gap-2">
          {withLinks && (
            <span className="glass-chip inline-flex items-center gap-1.5 rounded-full px-3 py-[7px] text-[13px] font-bold whitespace-nowrap md:hidden">
              <StarIcon size={14} className="text-nm-orange" />
              {GOOGLE_RATING.score} Google
            </span>
          )}
          {withLinks && (
            <div className="glass-chip hidden items-center gap-0.5 rounded-full p-1 md:inline-flex">
              <a
                href={waLink()}
                aria-label="Tanya via WhatsApp"
                title="Tanya via WhatsApp"
                className="inline-flex size-11 items-center justify-center rounded-full bg-white/[0.16] text-white"
              >
                <WhatsAppIcon size={19} />
              </a>
              <span aria-hidden="true" className="mx-1 h-[22px] w-px bg-white/25" />
              <a href={TRAVELOKA_URL} target="_blank" rel="noopener" title="Lihat Namu di Traveloka" className={otaClass}>
                Traveloka<span className="sr-only"> (tab baru)</span>
              </a>
              <a href={TIKET_URL} target="_blank" rel="noopener" title="Lihat Namu di tiket.com" className={otaClass}>
                tiket.com<span className="sr-only"> (tab baru)</span>
              </a>
            </div>
          )}
          <Suspense fallback={<span aria-hidden="true" className="h-11 w-[84px]" />}>
            <AccountMenu glass={variant === 'glass'} />
          </Suspense>
        </div>
      </div>
    </header>
  );
}
