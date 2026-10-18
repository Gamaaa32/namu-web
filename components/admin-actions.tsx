'use client';

import { useActionState, useEffect, useRef } from 'react';
import { walkIn, type AdminState } from '@/app/admin/(panel)/actions';
import { addDays } from '@/lib/format';

type Action = (prev: AdminState, fd: FormData) => Promise<AdminState>;

const feedback = (s: AdminState) =>
  s.error ? (
    <span role="alert" className="w-full rounded-lg bg-white px-2.5 py-1.5 text-[14px] font-semibold text-nm-danger">
      {s.error}
    </span>
  ) : null;

const btn = {
  dark: 'bg-nm-ink text-white border-0',
  outline: 'bg-white text-nm-ink border-[1.5px] border-nm-ink',
  danger: 'bg-white text-nm-danger border-[1.5px] border-nm-line',
  orange: 'bg-nm-orange text-nm-ink border-0 font-extrabold',
  ghost: 'bg-transparent text-white border border-white/35',
};

/** Satu tombol = satu server action dengan input tersembunyi. Setelah berhasil, tampilkan teks selesai. */
export function ActButton({
  action,
  fields,
  label,
  doneLabel,
  variant = 'dark',
  confirm,
}: {
  action: Action;
  fields: Record<string, string | number>;
  label: string;
  doneLabel?: string;
  variant?: keyof typeof btn;
  confirm?: string;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  if (state.ok && doneLabel) {
    return <span className="rounded-xl bg-[#DDF5E8] px-3 py-2 text-[14px] font-bold text-nm-ok">{doneLabel}</span>;
  }
  return (
    <form
      action={formAction}
      onSubmit={(e) => {
        if (confirm && !window.confirm(confirm)) e.preventDefault();
      }}
      className="contents"
    >
      {Object.entries(fields).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
      <button type="submit" disabled={pending} className={`btn min-h-11 cursor-pointer rounded-xl px-4 text-[14px] font-bold disabled:opacity-60 ${btn[variant]}`}>
        {pending ? 'Memproses…' : label}
      </button>
      {feedback(state)}
    </form>
  );
}

/** Check-in: pilih metode deposit Rp 50.000 lalu nm_check_in. */
export function CheckInButton({ action, id, light }: { action: Action; id: number; light?: boolean }) {
  const [state, formAction, pending] = useActionState(action, {});
  if (state.ok) return <span className="rounded-xl bg-[#DDF5E8] px-3 py-2 text-[14px] font-bold text-nm-ok">Sudah check-in</span>;
  return (
    <form action={formAction} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="id" value={id} />
      <label className="sr-only" htmlFor={`dep-${id}`}>
        Deposit
      </label>
      <select id={`dep-${id}`} name="deposit" className="min-h-11 rounded-xl border-[1.5px] border-nm-line bg-white px-2 text-[14px]">
        <option value="Tunai">Deposit tunai</option>
        <option value="Debit">Deposit debit</option>
      </select>
      <button type="submit" disabled={pending} className={`btn min-h-11 cursor-pointer rounded-xl px-4 text-[14px] font-bold ${light ? btn.orange : btn.dark}`}>
        {pending ? 'Memproses…' : light ? 'Check-in + deposit' : 'Check-in'}
      </button>
      {feedback(state)}
    </form>
  );
}

/** Konfirmasi bayar manual (nm_confirm_payment) dengan pilihan metode. */
export function PayButton({ action, id }: { action: Action; id: number }) {
  const [state, formAction, pending] = useActionState(action, {});
  if (state.ok) return <span className="rounded-xl bg-[#DDF5E8] px-3 py-2 text-[14px] font-bold text-nm-ok">Pembayaran tercatat</span>;
  return (
    <form action={formAction} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="id" value={id} />
      <label className="sr-only" htmlFor={`pay-${id}`}>
        Metode bayar
      </label>
      <select id={`pay-${id}`} name="method" className="min-h-11 rounded-xl border-[1.5px] border-nm-line bg-white px-2 text-[14px] text-nm-ink">
        {['QRIS', 'Transfer', 'Tunai', 'Debit'].map((m) => (
          <option key={m}>{m}</option>
        ))}
      </select>
      <button type="submit" disabled={pending} className={`btn min-h-11 cursor-pointer rounded-xl px-4 text-[14px] ${btn.orange}`}>
        {pending ? 'Memproses…' : 'Konfirmasi bayar'}
      </button>
      {feedback(state)}
    </form>
  );
}

/** Form bebas (isi dari children) yang menjalankan server action dan menampilkan hasilnya. */
export function ActionForm({ action, children, className = '' }: { action: Action; children: React.ReactNode; className?: string }) {
  const [state, formAction, pending] = useActionState(action, {});
  return (
    <form action={formAction} className={className}>
      <fieldset disabled={pending} className="contents">
        {children}
      </fieldset>
      {feedback(state)}
      {state.ok && (
        <span role="status" className="w-full text-[14px] font-semibold text-nm-ok">
          {state.ok}
        </span>
      )}
    </form>
  );
}

/** Pilihan kebersihan kamar: tersimpan langsung saat diganti. */
export function HousekeepingSelect({ action, roomId, value }: { action: Action; roomId: number; value: string }) {
  const [state, formAction, pending] = useActionState(action, {});
  const tone = value === 'Siap' ? 'border-nm-ok text-nm-ok' : value === 'Perbaikan' ? 'border-nm-danger text-nm-danger' : 'border-[#8A6A00] text-[#8A6A00]';
  return (
    <form action={formAction} className="flex flex-col gap-1">
      <input type="hidden" name="room" value={roomId} />
      <label className="flex flex-col gap-1 text-[13px] text-nm-muted">
        Kebersihan
        <select
          name="value"
          defaultValue={value}
          disabled={pending}
          onChange={(e) => e.currentTarget.form?.requestSubmit()}
          className={`min-h-11 rounded-xl border-[1.5px] bg-white px-2.5 text-[15px] font-bold ${tone}`}
        >
          <option>Siap</option>
          <option>Dibersihkan</option>
          <option>Perbaikan</option>
        </select>
      </label>
      <noscript>
        <button type="submit">Simpan</button>
      </noscript>
      {feedback(state)}
    </form>
  );
}

const field = 'flex flex-col gap-1.5 text-[14px] font-semibold';
const input = 'min-h-12 rounded-xl border-[1.5px] border-nm-line bg-white px-3 text-[16px] font-medium';

/** Dialog "Tambah reservasi walk-in". */
export function WalkInDialog({ today, types }: { today: string; types: { type_id: number; type_name: string; max_guests: number }[] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [state, formAction, pending] = useActionState(walkIn, {});
  useEffect(() => {
    if (state.ok) dialog.current?.close();
  }, [state]);
  return (
    <>
      <button
        type="button"
        onClick={() => dialog.current?.showModal()}
        className="btn inline-flex min-h-12 cursor-pointer items-center rounded-[14px] border-0 bg-nm-ink px-5 font-bold text-white"
      >
        Tambah reservasi walk-in
      </button>
      {state.ok && (
        <p role="status" className="w-full rounded-xl bg-[#DDF5E8] px-4 py-2 font-semibold text-nm-ok">
          {state.ok}
        </p>
      )}
      <dialog
        ref={dialog}
        aria-labelledby="walkin-title"
        className="m-auto w-[min(560px,calc(100vw-32px))] rounded-[26px] border-0 bg-white p-6 text-nm-ink backdrop:bg-nm-ink/60"
      >
        <form action={formAction} className="grid grid-cols-2 gap-3.5">
          <h2 id="walkin-title" className="col-span-2 font-display text-[22px]">
            Reservasi walk-in
          </h2>
          <p className="col-span-2 text-[14px] text-nm-muted">Nomor kamar dipilih otomatis. Dicatat lunas tunai.</p>
          <label className={`${field} col-span-2`}>
            Tipe kamar
            <select name="type" className={input} defaultValue={types[0]?.type_id}>
              {types.map((t) => (
                <option key={t.type_id} value={t.type_id}>
                  {t.type_name} (maks. {t.max_guests} tamu)
                </option>
              ))}
            </select>
          </label>
          <label className={field}>
            Check-in
            <input name="in" type="date" min={today} defaultValue={today} className={input} />
          </label>
          <label className={field}>
            Check-out
            <input name="out" type="date" min={addDays(today, 1)} defaultValue={addDays(today, 1)} className={input} />
          </label>
          <label className={field}>
            Tamu
            <select name="tamu" defaultValue={2} className={input}>
              {[1, 2, 3, 4].map((n) => (
                <option key={n} value={n}>
                  {n} tamu
                </option>
              ))}
            </select>
          </label>
          <label className={field}>
            WhatsApp
            <input name="phone" type="tel" required className={input} />
          </label>
          <label className={`${field} col-span-2`}>
            Nama sesuai KTP
            <input name="name" required className={input} />
          </label>
          <label className={`${field} col-span-2`}>
            Email
            <input name="email" type="email" required className={input} />
          </label>
          {state.error && (
            <p role="alert" className="col-span-2 text-[14px] font-semibold text-nm-danger">
              {state.error}
            </p>
          )}
          <div className="col-span-2 flex justify-end gap-2.5">
            <button type="button" onClick={() => dialog.current?.close()} className="btn min-h-12 cursor-pointer rounded-xl border-[1.5px] border-nm-line bg-white px-5 font-semibold">
              Tutup
            </button>
            <button type="submit" disabled={pending} className="btn min-h-12 cursor-pointer rounded-xl border-0 bg-nm-ink px-5 font-bold text-white">
              {pending ? 'Menyimpan…' : 'Simpan dan tandai lunas'}
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}
