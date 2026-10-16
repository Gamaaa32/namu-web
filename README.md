# Namu Guesthouse — Web Booking

Website pemesanan kamar untuk Namu Guesthouse, penginapan 5 kamar di
Jl. Lasem No. 03, Oro-oro Dowo, Klojen, Kota Malang (@namu.guesthouse).
Proyek akhir mata kuliah Database (COMP6852004).

## Fitur

- Cek ketersediaan per tipe kamar dengan harga per malam (weekday, weekend,
  harga khusus) dan kalender 14 malam.
- Pemesanan tanpa akun: data tamu, nomor kamar dipilih otomatis, kamar ditahan
  2 jam sampai pembayaran QRIS/transfer masuk.
- Cek pesanan dengan kode booking + email: ubah catatan, batalkan, unduh bukti
  PDF, tulis ulasan setelah check-out.
- Asisten Namu: chatbot yang mengecek kamar langsung dari database.
- Panel staf: dashboard harian, kalender kamar, reservasi (bayar, check-in,
  check-out), kamar dan tarif.

## Teknologi

Next.js (App Router, TypeScript), PostgreSQL (Neon) dengan SQL tanpa ORM,
Firebase Auth untuk staf, Vercel.

## Database

13 tabel, 2 view, 3 trigger, dan 24 fungsi di folder `db/`. Aturan penting
dijaga langsung oleh database: kamar tidak bisa dipesan dobel (exclusion
constraint), kapasitas, harga per malam yang dikunci, alur status, ulasan
setelah check-out, dan pembayaran yang tidak tercatat ganda.
Penjelasan lengkap ada di `docs/DATABASE.md`.

```bash
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f db/schema.sql
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f db/seed.sql
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f db/functions.sql
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f db/test.sql
```

## Menjalankan

```bash
cp .env.example .env.local   # isi DATABASE_URL dan lainnya
npm install
npm run dev
```

Akun dan deploy: `docs/SETUP.md`.

## Kelompok

Efraim Marvel Oentoro, Christofer Djuhartono, Nyoman Duta Gama Trinugraha
Giri, Muhammad Fariel Mugeni.
