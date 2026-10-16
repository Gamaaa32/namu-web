'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

/** Cek status tiap 5 detik (halaman server memanggil nm_lookup_booking lagi). */
export function PaymentPoller() {
  const router = useRouter();
  useEffect(() => {
    const id = setInterval(() => router.refresh(), 5000);
    return () => clearInterval(id);
  }, [router]);
  return null;
}

const pad = (n: number) => String(n).padStart(2, '0');

/** Hitung mundur dari sisa waktu yang dihitung server (dari lib/now.ts, jadi ikut DEMO_NOW). */
export function Countdown({ seconds }: { seconds: number }) {
  const router = useRouter();
  const [left, setLeft] = useState(Math.max(0, Math.floor(seconds)));
  useEffect(() => {
    const id = setInterval(() => setLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(id);
  }, []);
  useEffect(() => {
    if (left === 0) router.refresh();
  }, [left, router]);
  const text = `${pad(Math.floor(left / 3600))}:${pad(Math.floor((left % 3600) / 60))}:${pad(left % 60)}`;
  return <strong className="font-mono text-[20px]">{text}</strong>;
}

/** Tombol "Simulasikan pembayaran berhasil (demo)": hanya dirender kalau DEMO_MODE=true. */
export function DemoPayButton({ code }: { code: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function pay() {
    setBusy(true);
    setError('');
    const res = await fetch('/api/demo/pay', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code }),
    });
    if (!res.ok) setError((await res.json().catch(() => null))?.error ?? 'Simulasi gagal. Coba lagi.');
    setBusy(false);
    router.refresh();
  }
  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        onClick={pay}
        disabled={busy}
        className="btn min-h-[52px] cursor-pointer rounded-2xl border border-dashed border-white/50 bg-transparent font-semibold text-white disabled:opacity-60"
      >
        {busy ? 'Memproses…' : 'Simulasikan pembayaran berhasil (demo)'}
      </button>
      {error && (
        <span role="alert" className="text-[14px] font-semibold text-[#FDE68A]">
          {error}
        </span>
      )}
    </div>
  );
}
