'use client';

import Link from 'next/link';
import { useEffect, useId, useRef, useState } from 'react';
import { guestSignOut } from '@/app/(site)/masuk/actions';

/** Tombol profil tamu + menu (Pesananku, Keluar). Tutup dengan klik di luar atau Escape. */
export function AccountDropdown({ name, email, chip }: { name: string | null; email: string; chip: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const id = useId();
  const label = name?.split(' ')[0] || email.split('@')[0];

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        aria-label={`Akun ${name ?? email}`}
        onClick={() => setOpen((o) => !o)}
        className={`${chip} inline-flex min-h-11 min-w-11 cursor-pointer items-center gap-2 justify-center rounded-full border-0 p-1 text-[14px] font-bold text-white`}
      >
        <span aria-hidden="true" className="flex size-9 items-center justify-center rounded-full bg-nm-orange font-display text-[15px] text-nm-ink">
          {label.charAt(0).toUpperCase()}
        </span>
        <span className="hidden max-w-[110px] truncate pr-2.5 md:inline">{label}</span>
      </button>

      {open && (
        <div
          id={id}
          className="absolute top-[calc(100%+8px)] right-0 z-50 flex w-[260px] flex-col gap-1 rounded-[22px] bg-white p-2 text-nm-ink shadow-[0_18px_40px_rgba(30,27,24,0.28)]"
        >
          <div className="flex flex-col px-3 py-2.5">
            {name && <strong className="truncate">{name}</strong>}
            <span className="truncate text-[14px] text-nm-muted">{email}</span>
          </div>
          <Link
            href="/pesanan"
            onClick={() => setOpen(false)}
            className="flex min-h-11 items-center rounded-[14px] px-3 font-semibold text-nm-ink no-underline hover:bg-nm-beton"
          >
            Pesananku
          </Link>
          <form action={guestSignOut}>
            <button
              type="submit"
              className="flex min-h-11 w-full cursor-pointer items-center rounded-[14px] border-0 bg-transparent px-3 text-left text-[16px] font-semibold text-nm-danger hover:bg-nm-beton"
            >
              Keluar
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
