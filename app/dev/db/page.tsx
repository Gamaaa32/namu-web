// Halaman sementara untuk mengecek koneksi database. Hapus di fase 10.
import { Suspense } from 'react';
import { q } from '@/lib/db';
import { now } from '@/lib/now';
import { dateLong, rupiah, time } from '@/lib/format';

type Dashboard = {
  rooms_total: number;
  occupied_tonight: number;
  arrivals: number;
  departures: number;
  pending_count: number;
  pending_amount: string;
  next_expiry: Date | null;
  paid_this_month: string;
};

async function DashboardCheck() {
  const t = await now(); // tunggu request dulu, supaya env dibaca saat runtime
  if (!process.env.DATABASE_URL) {
    return <p className="text-nm-danger">DATABASE_URL belum diisi di .env.local.</p>;
  }
  let d: Dashboard | undefined;
  try {
    [d] = await q<Dashboard>('SELECT * FROM nm_dashboard($1)', [t]);
  } catch (e) {
    const err = e as { code?: string; message?: string };
    return (
      <p className="text-nm-danger">
        Gagal query: {err.code ?? ''} {err.message}
      </p>
    );
  }
  if (!d) return <p>nm_dashboard tidak mengembalikan baris.</p>;
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2">
      <dt>Sekarang</dt>
      <dd>{dateLong(t)}, {time(t)}</dd>
      <dt>Terisi malam ini</dt>
      <dd>{d.occupied_tonight} dari {d.rooms_total}</dd>
      <dt>Tiba / pulang</dt>
      <dd>{d.arrivals} / {d.departures}</dd>
      <dt>Menunggu bayar</dt>
      <dd>
        {rupiah(d.pending_amount)} ({d.pending_count} reservasi
        {d.next_expiry ? `, batas terdekat ${time(d.next_expiry)}` : ''})
      </dd>
      <dt>Pembayaran bulan ini</dt>
      <dd>{rupiah(d.paid_this_month)}</dd>
    </dl>
  );
}

export default function DevDbPage() {
  return (
    <main className="mx-auto max-w-xl p-6">
      <h1 className="font-display mb-6 text-2xl">Cek database</h1>
      <Suspense fallback={<p>Memuat nm_dashboard…</p>}>
        <DashboardCheck />
      </Suspense>
    </main>
  );
}
