'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BedIcon, ChatIcon, HomeIcon, TicketIcon } from './icons';

const MENU = [
  { href: '/kamar', label: 'Kamar' },
  { href: '/#fasilitas', label: 'Fasilitas' },
  { href: '/#lokasi', label: 'Lokasi' },
  { href: '/pesanan', label: 'Cek pesanan' },
];

// "/kamar/namu-21-king" juga menandai menu Kamar.
const isCurrent = (pathname: string, href: string) =>
  !href.includes('#') && (pathname === href || pathname.startsWith(`${href}/`));

/** Menu tengah navbar desktop. glass = di atas foto, selain itu bar gelap polos. current = href menu aktif. */
export function MainMenu({ glass, current }: { glass: boolean; current?: string }) {
  return (
    <nav
      aria-label="Menu utama"
      className={`nav-glass hidden md:flex flex-[0_1_640px] flex-wrap gap-1 rounded-full p-1.5 ${
        glass ? 'glass-bar' : 'border border-white/20 bg-white/[0.08]'
      }`}
    >
      {MENU.map((m) => {
        const active = m.href === current;
        return (
          <Link
            key={m.href}
            href={m.href}
            aria-current={active ? 'page' : undefined}
            className={`flex-auto rounded-full px-6 py-3 text-center text-[15px] no-underline ${
              active ? 'bg-white font-bold text-nm-ink' : 'font-medium text-white/[0.88]'
            }`}
          >
            {m.label}
          </Link>
        );
      })}
    </nav>
  );
}

const TABS = [
  { href: '/', label: 'Beranda', Icon: HomeIcon },
  { href: '/kamar', label: 'Kamar', Icon: BedIcon },
  { href: '/pesanan', label: 'Pesanan', Icon: TicketIcon },
];

const tabClass = 'flex min-h-[54px] min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-[20px] text-[11px] no-underline';

// Halaman yang di HP punya bar bawah sendiri (ringkasan + tombol pesan), seperti M-Room.
const OWN_BOTTOM_BAR = /^\/(kamar\/.+|pesan|bayar\/.+)$/;

/** Tab bar kaca di HP (di bawah 768 px). */
export function TabBar() {
  const pathname = usePathname();
  if (OWN_BOTTOM_BAR.test(pathname)) return null;
  return (
    <nav
      aria-label="Menu utama HP"
      className="glass-panel-dark [--glass-tint:0.62] fixed inset-x-2.5 bottom-3.5 z-40 flex gap-0.5 rounded-[26px] p-1.5 md:hidden"
    >
      {TABS.map(({ href, label, Icon }) => {
        const current = href === '/' ? pathname === '/' : isCurrent(pathname, href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={current ? 'page' : undefined}
            className={`${tabClass} ${current ? 'bg-nm-orange font-bold text-nm-ink' : 'font-semibold text-white'}`}
          >
            <Icon size={21} />
            {label}
          </Link>
        );
      })}
      {/* Asisten Namu (fase 9) mendengarkan event ini untuk membuka sheet chat. */}
      <button
        type="button"
        onClick={() => window.dispatchEvent(new Event('nm:open-chat'))}
        className={`${tabClass} relative cursor-pointer border-0 bg-transparent p-0 font-semibold text-white`}
      >
        <ChatIcon size={21} />
        <span aria-hidden="true" className="absolute top-[9px] right-[calc(50%-16px)] size-2 rounded-full bg-nm-online" />
        Tanya
      </button>
    </nav>
  );
}
