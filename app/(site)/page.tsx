import { ButtonLink } from '@/components/button';
import { SiteHeader } from '@/components/site-header';
import { StatusChip } from '@/components/status-chip';

// Sementara sampai Beranda dibangun di fase 3. Hero tanpa foto: gradasi gelap (design/README.md).
export default function Home() {
  return (
    <>
      <div className="relative overflow-hidden rounded-b-[34px] bg-[linear-gradient(160deg,#4a3b2e_0%,#1E1B18_70%)] text-white md:rounded-none">
        <SiteHeader withLinks />
        <div className="relative mx-auto max-w-[1200px] px-4 pt-16 pb-24 md:px-6">
          <h1 className="font-display text-[46px] md:text-[88px]">Tenang di tengah kota</h1>
          <p className="mt-4 max-w-xl text-white/[0.88]">Beranda lengkap menyusul di fase 3.</p>
        </div>
      </div>

      <main className="mx-auto flex max-w-[1200px] flex-col gap-6 px-4 pt-12 md:px-6">
        <h2 className="font-display text-2xl">Komponen dasar</h2>
        <div className="flex flex-wrap gap-3">
          <ButtonLink href="/kamar" variant="primary" size="lg">Cek kamar</ButtonLink>
          <ButtonLink href="/pesanan" variant="dark">Lihat pesanan</ButtonLink>
          <ButtonLink href="/kamar">Pilih tanggal lain</ButtonLink>
        </div>
        <div className="flex flex-wrap gap-2">
          <StatusChip status="Pending" />
          <StatusChip status="Confirmed" />
          <StatusChip status="CheckedIn" />
          <StatusChip status="CheckedOut" />
          <StatusChip status="Cancelled" />
        </div>
      </main>
    </>
  );
}
