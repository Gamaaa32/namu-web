'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BedIcon, CalendarIcon, HomeIcon, ListIcon } from './icons';

const MENU = [
  { href: '/admin', label: 'Hari ini', Icon: HomeIcon },
  { href: '/admin/kalender', label: 'Kalender kamar', Icon: CalendarIcon },
  { href: '/admin/reservasi', label: 'Reservasi', Icon: ListIcon },
  { href: '/admin/kamar', label: 'Kamar dan tarif', Icon: BedIcon },
];

export function AdminNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Menu admin" className="flex flex-wrap gap-1">
      {MENU.map(({ href, label, Icon }) => {
        const current = href === '/admin' ? pathname === href : pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={current ? 'page' : undefined}
            className={`flex min-h-11 flex-[1_1_180px] items-center gap-2.5 rounded-xl px-3 no-underline ${
              current ? 'bg-nm-orange font-bold text-nm-ink' : 'font-medium text-white/85 hover:bg-white/10 hover:text-white'
            }`}
          >
            <Icon size={20} strokeWidth={1.8} />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
