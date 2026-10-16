'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { CloseIcon, WhatsAppIcon } from './icons';
import { waLink } from '@/lib/links';

function Avatar({ size = 42 }: { size?: number }) {
  return (
    <span
      aria-hidden="true"
      style={{ width: size, height: size }}
      className="relative flex shrink-0 items-center justify-center rounded-full bg-nm-orange font-logo text-[21px] leading-none font-bold text-nm-ink"
    >
      n
      <span className="absolute -right-px -bottom-px size-3 rounded-full border-2 border-[#2A2622] bg-nm-online" />
    </span>
  );
}

/**
 * Asisten Namu: popup kaca di desktop (tombol melayang hanya di Beranda),
 * sheet kaca di HP (dibuka tab "Tanya" lewat event nm:open-chat).
 * Isi masih statis; percakapan ke /api/chat dibuat di fase 9.
 */
export function ChatWidget() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const onOpen = () => setOpen(true);
    window.addEventListener('nm:open-chat', onOpen);
    return () => window.removeEventListener('nm:open-chat', onOpen);
  }, []);

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <>
      {open && (
        <section
          role="dialog"
          aria-label="Asisten Namu"
          className="glass-panel-dark fixed inset-x-2.5 bottom-24 z-50 flex h-[min(560px,calc(100dvh-140px))] flex-col overflow-hidden rounded-[28px] text-white [--glass-tint:0.68] [animation:nm-pop_.25s_ease-out] md:inset-x-auto md:right-6 md:bottom-24 md:h-[min(620px,calc(100dvh-120px))] md:w-[400px] md:rounded-[30px] md:[--glass-tint:0.62]"
        >
          <header className="flex items-center gap-3 border-b border-white/15 py-3.5 pr-3.5 pl-4">
            <Avatar />
            <span className="flex min-w-0 flex-1 flex-col leading-[1.3]">
              <strong className="text-[16px]">Asisten Namu</strong>
              <span className="text-[12px] text-white/70">Cek kamar dan info menginap lewat chat</span>
            </span>
            <button
              ref={closeRef}
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Tutup chat"
              className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/25 bg-white/10 p-0 text-white"
            >
              <CloseIcon size={16} />
            </button>
          </header>

          <div role="log" aria-live="polite" className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto px-3.5 pt-4 pb-2">
            <div className="max-w-[90%] self-start rounded-[18px_18px_18px_4px] border border-white/15 bg-white/15 px-3.5 py-2.5 text-[15px]">
              Halo! Aku asisten Namu. Mau cek kamar kosong, harga, atau info menginap?
            </div>
            <div role="status" className="rounded-[14px] border border-yellow-400/35 bg-yellow-400/15 px-3 py-2.5 text-[13px] text-[#FDE68A]">
              Chat dengan asisten sedang disiapkan. Untuk sekarang, tanya resepsionis lewat WhatsApp ya.
            </div>
          </div>

          <div className="flex flex-col gap-2 border-t border-white/15 px-3 pt-2 pb-3">
            <a
              href={waLink()}
              className="flex min-h-11 items-center justify-center gap-2 rounded-[14px] border border-white/30 bg-white/10 text-[14px] font-bold text-white no-underline"
            >
              <WhatsAppIcon size={18} />
              Chat resepsionis
            </a>
          </div>
        </section>
      )}

      {pathname === '/' && (
        <button
          type="button"
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          aria-label={open ? 'Tutup chat Asisten Namu' : 'Buka chat Asisten Namu'}
          className="glass-panel-dark fixed right-6 bottom-6 z-50 hidden min-h-14 cursor-pointer items-center gap-2.5 rounded-full py-1.5 pr-5 pl-1.5 text-white [--glass-tint:0.6] md:flex"
        >
          <Avatar size={44} />
          <span className="flex flex-col items-start leading-tight">
            <strong className="text-[15px]">{open ? 'Tutup chat' : 'Tanya Namu'}</strong>
            <span className="text-[12px] text-white/75">{open ? 'Klik untuk menutup' : 'Cek kamar lewat chat'}</span>
          </span>
        </button>
      )}
    </>
  );
}
