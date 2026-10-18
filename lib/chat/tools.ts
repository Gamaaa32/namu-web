import 'server-only';
import type Anthropic from '@anthropic-ai/sdk';
import { z } from 'zod';
import { q } from '../db';
import { addDays, dateShort, isoDate, slugOf, stayRange } from '../format';
import { lookupBooking } from '../reservations';
import { getAvailability, getRoomTypes, getTypeCalendar } from '../rooms';
import { MAX_NIGHTS } from '../stay';
import type { ChatStep } from './types';

// Tiga tool Asisten Namu (docs/CHATBOT.md). Semua angka dari fungsi database;
// input dari model divalidasi zod dulu sebelum menyentuh database.

const ROOM_TYPES = ['Namu 21 Twin', 'Namu 21 King', 'Namu 28'] as const;
const DATE = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'format YYYY-MM-DD');

export const TOOLS: Anthropic.Tool[] = [
  {
    name: 'check_availability',
    description:
      'Cek kamar kosong dan total harga untuk tanggal menginap tertentu di Namu Guesthouse. Pakai ini setiap kali tamu bertanya kamar kosong, harga untuk tanggal tertentu, atau mau memesan.',
    input_schema: {
      type: 'object',
      properties: {
        check_in: { type: 'string', description: 'Tanggal check-in, format YYYY-MM-DD' },
        check_out: { type: 'string', description: 'Tanggal check-out, format YYYY-MM-DD (setelah check-in, maksimal 14 malam)' },
        guests: { type: 'integer', minimum: 1, maximum: 4, description: 'Jumlah tamu, 1 sampai 4' },
      },
      required: ['check_in', 'check_out', 'guests'],
      additionalProperties: false,
    },
  },
  {
    name: 'room_calendar',
    description: 'Lihat sisa kamar dan harga per malam satu tipe kamar untuk beberapa hari ke depan. Pakai kalau tamu fleksibel soal tanggal.',
    input_schema: {
      type: 'object',
      properties: {
        room_type: { type: 'string', enum: [...ROOM_TYPES] },
        from: { type: 'string', description: 'Tanggal awal, format YYYY-MM-DD' },
        days: { type: 'integer', minimum: 1, maximum: 31 },
      },
      required: ['room_type', 'from', 'days'],
      additionalProperties: false,
    },
  },
  {
    name: 'lookup_booking',
    description: 'Cek status pesanan. Wajib kode booking 6 karakter DAN email yang dipakai saat memesan.',
    input_schema: {
      type: 'object',
      properties: {
        booking_code: { type: 'string', description: 'Kode booking 6 karakter' },
        email: { type: 'string', description: 'Email pemesan' },
      },
      required: ['booking_code', 'email'],
      additionalProperties: false,
    },
  },
];

const schemas = {
  check_availability: z.object({ check_in: DATE, check_out: DATE, guests: z.number().int().min(1).max(4) }),
  room_calendar: z.object({ room_type: z.enum(ROOM_TYPES), from: DATE, days: z.number().int().min(1).max(31) }),
  lookup_booking: z.object({ booking_code: z.string().trim().regex(/^[A-Za-z0-9]{6}$/), email: z.string().trim().email() }),
};

const STATUS_TEXT: Record<string, string> = {
  Pending: 'menunggu pembayaran',
  Confirmed: 'lunas',
  CheckedIn: 'sedang menginap',
  CheckedOut: 'selesai',
  Cancelled: 'dibatalkan',
};

export type ToolOutcome = {
  /** JSON untuk model (tool_result). */
  result: string;
  isError?: boolean;
  /** Langkah yang ditampilkan di UI (chip hijau, kartu kamar). */
  steps: ChatStep[];
};

const fail = (message: string, label: string): ToolOutcome => ({
  result: JSON.stringify({ error: message }),
  isError: true,
  steps: [{ type: 'tool', label }],
});

/** Jalankan satu tool. Tidak pernah melempar: error dikembalikan sebagai tool_result is_error. */
export async function runTool(name: string, input: unknown, ctx: { now: Date; sessionId: string }): Promise<ToolOutcome> {
  const today = isoDate(ctx.now);

  if (name === 'check_availability') {
    const p = schemas.check_availability.safeParse(input);
    if (!p.success) return fail('Input tidak valid: ' + p.error.issues.map((i) => i.message).join(', '), 'Cek ketersediaan');
    const { check_in, check_out, guests } = p.data;
    const label = `Cek ketersediaan ${stayRange(check_in, check_out)}, ${guests} tamu`;
    const nights = Math.round((Date.parse(check_out) - Date.parse(check_in)) / 86_400_000);
    if (check_in < today) return fail(`Tanggal check-in sudah lewat (hari ini ${today}).`, label);
    if (nights < 1 || nights > MAX_NIGHTS) return fail(`Lama menginap harus 1 sampai ${MAX_NIGHTS} malam.`, label);

    const rows = await getAvailability(ctx.now, check_in, check_out, guests);
    return {
      result: JSON.stringify({
        check_in,
        check_out,
        nights,
        guests,
        breakfast_included: true,
        room_types: rows.map((r) => ({
          type_name: r.type_name,
          bed_config: r.bed_config,
          max_guests: r.max_guests,
          rooms_free: r.rooms_free,
          stay_total_rupiah: Number(r.stay_total),
        })),
        note: rows.length === 0 ? `Tidak ada tipe kamar untuk ${guests} tamu.` : undefined,
      }),
      steps: [
        { type: 'tool', label },
        {
          type: 'rooms',
          checkIn: check_in,
          checkOut: check_out,
          guests,
          rooms: rows.map((r) => ({ slug: slugOf(r.type_name), name: r.type_name, roomsFree: r.rooms_free, total: Number(r.stay_total) })),
        },
      ],
    };
  }

  if (name === 'room_calendar') {
    const p = schemas.room_calendar.safeParse(input);
    if (!p.success) return fail('Input tidak valid.', 'Cek kalender kamar');
    const { room_type, days } = p.data;
    const from = p.data.from < today ? today : p.data.from;
    const type = (await getRoomTypes()).find((t) => t.type_name === room_type);
    if (!type) return fail('Tipe kamar tidak dikenal.', 'Cek kalender kamar');
    await q('SELECT nm_expire_pending($1)', [ctx.now]);
    const cal = await getTypeCalendar(type.type_id, from, days);
    return {
      result: JSON.stringify({
        room_type,
        nights: cal.map((n) => ({ night: n.night, rooms_free: n.rooms_free, rooms_total: n.rooms_total, nightly_rate_rupiah: Number(n.nightly_rate) })),
      }),
      steps: [{ type: 'tool', label: `Cek kalender ${room_type}, ${dateShort(from).split(', ')[1]} sampai ${dateShort(addDays(from, days - 1)).split(', ')[1]}` }],
    };
  }

  if (name === 'lookup_booking') {
    const p = schemas.lookup_booking.safeParse(input);
    if (!p.success) return fail('Kode booking harus 6 karakter dan email harus valid.', 'Cek pesanan');
    const b = await lookupBooking(p.data.booking_code, p.data.email);
    if (!b) return { result: JSON.stringify({ found: false }), steps: [{ type: 'tool', label: 'Cek pesanan' }] };
    await q('UPDATE chat_session SET reservation_id = $2 WHERE session_id = $1', [ctx.sessionId, b.reservation_id]);
    // Tanpa nomor telepon, nomor kamar, atau data tamu lain (docs/CHATBOT.md).
    return {
      result: JSON.stringify({
        found: true,
        booking_code: b.booking_code,
        status: STATUS_TEXT[b.status] ?? b.status,
        room_type: b.type_name,
        check_in: b.check_in,
        check_out: b.check_out,
        guests: b.guests,
        total_rupiah: Number(b.room_total),
        paid_rupiah: Number(b.room_paid),
      }),
      steps: [{ type: 'tool', label: `Cek pesanan ${b.booking_code}` }],
    };
  }

  return fail(`Tool ${name} tidak dikenal.`, 'Tool');
}
