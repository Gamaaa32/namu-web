# Database Namu Guesthouse

Dokumen ini bahan laporan mata kuliah Database (COMP6852004): ERD, kamus
data, normalisasi, aturan bisnis, dan contoh query. File SQL-nya ada di `db/`.

## Ringkasan

- PostgreSQL 15+, ekstensi `btree_gist`.
- 13 tabel, 2 view, 3 trigger, 24 fungsi `nm_*`.
- Data contoh menggambarkan hari Jumat, 16 Oktober 2026 pukul 09.00 WIB:
  5 kamar, 14 tamu, 16 reservasi dengan semua status, pembayaran, ulasan,
  dan log chatbot.
- `db/test.sql` berisi 16 kelompok uji (ASSERT) yang mencocokkan angka di
  desain dan membuktikan setiap aturan ditolak database.

## ERD

```mermaid
erDiagram
    room_type ||--o{ room : "punya"
    room_type ||--o{ room_type_amenity : ""
    amenity   ||--o{ room_type_amenity : ""
    room_type ||--o{ rate_override : "harga khusus"
    guest     ||--o{ reservation : "memesan"
    room      ||--o{ reservation : "ditempati"
    reservation ||--|{ reservation_night : "rincian per malam"
    reservation ||--o{ payment : "dibayar"
    reservation ||--o| review : "diulas"
    reservation |o--o{ chat_session : "dibahas di"
    chat_session ||--o{ chat_message : "berisi"

    room_type {
        int type_id PK
        varchar type_name UK
        varchar bed_config
        int max_guests
        int size_m2
        decimal base_rate
        decimal weekend_rate
        varchar description
    }
    room {
        int room_id PK
        int type_id FK
        varchar room_name UK
        int floor
        varchar housekeeping
        text photo_url
    }
    amenity {
        int amenity_id PK
        varchar amenity_name UK
        varchar icon
    }
    room_type_amenity {
        int type_id PK,FK
        int amenity_id PK,FK
    }
    rate_override {
        int override_id PK
        int type_id FK
        varchar label
        date date_from
        date date_to
        decimal nightly_rate
    }
    guest {
        int guest_id PK
        varchar full_name
        varchar email UK
        varchar phone_number
        varchar city
        timestamptz created_at
    }
    reservation {
        int reservation_id PK
        char booking_code UK
        int guest_id FK
        int room_id FK
        date check_in
        date check_out
        int guests
        varchar status
        decimal room_total
        time arrival_time
        varchar special_request
        timestamptz created_at
        timestamptz expires_at
    }
    reservation_night {
        int reservation_id PK,FK
        date night PK
        decimal rate
        varchar label
    }
    payment {
        int payment_id PK
        int reservation_id FK
        varchar kind
        varchar method
        decimal amount
        timestamptz paid_at
        varchar gateway_ref UK
    }
    review {
        int reservation_id PK,FK
        int rating
        varchar comment
        timestamptz created_at
        boolean is_published
    }
    staff {
        int staff_id PK
        varchar full_name
        varchar email UK
        varchar role
        varchar firebase_uid UK
    }
    chat_session {
        uuid session_id PK
        timestamptz started_at
        timestamptz last_active_at
        varchar device
        varchar mode
        int reservation_id FK
        boolean handed_off
    }
    chat_message {
        bigint message_id PK
        uuid session_id FK
        varchar role
        text content
        varchar tool_name
        int input_tokens
        int output_tokens
        timestamptz created_at
    }
```

`staff` berdiri sendiri: staf tidak terhubung ke reservasi karena aksi admin
tidak dicatat per staf di versi ini.

## Kamus data singkat

| Tabel | Kunci | Batasan penting |
|---|---|---|
| `room_type` | PK `type_id`, UK `type_name` | `max_guests` 1–6, `weekend_rate ≥ base_rate` |
| `room` | PK `room_id`, FK `type_id` (RESTRICT) | `housekeeping ∈ {Siap, Dibersihkan, Perbaikan}`, lantai 1–3 |
| `amenity` | PK `amenity_id`, UK nama | `icon` = nama ikon di komponen |
| `room_type_amenity` | PK (`type_id`, `amenity_id`) | Tabel penghubung banyak ke banyak, CASCADE |
| `rate_override` | PK `override_id`, FK `type_id` | EXCLUDE: rentang tanggal tidak boleh bertumpuk per tipe |
| `guest` | PK `guest_id`, UK `email` | Email disimpan huruf kecil |
| `reservation` | PK, UK `booking_code` (6 huruf acak), FK guest dan room | `check_out > check_in`, ≤ 14 malam, status 5 nilai, EXCLUDE kamar dobel |
| `reservation_night` | PK (`reservation_id`, `night`) | Diisi trigger; `rate > 0` |
| `payment` | PK, FK reservasi, UK `gateway_ref` | `kind ∈ {Kamar, Deposit, Refund}`, `method ∈ {QRIS, Transfer, Tunai, Debit}`, `amount > 0` |
| `review` | PK = FK `reservation_id` | Rating 1–5, satu ulasan per reservasi, trigger: hanya setelah check-out |
| `staff` | PK, UK email, UK `firebase_uid` | `role ∈ {Owner, Resepsionis}` |
| `chat_session` | PK UUID, FK reservasi (SET NULL) | `device`, `mode` ∈ nilai tetap |
| `chat_message` | PK identity, FK sesi (CASCADE) | Isi 1–4000 karakter; `tool_name` wajib jika dan hanya jika role `tool` |

## Normalisasi

- **1NF**: semua atribut atomik. Fasilitas tidak disimpan sebagai daftar
  dalam satu kolom, tetapi di `room_type_amenity`. Rincian harga per malam
  tidak disimpan sebagai JSON, tetapi satu baris per malam di
  `reservation_night`.
- **2NF**: tabel dengan kunci komposit (`room_type_amenity`,
  `reservation_night`) tidak punya atribut yang hanya bergantung pada
  sebagian kunci. `rate` dan `label` bergantung pada (reservasi, malam).
- **3NF**: data tamu (nama, email, telepon) ada di `guest`, bukan diulang di
  setiap reservasi. Data tipe (kapasitas, tarif) ada di `room_type`, bukan di
  `room`. Kamar → tipe → tarif adalah rantai yang dipecah ke dua tabel.
- **Denormalisasi yang disengaja**:
  - `reservation.room_total` dan `reservation_night.rate` menyalin tarif saat
    memesan. Ini *snapshot historis*, bukan redundansi: tarif di
    `room_type` boleh berubah, tagihan lama tidak boleh ikut berubah.
    Konsistensi dijaga trigger dan diuji (`SUM(rate) = room_total`).
  - Atribut turunan (jumlah malam, sudah dibayar, sisa tagihan, deposit
    ditahan) tidak disimpan, tetapi dihitung di view `v_reservation`.

## Aturan bisnis dan mekanismenya

| # | Aturan | Mekanisme |
|---|---|---|
| 1 | Satu kamar tidak bisa dipesan dua kali di malam yang sama | `EXCLUDE USING gist (room_id WITH =, daterange(check_in, check_out, '[)') WITH &&) WHERE status <> 'Cancelled'` |
| 2 | Check-out setelah check-in, maks 14 malam | `CHECK` |
| 3 | Tamu ≤ kapasitas tipe | Trigger `trg_reservation_before_write` |
| 4 | Harga per malam: harga khusus > weekend > weekday, dikunci | `nm_night_rate`, trigger mengisi `room_total` |
| 5 | Status hanya maju | Trigger, constraint `status_flow` |
| 6 | Ulasan hanya setelah check-out, satu kali | Trigger `trg_review_check` + PK |
| 7 | Harga khusus tidak bertumpuk | `EXCLUDE USING gist` di `rate_override` |
| 8 | Rincian per malam = total | Trigger `trg_reservation_nights` |
| 9 | Webhook pembayaran tidak tercatat dua kali | `UNIQUE (gateway_ref)` |
| 10 | Dua orang memesan kamar terakhir bersamaan | `FOR UPDATE SKIP LOCKED` di `nm_create_reservation`, aturan 1 sebagai pengaman akhir |
| 11 | Pesanan belum dibayar ditahan 2 jam | `expires_at`, `nm_expire_pending` |
| 12 | Batal online paling lambat N jam sebelum check-in | `nm_cancel_booking`, constraint `cancel_window` |
| 13 | Chatbot tidak boleh dipakai berlebihan | `nm_chat_allowed` (20/jam, 60/sesi) |

## Transaksi dan konkurensi

`nm_create_reservation` berjalan dalam satu transaksi:

1. Cari kamar kosong pertama untuk tipe itu dengan `FOR UPDATE SKIP LOCKED`.
   Kalau dua tamu menekan "Bayar" bersamaan untuk kamar terakhir, tamu kedua
   melewati baris yang sedang dikunci dan mendapat 0 baris.
2. `INSERT ... ON CONFLICT (email) DO UPDATE` ke `guest` (tamu lama
   diperbarui, bukan diduplikasi).
3. `INSERT` reservasi Pending, `expires_at = now + 2 jam`. Trigger mengisi
   `room_total` dan `reservation_night`.

Kalau ada celah yang lolos dari langkah 1, `no_room_overlap` menolak dengan
`23P01` dan seluruh transaksi dibatalkan.

## Fungsi

| Fungsi | Jenis | Dipakai di |
|---|---|---|
| `nm_night_rate`, `nm_stay_total`, `nm_night_breakdown` | Harga | Semua layar harga, trigger |
| `nm_room_free` | Helper | Fungsi lain |
| `nm_availability`, `nm_type_calendar`, `nm_alternatives` | Baca | Pencarian, detail kamar, kamar habis, chatbot |
| `nm_create_reservation` | Tulis, transaksi | Checkout, walk-in |
| `nm_confirm_payment`, `nm_check_in`, `nm_check_out`, `nm_expire_pending` | Tulis, alur status | Webhook, admin, cron |
| `nm_lookup_booking`, `nm_receipt` | Baca | Cek pesanan, PDF, chatbot |
| `nm_update_booking_note`, `nm_cancel_booking`, `nm_submit_review` | Tulis | Cek pesanan |
| `nm_public_reviews` | Baca | Beranda |
| `nm_dashboard`, `nm_occupancy`, `nm_room_calendar` | Laporan | Admin |
| `nm_chat_start`, `nm_chat_log`, `nm_chat_allowed` | Tulis/baca | Chatbot |

## Contoh query untuk laporan

Pendapatan kamar per bulan per tipe (JOIN + GROUP BY):

```sql
SELECT date_trunc('month', p.paid_at)::date AS bulan, rt.type_name, SUM(p.amount) AS pendapatan
FROM payment p
JOIN reservation r ON r.reservation_id = p.reservation_id
JOIN room rm       ON rm.room_id = r.room_id
JOIN room_type rt  ON rt.type_id = rm.type_id
WHERE p.kind = 'Kamar'
GROUP BY 1, 2
ORDER BY 1, 3 DESC;
```

Tingkat hunian per tipe, 14 malam ke depan (generate_series + subquery):

```sql
SELECT rt.type_name,
       ROUND(100.0 * SUM(c.rooms_total - c.rooms_free) / SUM(c.rooms_total), 1) AS persen_terisi
FROM room_type rt
CROSS JOIN LATERAL nm_type_calendar(rt.type_id, DATE '2026-10-16', 14) c
GROUP BY rt.type_name;
```

Tamu yang memesan lebih dari sekali (HAVING). Di seed: Ayu Wulandari dan
Fajar Nugroho.

```sql
SELECT g.full_name, COUNT(*) AS kali_memesan
FROM guest g JOIN reservation r ON r.guest_id = g.guest_id
WHERE r.status <> 'Cancelled'
GROUP BY g.guest_id
HAVING COUNT(*) > 1;
```

Peringkat malam terlaris berdasarkan pendapatan (window function):

```sql
SELECT night, SUM(rate) AS pendapatan,
       RANK() OVER (ORDER BY SUM(rate) DESC) AS peringkat
FROM reservation_night n
JOIN reservation r USING (reservation_id)
WHERE r.status <> 'Cancelled'
GROUP BY night
ORDER BY peringkat
LIMIT 5;
```

Pertanyaan chatbot yang berakhir ke resepsionis (evaluasi):

```sql
SELECT m.content
FROM chat_session s JOIN chat_message m ON m.session_id = s.session_id
WHERE s.handed_off AND m.role = 'user'
ORDER BY m.created_at;
```
