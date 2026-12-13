'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useActionState } from 'react';
import { CheckIcon } from './icons';
import { UnavailableState } from './unavailable-state';
import { createReservation, type CheckoutState } from '@/app/(site)/pesan/actions';
import { dateShort, rupiah, rupiahShort } from '@/lib/format';
import { ARRIVALS } from '@/lib/stay';

type Night = { night: string; rate: string; label: string };

const input =
  'min-h-[52px] w-full rounded-[14px] border-[1.5px] border-nm-line bg-white px-3.5 text-[17px] font-medium text-nm-ink aria-[invalid=true]:border-nm-danger';
const labelCls = 'flex flex-col gap-1.5 text-[15px] font-semibold';
const legendCls = 'float-left mb-1 w-full font-display text-[18px]';

const METHODS = [
  { value: 'qris', title: 'QRIS', desc: 'Scan pakai GoPay, OVO, DANA, ShopeePay, atau mobile banking.' },
  { value: 'va', title: 'Transfer bank (virtual account)', desc: 'BCA, BNI, BRI, Mandiri. Nomor VA muncul di langkah berikutnya.' },
];

function FieldError({ id, msg }: { id: string; msg?: string }) {
  return msg ? (
    <span id={id} className="text-[14px] font-semibold text-nm-danger">
      {msg}
    </span>
  ) : null;
}

/** Form data tamu (C-Checkout / M-Checkout). Server action: createReservation. */
export function CheckoutForm({
  slug,
  typeName,
  stay,
  nights,
  total,
  photo,
  beds,
  initial,
  guest,
}: {
  slug: string;
  typeName: string;
  stay: { checkIn: string; checkOut: string; guests: number; nights: number };
  nights: Night[];
  total: string;
  photo: string;
  beds: Record<string, string>;
  initial: CheckoutState;
  /** Akun yang login: email dikunci ke akun, nama diisi awal. */
  guest: { email: string; name: string };
}) {
  const [state, action, pending] = useActionState(createReservation, initial);
  const v = state.values ?? {};
  const fe = state.fieldErrors ?? {};
  const err = (k: keyof typeof fe) => ({ 'aria-invalid': fe[k] ? true : undefined, 'aria-describedby': fe[k] ? `err-${k}` : undefined });

  if (state.unavailable) {
    return (
      <UnavailableState
        {...state.unavailable}
        guests={stay.guests}
        beds={beds}
        photo={photo}
        closeHref={`/kamar/${slug}?in=${stay.checkIn}&out=${stay.checkOut}&tamu=${stay.guests}`}
      />
    );
  }

  const payLabel = pending ? 'Memproses…' : 'Bayar sekarang';
  const tag = (label: string) => (label === 'Biasa' ? null : label === 'Akhir pekan' ? 'Weekend' : label);

  return (
    <form action={action} noValidate className="px-4 pt-3.5 pb-40 md:px-6 md:pt-9 md:pb-20">
      <input type="hidden" name="type" value={slug} />
      <input type="hidden" name="in" value={stay.checkIn} />
      <input type="hidden" name="out" value={stay.checkOut} />
      <input type="hidden" name="tamu" value={stay.guests} />

      <div className="mx-auto flex max-w-[1200px] flex-wrap items-start gap-7">
        {/* HP: kartu foto ringkas */}
        <div className="relative flex h-[210px] w-full items-end overflow-hidden rounded-[28px] bg-nm-ink p-2.5 text-white md:hidden">
          <Image src={photo} alt="" fill sizes="100vw" className="object-cover" />
          <div className="glass-panel relative flex w-full items-center justify-between gap-2.5 rounded-[20px] px-4 py-3">
            <span className="flex flex-col leading-tight">
              <strong className="font-display text-[17px]">{typeName}</strong>
              <span className="text-[13px] text-white/85">
                {dateShort(stay.checkIn)} sampai {dateShort(stay.checkOut)}, {stay.guests} tamu
              </span>
            </span>
            <strong className="text-[17px] whitespace-nowrap">{rupiahShort(total)}</strong>
          </div>
        </div>

        <div className="flex min-w-0 flex-[999_1_560px] flex-col gap-[22px]">
          <div className="flex flex-col gap-1.5">
            <Link href={`/kamar/${slug}?in=${stay.checkIn}&out=${stay.checkOut}&tamu=${stay.guests}`} className="hidden self-start py-1.5 text-[15px] font-semibold md:inline">
              Kembali ke {typeName}
            </Link>
            <h1 className="font-display text-[34px] tracking-[-0.02em] md:text-[56px]">Data tamu</h1>
            <p className="text-nm-muted">Pesanan tersimpan di akunmu ({guest.email}). Kode booking juga muncul setelah ini.</p>
          </div>

          {state.error && (
            <p role="alert" className="rounded-2xl bg-[#FBE7D6] px-4 py-3 font-semibold text-[#8A3E0F]">
              {state.error}
            </p>
          )}

          <fieldset className="grid grid-cols-1 gap-[18px] rounded-[26px] bg-white p-5 md:grid-cols-2 md:p-[26px]">
            <legend className={legendCls}>Pemesan</legend>
            <label className={`${labelCls} md:col-span-2`}>
              Nama lengkap sesuai KTP
              <input name="name" autoComplete="name" required maxLength={100} defaultValue={v.name ?? guest.name} className={input} {...err('name')} />
              <FieldError id="err-name" msg={fe.name} />
            </label>
            <label className={labelCls}>
              Email
              <input name="email" type="email" readOnly value={guest.email} aria-describedby="email-note" className={input.replace("bg-white", "bg-nm-beton").replace("text-nm-ink", "text-nm-muted")} />
              <span id="email-note" className="text-[13px] font-normal text-nm-muted">Email akunmu, dipakai untuk bukti pesanan.</span>
            </label>
            <label className={labelCls}>
              Nomor WhatsApp
              <input name="phone" type="tel" autoComplete="tel" required inputMode="tel" placeholder="0812 3456 7890" defaultValue={v.phone} className={input} {...err('phone')} />
              <FieldError id="err-phone" msg={fe.phone} />
            </label>
            <label className={labelCls}>
              <span>
                Kota asal <span className="font-normal text-nm-muted">(opsional)</span>
              </span>
              <input name="city" autoComplete="address-level2" maxLength={50} defaultValue={v.city} className={input} {...err('city')} />
              <FieldError id="err-city" msg={fe.city} />
            </label>
            <label className={labelCls}>
              Perkiraan jam tiba
              <select name="arrival" defaultValue={v.arrival ?? ARRIVALS[0].value} className={input} {...err('arrival')}>
                {ARRIVALS.map((a) => (
                  <option key={a.value} value={a.value}>
                    {a.label}
                  </option>
                ))}
              </select>
              <FieldError id="err-arrival" msg={fe.arrival} />
            </label>
            <label className={`${labelCls} md:col-span-2`}>
              <span>
                Permintaan khusus <span className="font-normal text-nm-muted">(opsional, maksimal 300 karakter)</span>
              </span>
              <textarea
                name="request"
                rows={3}
                maxLength={300}
                placeholder="Misalnya: bawa mobil, bantal tambahan"
                defaultValue={v.request}
                className={`${input} resize-y py-3`}
                {...err('request')}
              />
              <FieldError id="err-request" msg={fe.request} />
            </label>
          </fieldset>

          <fieldset className="flex flex-col gap-3 rounded-[26px] bg-white p-5 md:p-[26px]" {...err('method')}>
            <legend className={legendCls}>Metode bayar</legend>
            {METHODS.map((m) => (
              <label
                key={m.value}
                className="flex min-h-16 cursor-pointer items-center gap-3.5 rounded-2xl border-[1.5px] border-nm-line bg-white px-[18px] py-2 has-checked:border-2 has-checked:border-nm-bata has-checked:bg-[#FDF3EA]"
              >
                <input type="radio" name="method" value={m.value} defaultChecked={(v.method ?? 'qris') === m.value} className="size-5 accent-nm-bata" />
                <span className="flex flex-col leading-[1.3]">
                  <strong>{m.title}</strong>
                  <span className="text-[14px] text-nm-muted">{m.desc}</span>
                </span>
              </label>
            ))}
            <FieldError id="err-method" msg={fe.method} />
          </fieldset>

          <label className="flex items-start gap-3 text-[15px] text-[#4A433D]">
            <input
              type="checkbox"
              name="agree"
              defaultChecked={v.agree === 'on'}
              className="mt-px size-[22px] shrink-0 accent-nm-bata"
              {...err('agree')}
            />
            Saya setuju dengan aturan menginap: check-in 14.00 sampai 23.59, check-out 12.00, deposit Rp 50.000 di tempat,
            tanpa hewan peliharaan, dan kamar bebas asap rokok.
          </label>
          <FieldError id="err-agree" msg={fe.agree} />
        </div>

        {/* Desktop: ringkasan di atas foto */}
        <aside
          aria-label="Ringkasan pesanan"
          className="relative hidden min-h-[640px] flex-[1_1_380px] flex-col justify-end overflow-hidden rounded-[34px] bg-nm-ink p-[18px] text-white md:flex md:sticky md:top-5"
        >
          <Image src={photo} alt="" fill sizes="35vw" className="object-cover" />
          <div aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(180deg,rgba(30,27,24,0)_20%,rgba(30,27,24,0.55)_100%)]" />
          <div className="glass-panel relative flex flex-col gap-4 rounded-[28px] p-6">
            <div className="flex items-center justify-between gap-2.5">
              <strong className="font-display text-[24px] leading-none whitespace-nowrap">{typeName}</strong>
              <span className="shrink-0 rounded-full bg-white/15 px-2.5 py-[5px] text-[13px] font-semibold">{stay.guests} tamu</span>
            </div>
            <div className="grid grid-cols-2 overflow-hidden rounded-[18px] border border-white/20">
              <span className="flex flex-col gap-0.5 px-3.5 py-3 leading-tight">
                <span className="text-[12px] text-white/70">Check-in</span>
                <strong className="text-[17px]">{dateShort(stay.checkIn)}</strong>
                <span className="text-[13px] text-white/80">Mulai 14.00</span>
              </span>
              <span className="flex flex-col gap-0.5 border-l border-white/20 px-3.5 py-3 leading-tight">
                <span className="text-[12px] text-white/70">Check-out</span>
                <strong className="text-[17px]">{dateShort(stay.checkOut)}</strong>
                <span className="text-[13px] text-white/80">Sebelum 12.00</span>
              </span>
            </div>
            <dl className="flex flex-col gap-2.5 text-[15px]">
              {nights.map((n) => (
                <div key={n.night} className="flex items-center justify-between gap-2.5">
                  <dt className="flex items-center gap-2 text-white/85">
                    {dateShort(n.night)}
                    {tag(n.label) && <span className="rounded-full bg-nm-orange/20 px-2 py-0.5 text-[12px] font-bold text-[#F5A866]">{tag(n.label)}</span>}
                  </dt>
                  <dd className="whitespace-nowrap">{rupiah(n.rate)}</dd>
                </div>
              ))}
              <div className="flex items-center justify-between gap-2.5">
                <dt className="text-white/85">Sarapan {stay.guests} orang</dt>
                <dd className="font-semibold text-[#9FD8B5]">Termasuk</dd>
              </div>
              <div className="mt-1 flex flex-col gap-0.5 border-t border-white/25 pt-3.5">
                <dt className="text-[14px] text-white/80">Dibayar sekarang, {stay.nights} malam</dt>
                <dd className="font-display text-[30px] leading-[1.15] whitespace-nowrap text-nm-orange">{rupiah(total)}</dd>
              </div>
            </dl>
            <button
              type="submit"
              disabled={pending}
              className="btn btn-primary flex min-h-[58px] cursor-pointer items-center justify-center rounded-[18px] border-0 bg-nm-orange font-display text-[15px] text-nm-ink"
            >
              {payLabel}
            </button>
            <ul className="flex flex-col gap-1.5 text-[13px] text-white/80">
              <li className="flex gap-2">
                <CheckIcon size={16} className="mt-px shrink-0 text-nm-orange" />
                Kamar ditahan 2 jam setelah kamu menekan Bayar
              </li>
              <li className="flex gap-2">
                <CheckIcon size={16} className="mt-px shrink-0 text-nm-orange" />
                Deposit Rp 50.000 di tempat, kembali saat check-out
              </li>
            </ul>
          </div>
        </aside>
      </div>

      {/* HP: bar bayar di bawah */}
      <div role="region" aria-label="Bayar" className="glass-panel-dark fixed inset-x-2.5 bottom-3.5 z-40 rounded-[28px] p-3 [--glass-tint:0.78] md:hidden">
        <button
          type="submit"
          disabled={pending}
          className="btn btn-primary flex min-h-[54px] w-full cursor-pointer items-center justify-center rounded-[18px] border-0 bg-nm-orange font-display text-[14px] text-nm-ink"
        >
          {pending ? 'Memproses…' : `Bayar ${rupiah(total)}`}
        </button>
      </div>
    </form>
  );
}
