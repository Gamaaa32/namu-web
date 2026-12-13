import 'server-only';
import { addDays, isoDate, rupiah, slugOf } from '../format';
import { getAvailability, getRoomTypes } from '../rooms';
import type { ChatStep, QuickId } from './types';

/** Mode cepat: jawaban langsung dari database atau teks tetap, tanpa Claude (docs/CHATBOT.md). */
export async function quickAnswer(id: QuickId, now: Date): Promise<ChatStep[]> {
  if (id === 'tonight') {
    const today = isoDate(now);
    const rows = await getAvailability(now, today, addDays(today, 1), 1);
    const free = rows.filter((r) => r.rooms_free > 0);
    const text = free.length
      ? `Malam ini masih ada: ${free.map((r) => `${r.type_name} sisa ${r.rooms_free}, ${rupiah(r.stay_total)}`).join('; ')}.`
      : 'Malam ini semua kamar sudah penuh. Coba tanggal lain di halaman Kamar.';
    return [
      { type: 'text', text },
      ...(free.length
        ? [
            {
              type: 'rooms' as const,
              checkIn: today,
              checkOut: addDays(today, 1),
              guests: 1,
              rooms: free.map((r) => ({ slug: slugOf(r.type_name), name: r.type_name, roomsFree: r.rooms_free, total: Number(r.stay_total) })),
            },
          ]
        : []),
    ];
  }
  if (id === 'rates') {
    const types = await getRoomTypes();
    return [
      {
        type: 'text',
        text: `Minggu sampai Kamis: ${types.map((t) => `${t.type_name.replace('Namu 21 ', '')} ${rupiah(t.base_rate)}`).join(', ')}. Malam Jumat dan Sabtu: ${types
          .map((t) => rupiah(t.weekend_rate))
          .join(', ')}. Sudah termasuk sarapan.`,
      },
    ];
  }
  if (id === 'checkin') {
    return [{ type: 'text', text: 'Check-in 14.00 sampai 23.59, check-out paling lambat 12.00. Bawa KTP dan deposit Rp 50.000 (tunai atau debit), dikembalikan saat check-out.' }];
  }
  return [{ type: 'text', text: 'Jl. Lasem No. 03, Oro-oro Dowo, Klojen, Malang. Parkir mobil di gang depan, muat 4–5 mobil. Tulis "bawa mobil" di permintaan khusus saat memesan.' }];
}
