# Database Namu Guesthouse (PostgreSQL 15+)

Urutan menjalankan:

```bash
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f db/schema.sql      # 13 tabel, 2 view, trigger (men-DROP tabel lama)
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f db/seed.sql        # data contoh, waktu demo Jumat 16 Okt 2026 09.00 WIB
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f db/functions.sql   # fungsi yang dipanggil website
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f db/test.sql        # 16 kelompok uji, otomatis ROLLBACK
```

Semua file aman dijalankan ulang. `test.sql` harus berakhir dengan
`Semua tes lulus. Database tidak berubah (ROLLBACK).`

Penjelasan lengkap (ERD, kamus data, normalisasi, contoh query) ada di
`docs/DATABASE.md`.

## Tabel

| Kelompok | Tabel | Isi |
|---|---|---|
| Kamar | `room_type` | Namu 21 Twin, Namu 21 King, Namu 28: kasur, kapasitas, luas, tarif weekday dan weekend |
| | `room` | Kamar 01 sampai 05, tipe, lantai, status kebersihan |
| | `amenity`, `room_type_amenity` | Fasilitas per tipe (banyak ke banyak) |
| | `rate_override` | Harga khusus per periode, misalnya Natal |
| Pemesanan | `guest` | Tamu, unik per email. Tidak perlu akun. |
| | `reservation` | Kode booking 6 huruf, tanggal, status, total yang dikunci |
| | `reservation_night` | Harga per malam yang dikunci saat memesan (diisi trigger) |
| | `payment` | Pembayaran kamar, deposit, pengembalian deposit, ID transaksi gateway |
| | `review` | Ulasan, satu per reservasi |
| Staf | `staff` | Akun Owner dan Resepsionis (Firebase UID) |
| Chatbot | `chat_session`, `chat_message` | Log Asisten Namu, dasar batas pemakaian dan evaluasi |

View: `v_reservation` (reservasi + atribut turunan: malam, sudah dibayar,
sisa tagihan, deposit ditahan) dan `v_chat_daily` (ringkasan chatbot per hari).

## Aturan yang dijaga database

1. **Tidak ada kamar dobel.** `EXCLUDE USING gist (room_id WITH =, daterange(check_in, check_out) WITH &&)`. Tamu baru boleh check-in di hari tamu lama check-out. Error `23P01`.
2. **Tanggal masuk akal.** Check-out setelah check-in, maksimal 14 malam.
3. **Kapasitas.** Jumlah tamu tidak boleh melebihi `room_type.max_guests` (trigger).
4. **Harga dihitung per malam lalu dikunci.** Harga khusus, lalu weekend (malam Jumat dan Sabtu), lalu weekday.
5. **Alur status hanya maju.** Pending → Confirmed → CheckedIn → CheckedOut. Pending atau Confirmed boleh menjadi Cancelled.
6. **Ulasan hanya setelah check-out**, satu per reservasi.
7. **Harga khusus tidak boleh bertumpuk** untuk tipe yang sama.
8. **Rincian per malam = total.** `reservation_night` diisi trigger, dijumlah selalu sama dengan `room_total`.
9. **Webhook pembayaran tidak tercatat dua kali.** `payment.gateway_ref` UNIQUE.

## Fungsi per layar

| Layar | Fungsi |
|---|---|
| Beranda, Cek ketersediaan | `nm_availability(check_in, check_out, tamu)` |
| Strip 14 malam, kalender detail kamar | `nm_type_calendar(tipe, dari, hari)` |
| Rincian harga di Detail kamar dan Checkout | `nm_night_breakdown(tipe, check_in, check_out)` |
| Kata tamu di Beranda | `nm_public_reviews(jumlah)` |
| Data tamu → Bayar | `nm_create_reservation(...)`: nomor kamar dipilih otomatis (`FOR UPDATE SKIP LOCKED`), ditahan 2 jam |
| Kamar baru saja dipesan | `nm_alternatives(...)` |
| Webhook payment gateway | `nm_confirm_payment(id, metode, now, gateway_ref)` |
| Unduh bukti (PDF) | `nm_receipt(kode, email)` → JSON |
| Cek pesanan | `nm_lookup_booking`, `nm_update_booking_note`, `nm_cancel_booking`, `nm_submit_review` |
| Admin: hari ini | `nm_dashboard(now)`, `nm_occupancy(dari, hari)` |
| Admin: kalender kamar | `nm_room_calendar(dari, hari)` |
| Admin: reservasi | `nm_confirm_payment`, `nm_check_in`, `nm_check_out` |
| Asisten Namu | `nm_chat_start`, `nm_chat_log`, `nm_chat_allowed`, plus `nm_availability`, `nm_type_calendar`, `nm_lookup_booking` sebagai tool |
| Sebelum query ketersediaan, dan tugas terjadwal | `nm_expire_pending(now)` |

Semua fungsi yang bergantung pada waktu menerima "sekarang" sebagai parameter.
Website mengirim waktu asli, atau `DEMO_NOW` saat presentasi.

## Kode error yang perlu ditangani API

| SQLSTATE | Constraint / sebab | Pesan ke tamu |
|---|---|---|
| `23P01` | `no_room_overlap`, `no_override_overlap` | Kamar baru saja dipesan orang lain / harga khusus bertumpuk |
| `23514` | `guests_within_capacity` | Kamar ini maksimal N tamu |
| `23514` | `status_flow` | Status tidak bisa diubah ke sana |
| `23514` | `review_after_checkout` | Ulasan bisa ditulis setelah check-out |
| `23514` | `cancel_status`, `cancel_window` | Pesanan tidak bisa dibatalkan online, hubungi resepsionis |
| `23514` | `check_in_not_past` | Tanggal check-in sudah lewat |
| `23505` | `payment_gateway_ref_key` | (webhook ganda, balas 200 dan abaikan) |
| `23505` | `review_pkey` | Kamu sudah menulis ulasan |
| `P0002` | pesanan tidak ditemukan | Cek lagi kode dan email |
