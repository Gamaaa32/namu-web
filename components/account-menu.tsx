import Link from 'next/link';
import { AccountDropdown } from './account-dropdown';
import { currentGuest } from '@/lib/guest-auth';

/** Kanan navbar tamu: "Masuk" kalau belum login, selain itu tombol profil (nama, Pesananku, Keluar). */
export async function AccountMenu({ glass }: { glass: boolean }) {
  const guest = await currentGuest();
  const chip = glass ? 'glass-chip' : 'border border-white/20 bg-white/[0.08]';
  if (!guest) {
    return (
      <Link href="/masuk" className={`${chip} inline-flex min-h-11 items-center rounded-full px-4 text-[14px] font-bold text-white no-underline`}>
        Masuk
      </Link>
    );
  }
  return <AccountDropdown name={guest.name} email={guest.email} chip={chip} />;
}
