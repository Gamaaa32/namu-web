'use server';

import { refresh } from 'next/cache';
import { requireStaff } from '@/lib/auth';
import { q, tx } from '@/lib/db';
import { friendlyDbError } from '@/lib/db-errors';
import { isoDate } from '@/lib/format';
import { now } from '@/lib/now';
import { parseStay } from '@/lib/stay';

export type AdminState = { ok?: string; error?: string };

const num = (fd: FormData, k: string) => Number(fd.get(k));
const text = (fd: FormData, k: string) => String(fd.get(k) ?? '').trim();

async function run(fn: () => Promise<string | void>): Promise<AdminState> {
  await requireStaff();
  try {
    const ok = (await fn()) ?? undefined;
    refresh();
    return { ok };
  } catch (e) {
    return { error: e instanceof Error && e.message.startsWith('!') ? e.message.slice(1) : friendlyDbError(e) };
  }
}

/** Check-in + deposit (nm_check_in). 0 baris = status bukan Lunas atau tanggal check-in belum tiba. */
export async function checkIn(_prev: AdminState, fd: FormData) {
  return run(async () => {
    const method = text(fd, 'deposit') === 'Debit' ? 'Debit' : 'Tunai';
    const rows = await q('SELECT * FROM nm_check_in($1, $2, $3)', [num(fd, 'id'), method, await now()]);
    if (!rows.length) throw new Error('!Belum bisa check-in: pesanan belum lunas atau tanggalnya belum tiba.');
    return 'Sudah check-in';
  });
}

/** Check-out + kembalikan deposit (nm_check_out). Kamar otomatis ditandai "Dibersihkan". */
export async function checkOut(_prev: AdminState, fd: FormData) {
  return run(async () => {
    const rows = await q('SELECT * FROM nm_check_out($1, $2)', [num(fd, 'id'), await now()]);
    if (!rows.length) throw new Error('!Belum bisa check-out: tamu belum check-in.');
    return 'Sudah check-out';
  });
}

/** Konfirmasi bayar manual oleh staf (nm_confirm_payment). */
export async function confirmPayment(_prev: AdminState, fd: FormData) {
  return run(async () => {
    const method = ['QRIS', 'Transfer', 'Tunai', 'Debit'].includes(text(fd, 'method')) ? text(fd, 'method') : 'Tunai';
    const rows = await q('SELECT * FROM nm_confirm_payment($1, $2, $3)', [num(fd, 'id'), method, await now()]);
    if (!rows.length) throw new Error('!Pesanan ini sudah tidak menunggu pembayaran.');
    return 'Pembayaran tercatat';
  });
}

/** Batalkan oleh staf. Trigger status_flow menolak kalau statusnya sudah tidak boleh dibatalkan. */
export async function cancelReservation(_prev: AdminState, fd: FormData) {
  return run(async () => {
    await q(`UPDATE reservation SET status = 'Cancelled', expires_at = NULL WHERE reservation_id = $1`, [num(fd, 'id')]);
    return 'Dibatalkan';
  });
}

export async function setHousekeeping(_prev: AdminState, fd: FormData) {
  return run(async () => {
    const value = text(fd, 'value');
    if (!['Siap', 'Dibersihkan', 'Perbaikan'].includes(value)) throw new Error('!Status kebersihan tidak dikenal.');
    await q('UPDATE room SET housekeeping = $2 WHERE room_id = $1', [num(fd, 'room'), value]);
    return `Ditandai ${value.toLowerCase()}`;
  });
}

/** Walk-in: nm_create_reservation lalu nm_confirm_payment(..., 'Tunai') dalam satu transaksi. */
export async function walkIn(_prev: AdminState, fd: FormData) {
  return run(async () => {
    const t = await now();
    const typeId = num(fd, 'type');
    const [type] = await q<{ max_guests: number }>('SELECT max_guests FROM room_type WHERE type_id = $1', [typeId]);
    if (!type) throw new Error('!Pilih tipe kamar.');
    const stay = parseStay({ in: text(fd, 'in'), out: text(fd, 'out'), tamu: text(fd, 'tamu') }, isoDate(t), type.max_guests);
    if (stay.error) throw new Error(`!${stay.error}`);
    const name = text(fd, 'name');
    const email = text(fd, 'email').toLowerCase();
    const phone = text(fd, 'phone').replace(/[\s\-().]/g, '');
    if (name.length < 2) throw new Error('!Isi nama tamu.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('!Isi email tamu (untuk cek pesanan dan bukti).');
    if (!/^\+?\d{8,15}$/.test(phone)) throw new Error('!Nomor WhatsApp belum benar.');

    const code = await tx(async (query) => {
      await query('SELECT nm_expire_pending($1)', [t]);
      const [r] = await query<{ reservation_id: number; booking_code: string }>(
        'SELECT * FROM nm_create_reservation($1, $2, $3, $4, $5, $6, $7, NULL, NULL, $8, $9)',
        [typeId, stay.checkIn, stay.checkOut, stay.guests, name, email, phone, 'Walk-in', t],
      );
      if (!r) throw new Error('!Tipe kamar ini penuh di tanggal tersebut.');
      await query('SELECT * FROM nm_confirm_payment($1, $2, $3)', [r.reservation_id, 'Tunai', t]);
      return r.booking_code;
    });
    return `Walk-in tersimpan, kode ${code}`;
  });
}

const rupiahInput = (fd: FormData, k: string) => Number(text(fd, k).replace(/[^\d]/g, ''));

/** Owner: ubah tarif dasar. CHECK weekend >= base dijaga database. Pesanan lama tetap (reservation_night). */
export async function updateRates(_prev: AdminState, fd: FormData) {
  await requireStaff('Owner');
  return run(async () => {
    await q('UPDATE room_type SET base_rate = $2, weekend_rate = $3 WHERE type_id = $1', [
      num(fd, 'type'),
      rupiahInput(fd, 'base'),
      rupiahInput(fd, 'weekend'),
    ]);
    return 'Tarif tersimpan';
  });
}

/** Owner: tambah harga khusus. Tanggal bertumpuk untuk tipe yang sama ditolak no_override_overlap (23P01). */
export async function addOverride(_prev: AdminState, fd: FormData) {
  await requireStaff('Owner');
  return run(async () => {
    const label = text(fd, 'label');
    if (label.length < 3) throw new Error('!Isi nama periode, misalnya "Wisuda kampus".');
    await q('INSERT INTO rate_override (type_id, label, date_from, date_to, nightly_rate) VALUES ($1, $2, $3, $4, $5)', [
      num(fd, 'type'),
      label,
      text(fd, 'from'),
      text(fd, 'to'),
      rupiahInput(fd, 'rate'),
    ]);
    return 'Harga khusus tersimpan';
  });
}
