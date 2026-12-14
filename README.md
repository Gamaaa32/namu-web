# Namu Guesthouse — Web Booking

Website pemesanan kamar untuk Namu Guesthouse, penginapan 5 kamar di
Jl. Lasem No. 03, Oro-oro Dowo, Klojen, Kota Malang (@namu.guesthouse).
Proyek akhir mata kuliah Database (COMP6852004).

## Fitur

- **Cek ketersediaan** per tipe kamar dengan harga per malam (weekday, weekend,
  harga khusus) dan strip 14 malam; detail kamar dengan kalender bulanan.
- **Akun tamu** (Google atau email/password dengan verifikasi email): lihat
  kamar bebas, masuk saat memesan. Tombol profil di navbar untuk keluar.
- **Pemesanan**: data tamu, nomor kamar dipilih otomatis oleh
  database, kamar ditahan 2 jam sampai pembayaran QRIS/transfer masuk. Kalau
  kamar keburu habis, web menawarkan pilihan lain dari database.
- **Cek pesanan** dari daftar pesanan akun atau kode booking: ubah catatan dan jam tiba,
  batalkan, unduh bukti PDF, tulis ulasan setelah check-out.
- **Asisten Namu**: chatbot (Claude API) yang mengecek kamar, kalender, dan
  status pesanan langsung dari database. Tanpa API key atau saat kuota habis,
  otomatis pindah ke mode cepat (jawaban langsung dari database).
- **Panel staf**: dashboard hari ini, kalender kamar, reservasi (konfirmasi
  bayar, check-in + deposit, check-out), status kebersihan, tarif dan harga
  khusus (pemilik saja), reservasi walk-in.

## Teknologi

Next.js 16 (App Router, TypeScript, Cache Components), Tailwind CSS 4,
PostgreSQL (Neon) lewat `pg` dengan SQL tanpa ORM, Firebase Auth untuk staf,
`@react-pdf/renderer` untuk bukti PDF, `@anthropic-ai/sdk` untuk Asisten Namu,
deploy di Vercel.

## Database

13 tabel, 2 view, 3 trigger, dan 24 fungsi `nm_*` (ditambah 3 fungsi trigger)
di folder `db/`. Aturan penting dijaga langsung oleh database: kamar tidak bisa
dipesan dobel (exclusion constraint), kapasitas, harga per malam yang dikunci,
alur status, ulasan setelah check-out, harga khusus tidak bertumpuk, dan
pembayaran yang tidak tercatat ganda. Web tidak menghitung ulang harga atau
ketersediaan; semuanya memanggil fungsi database. Penjelasan lengkap ada di
`docs/DATABASE.md`.

```bash
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f db/schema.sql
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f db/seed.sql
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f db/functions.sql
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f db/test.sql   # harus berakhir "Semua tes lulus"
```

## Menjalankan

```bash
cp .env.example .env.local   # isi variabel di bawah
npm install
npm run dev                  # http://localhost:3000
npm run lint && npm run build
```

### Variabel lingkungan

| Variabel | Wajib | Keterangan |
|---|---|---|
| `DATABASE_URL` | Ya | Connection string Neon (pooled). Rahasia. |
| `DEMO_NOW` | Tidak | Waktu "sekarang" untuk presentasi, misalnya `2026-10-16T09:00:00+07:00`. Kosongkan untuk jam asli. |
| `DEMO_MODE` | Tidak | `true` = QR placeholder dan tombol simulasi bayar (belum ada payment gateway). |
| `ANTHROPIC_API_KEY` | Tidak | Untuk Asisten Namu. Kosong = mode cepat. Rahasia. |
| `NEXT_PUBLIC_FIREBASE_*` | Untuk login | Konfigurasi web Firebase (publik). |
| `FIREBASE_ADMIN_*` | Untuk login | Service account Firebase. Rahasia. |
| `CRON_SECRET` | Untuk deploy | Dipakai Vercel Cron untuk `/api/cron/expire`. Rahasia. |
| `PAYMENT_*` | Nanti | Payment gateway (Midtrans/Xendit), belum dipilih. |
| `NEXT_PUBLIC_NAMU_WA`, `NEXT_PUBLIC_*_URL` | Ya | Nomor WhatsApp dan link Maps, Traveloka, tiket.com, Instagram. |
| `ADMIN_DEV_EMAIL` | Tidak | Hanya `npm run dev`: masuk panel staf tanpa Firebase sebagai email staf ini. Tidak berlaku di production. |

Variabel rahasia tidak boleh memakai awalan `NEXT_PUBLIC_` dan tidak boleh di-commit.
Akun (Neon, Firebase, Claude API, Vercel) dan langkah deploy: `docs/SETUP.md`.

## Struktur

```
app/
  (site)/              Halaman tamu: beranda, kamar, kamar/[slug], pesan, bayar/[code], pesanan
  (site)/masuk         Masuk/daftar akun tamu (Firebase Auth)
  admin/login          Masuk staf (Firebase Auth)
  admin/(panel)/       Hari ini, kalender, reservasi, kamar dan tarif
  api/chat             Asisten Namu (tool ke database)
  api/receipt/[code]   PDF bukti pemesanan
  api/payments/webhook Notifikasi payment gateway (menolak semua sampai gateway dipasang)
  api/demo/pay         Simulasi bayar (hanya DEMO_MODE=true)
  api/cron/expire      Membatalkan pesanan yang lewat batas bayar
components/            Komponen UI (navbar, form, kartu, chat, admin)
lib/                   Koneksi DB, query per fitur, format Rupiah/tanggal, auth, chat
db/                    schema.sql, seed.sql, functions.sql, test.sql
docs/                  Spesifikasi layar, desain, API, database, chatbot, PDF, setup
design/                Artboard desain dan contoh PDF
public/photos/         Foto (sementara foto ilustrasi; ganti dengan foto asli Namu)
```

## Kelompok

| Anggota | Kontribusi |
|---|---|
| Nyoman Duta Gama Trinugraha Giri | Implementasi web dan database (Next.js, PostgreSQL, Firebase), deploy Vercel; integrasi LLM untuk Asisten Namu (chatbot Claude API yang mengecek kamar dan harga langsung dari database) |
| Christofer Djuhartono | Masukan fitur dan desain; verifikasi data harga, kamar, dan foto dari Traveloka (`docs/OPEN-QUESTIONS.md`) |
| Efraim Marvel Oentoro | Masukan fitur dan desain; penguji alur tamu (cari kamar, pesan, bayar, cek dan batalkan pesanan) dan Asisten Namu; dokumentasi pembagian kerja |
| Muhammad Fariel Mugeni | Masukan fitur dan desain; penguji panel admin (login staf, kalender, reservasi, check-in/out); skenario uji database (`db/test.sql`) |
