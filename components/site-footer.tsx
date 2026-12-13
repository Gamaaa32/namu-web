import Link from 'next/link';
import { Wordmark } from './logo';
import { ILLUSTRATIVE } from '@/lib/photos';
import { INSTAGRAM_URL, MAPS_URL, NAMU_WA, TIKET_URL, TRAVELOKA_URL, waLink } from '@/lib/links';

const heading = 'mb-1 text-[13px] font-bold tracking-[0.02em] text-white/55';
const item = 'link-slide flex min-h-11 items-center self-start text-[15px] text-white/[0.88] no-underline hover:text-white';

export function SiteFooter() {
  return (
    <footer className="mt-24 bg-nm-ink px-4 pt-16 pb-8 text-white md:px-6">
      <div className="mx-auto flex max-w-[1200px] flex-col gap-12">
        <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-8">
          <div className="flex flex-col gap-3.5">
            <span className="self-start">
              <Wordmark size="lg" />
            </span>
            <span className="text-[15px] text-white/75">Penginapan bergaya industrial di tengah Kota Malang.</span>
          </div>

          <div className="flex flex-col gap-2.5">
            <span className={heading}>Alamat</span>
            <address className="text-[15px] leading-relaxed not-italic text-white/[0.88]">
              Jl. Lasem No. 03
              <br />
              Oro-oro Dowo, Klojen
              <br />
              Kota Malang 65141
            </address>
            <a href={MAPS_URL} className="link-slide flex min-h-11 items-center self-start text-[15px] font-semibold text-nm-orange no-underline">
              Lihat di peta
            </a>
          </div>

          <nav aria-label="Menu bawah" className="flex flex-col">
            <span className={heading}>Menu</span>
            <Link href="/kamar" className={item}>Kamar</Link>
            <Link href="/#fasilitas" className={item}>Fasilitas</Link>
            <Link href="/#lokasi" className={item}>Lokasi</Link>
            <Link href="/pesanan" className={item}>Cek pesanan</Link>
          </nav>

          <nav aria-label="Kontak" className="flex flex-col">
            <span className={heading}>Kontak</span>
            <a href={waLink()} className={item}>WhatsApp {NAMU_WA}</a>
            <a href={INSTAGRAM_URL} className={item}>Instagram @namu.guesthouse</a>
            <a href={TRAVELOKA_URL} target="_blank" rel="noopener" className={item}>
              Namu di Traveloka<span className="sr-only"> (tab baru)</span>
            </a>
            <a href={TIKET_URL} target="_blank" rel="noopener" className={item}>
              Namu di tiket.com<span className="sr-only"> (tab baru)</span>
            </a>
            <Link
              href="/kamar"
              className="btn mt-1.5 inline-flex min-h-11 items-center self-start rounded-full border border-white/35 px-[18px] text-[15px] font-bold text-white no-underline"
            >
              Pesan kamar
            </Link>
          </nav>
        </div>

        <div className="flex flex-wrap justify-between gap-x-6 gap-y-2 border-t border-white/15 pt-6 text-[13px] text-white/55">
          <span className="flex items-center gap-4">
            © 2026 Namu Guesthouse
            <Link href="/admin/login" className="link-slide flex min-h-11 items-center text-white/55 no-underline hover:text-white">
              Masuk staf
            </Link>
          </span>
          <span className="self-center">
            Proyek Database (COMP6852004): Efraim Marvel Oentoro, Christofer Djuhartono, Nyoman Duta Gama Trinugraha
            Giri, Muhammad Fariel Mugeni.
          </span>
          {ILLUSTRATIVE && (
            <span className="w-full">
              Foto sementara dari Unsplash (Anton Borzenkov, Clay Banks, Albert Vincent Wu, Andrea Davis, Barbara
              Chowaniec, Alex Lvrs, Aldrin Rachman Pradana). Ganti dengan foto asli Namu.
            </span>
          )}
        </div>
      </div>
    </footer>
  );
}
