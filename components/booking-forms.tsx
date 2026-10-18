'use client';

import { useActionState, useRef, useState } from 'react';
import { StarIcon } from './icons';
import { cancelBooking, findBooking, forgetBooking, submitReview, updateNote, type ActionState } from '@/app/(site)/pesanan/actions';
import { waLink } from '@/lib/links';
import { ARRIVALS } from '@/lib/stay';

const msg = (s: ActionState) =>
  s.error ? (
    <p role="alert" className="text-[14px] font-semibold text-nm-danger">
      {s.error}
    </p>
  ) : s.ok ? (
    <p role="status" className="text-[14px] font-semibold text-nm-ok">
      {s.ok}
    </p>
  ) : null;

/** Form kode booking + email di hero (kaca). */
export function FindBookingForm({ code = '', email = '' }: { code?: string; email?: string }) {
  const [state, action, pending] = useActionState(findBooking, {});
  const v = state.values ?? { code, email };
  return (
    <div className="flex flex-[1_1_460px] flex-col gap-3">
      <form action={action} className="glass-bar grid grid-cols-2 gap-1 rounded-3xl p-1.5 text-white md:grid-cols-[repeat(auto-fit,minmax(150px,1fr))] md:gap-1.5 md:p-2">
        <label className="flex flex-col px-3 py-1.5 text-[13px] text-white/75">
          Kode booking
          <input
            name="code"
            required
            maxLength={6}
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            defaultValue={v.code}
            onInput={(e) => (e.currentTarget.value = e.currentTarget.value.toUpperCase())}
            className="booking-code min-h-11 min-w-0 border-0 bg-transparent p-0 text-[19px] text-white uppercase"
          />
        </label>
        <label className="flex flex-col border-l border-white/20 px-3 py-1.5 text-[13px] text-white/75">
          Email
          <input
            name="email"
            type="email"
            required
            autoComplete="email"
            defaultValue={v.email}
            className="min-h-11 min-w-0 border-0 bg-transparent p-0 text-[16px] font-semibold text-white"
          />
        </label>
        <button
          type="submit"
          disabled={pending}
          className="btn btn-primary col-span-2 min-h-14 cursor-pointer rounded-2xl border-0 bg-nm-orange font-display text-[14px] text-nm-ink md:col-span-1"
        >
          {pending ? 'Mencari…' : 'Cari'}
        </button>
      </form>
      {state.error && state.error !== 'notfound' && (
        <p role="alert" className="glass-chip self-start rounded-2xl px-4 py-2 text-[15px] font-semibold text-white">
          {state.error}
        </p>
      )}
      {state.error === 'notfound' && (
        <div role="alert" className="flex flex-col gap-1 rounded-[22px] border-2 border-nm-danger bg-white px-6 py-5 text-nm-ink">
          <strong>Pesanan tidak ditemukan</strong>
          <span className="text-nm-muted">
            Cek lagi 6 karakter kode booking dan email-nya. Masih bingung?{' '}
            <a href={waLink('Halo Namu, saya tidak menemukan pesanan saya.')} className="font-semibold">
              Tanya kami lewat WhatsApp
            </a>
            .
          </span>
        </div>
      )}
    </div>
  );
}

export function ForgetBookingButton() {
  return (
    <form action={forgetBooking}>
      <button type="submit" className="min-h-11 cursor-pointer border-0 bg-transparent p-0 text-[14px] font-semibold text-nm-bata underline">
        Cari kode lain
      </button>
    </form>
  );
}

/** Catatan untuk resepsionis + jam tiba (nm_update_booking_note). */
export function NoteEditor({ arrival, request }: { arrival: string | null; request: string | null }) {
  const [editing, setEditing] = useState(false);
  const [state, action, pending] = useActionState(async (prev: ActionState, fd: FormData) => {
    const r = await updateNote(prev, fd);
    if (r.ok) setEditing(false);
    return r;
  }, {});
  const arrivalValue = arrival?.slice(0, 5) ?? ARRIVALS[0].value;
  const arrivalLabel = ARRIVALS.find((a) => a.value === arrivalValue)?.label ?? arrivalValue.replace(':', '.');

  return (
    <div className="flex flex-col gap-2 rounded-2xl border-[1.5px] border-dashed border-nm-line px-4 py-3.5">
      <div className="flex items-center justify-between gap-2.5">
        <span className="text-[13px] font-bold text-nm-muted">Catatanmu untuk resepsionis</span>
        {!editing && (
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="min-h-11 cursor-pointer border-0 bg-transparent px-2 text-[14px] font-bold text-nm-bata"
          >
            Ubah
          </button>
        )}
      </div>
      {!editing ? (
        <>
          <p className="text-[15px] leading-relaxed">{request || 'Belum ada catatan.'}</p>
          <span className="text-[14px] text-nm-muted">Perkiraan tiba: {arrivalLabel}</span>
          {msg(state)}
        </>
      ) : (
        <form action={action} className="flex flex-col gap-2.5">
          <label className="flex flex-col gap-1.5 text-[13px] font-bold text-nm-muted">
            Catatan
            <textarea
              name="request"
              rows={3}
              maxLength={300}
              defaultValue={state.values?.request ?? request ?? ''}
              className="rounded-xl border-[1.5px] border-nm-line px-3 py-2.5 text-[16px] font-medium text-nm-ink"
            />
          </label>
          <div className="flex flex-wrap items-end gap-2.5">
            <label className="flex flex-[1_1_220px] flex-col gap-1.5 text-[13px] font-bold text-nm-muted">
              Perkiraan jam tiba
              <select
                name="arrival"
                defaultValue={state.values?.arrival ?? arrivalValue}
                className="min-h-12 rounded-xl border-[1.5px] border-nm-line bg-white px-3 text-[16px] font-medium text-nm-ink"
              >
                {ARRIVALS.map((a) => (
                  <option key={a.value} value={a.value}>
                    {a.label}
                  </option>
                ))}
              </select>
            </label>
            <button type="submit" disabled={pending} className="btn min-h-12 cursor-pointer rounded-xl border-0 bg-nm-ink px-5 font-bold text-white">
              {pending ? 'Menyimpan…' : 'Simpan'}
            </button>
            <button type="button" onClick={() => setEditing(false)} className="min-h-12 cursor-pointer border-0 bg-transparent px-2 font-semibold text-nm-muted">
              Batal ubah
            </button>
          </div>
          {msg(state)}
        </form>
      )}
    </div>
  );
}

/** "Batalkan pesanan" dengan dialog konfirmasi (nm_cancel_booking). */
export function CancelBooking({ summary }: { summary: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [state, action, pending] = useActionState(cancelBooking, {});
  return (
    <>
      <button
        type="button"
        onClick={() => dialog.current?.showModal()}
        className="min-h-11 cursor-pointer border-0 bg-transparent px-2 font-semibold text-nm-danger"
      >
        Batalkan pesanan
      </button>
      {state.error && (
        <p role="alert" className="w-full text-[14px] font-semibold text-nm-danger">
          {state.error}{' '}
          <a href={waLink(`Halo Namu, saya ingin membatalkan pesanan ${summary}.`)} className="font-bold">
            Chat resepsionis
          </a>
        </p>
      )}
      <dialog
        ref={dialog}
        aria-labelledby="batal-title"
        className="m-auto w-[min(440px,calc(100vw-32px))] rounded-[26px] border-0 bg-white p-6 text-nm-ink backdrop:bg-nm-ink/60"
      >
        <form action={action} onSubmit={() => dialog.current?.close()} className="flex flex-col gap-4">
          <h2 id="batal-title" className="font-display text-[22px] leading-tight">
            Batalkan pesanan?
          </h2>
          <p className="text-nm-muted">
            {summary}. Kamar akan dilepas untuk tamu lain. [KEBIJAKAN PEMBATALAN DARI NAMU]
          </p>
          <div className="flex flex-wrap justify-end gap-2.5">
            <button
              type="button"
              onClick={() => dialog.current?.close()}
              className="btn min-h-12 cursor-pointer rounded-2xl border-[1.5px] border-nm-line bg-white px-5 font-semibold"
            >
              Tidak jadi
            </button>
            <button type="submit" disabled={pending} className="btn min-h-12 cursor-pointer rounded-2xl border-0 bg-nm-danger px-5 font-bold text-white">
              Ya, batalkan
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}

/** Ulasan: bintang (radio) + komentar (nm_submit_review). */
export function ReviewForm() {
  const [state, action, pending] = useActionState(submitReview, {});
  const [rating, setRating] = useState(Number(state.values?.rating ?? 0));
  return (
    <form action={action} className="flex flex-col gap-3">
      <fieldset className="flex flex-col gap-1.5">
        <legend className="mb-1 text-[14px] font-semibold text-nm-ink">Nilai menginapmu</legend>
        <div className="flex gap-1">
          {[1, 2, 3, 4, 5].map((n) => (
            <label key={n} className="cursor-pointer rounded-lg p-1 has-focus-visible:outline-3 has-focus-visible:outline-nm-orange">
              <input type="radio" name="rating" value={n} checked={rating === n} onChange={() => setRating(n)} className="sr-only" />
              <StarIcon size={30} className={n <= rating ? 'text-nm-orange' : 'text-nm-line'} />
              <span className="sr-only">{n} bintang</span>
            </label>
          ))}
        </div>
      </fieldset>
      <label className="flex flex-col gap-1.5 text-[14px] font-semibold text-nm-ink">
        Ceritakan pengalamanmu
        <textarea
          name="comment"
          rows={4}
          maxLength={600}
          defaultValue={state.values?.comment}
          className="rounded-xl border-[1.5px] border-nm-line px-3 py-2.5 text-[16px] font-medium"
        />
      </label>
      <button type="submit" disabled={pending} className="btn min-h-12 cursor-pointer rounded-2xl border-0 bg-nm-ink font-bold text-white">
        {pending ? 'Mengirim…' : 'Kirim ulasan'}
      </button>
      {msg(state)}
    </form>
  );
}
