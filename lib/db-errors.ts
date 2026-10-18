// Terjemahan error PostgreSQL ke pesan ramah (tabel di db/README.md).
// Jangan tampilkan err.message mentah ke tamu.

type PgError = { code?: string; constraint?: string; message?: string };

const BY_CONSTRAINT: Record<string, string> = {
  no_room_overlap: 'Kamar ini baru saja dipesan orang lain.',
  no_override_overlap: 'Tanggal harga khusus bertumpuk dengan harga khusus lain.',
  guests_within_capacity: 'Jumlah tamu melebihi kapasitas kamar ini.',
  status_flow: 'Status pesanan tidak bisa diubah ke sana.',
  review_after_checkout: 'Ulasan bisa ditulis setelah check-out.',
  cancel_status: 'Pesanan ini tidak bisa dibatalkan online. Hubungi resepsionis lewat WhatsApp.',
  cancel_window: 'Pesanan ini tidak bisa dibatalkan online. Hubungi resepsionis lewat WhatsApp.',
  check_in_not_past: 'Tanggal check-in sudah lewat.',
  review_pkey: 'Kamu sudah menulis ulasan untuk pesanan ini.',
  // CHECK tanpa nama di schema.sql (nama otomatis dari PostgreSQL)
  room_type_check: 'Tarif akhir pekan tidak boleh lebih kecil dari tarif biasa.',
  room_type_base_rate_check: 'Tarif harus lebih dari Rp 0.',
  room_type_weekend_rate_check: 'Tarif harus lebih dari Rp 0.',
  rate_override_check: 'Tanggal "sampai" tidak boleh sebelum tanggal "dari".',
  rate_override_nightly_rate_check: 'Harga per malam harus lebih dari Rp 0.',
};

export const pgCode = (e: unknown) => (e as PgError)?.code;
export const pgConstraint = (e: unknown) => (e as PgError)?.constraint;

/** Pesan untuk tamu/staf. Error tak dikenal dicatat di log server, tamu melihat pesan umum. */
export function friendlyDbError(e: unknown): string {
  const { code, constraint } = (e ?? {}) as PgError;
  if (constraint && BY_CONSTRAINT[constraint]) return BY_CONSTRAINT[constraint];
  if (code === '23P01') return BY_CONSTRAINT.no_room_overlap;
  if (code === 'P0002') return 'Pesanan tidak ditemukan. Cek lagi kode booking dan email.';
  console.error('Database error', e);
  return 'Maaf, ada gangguan di sistem kami. Coba lagi sebentar lagi.';
}
