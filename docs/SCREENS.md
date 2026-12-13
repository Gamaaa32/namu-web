# Spesifikasi layar

Setiap layar punya artboard di `design/artboards/`. Angka contoh di bawah
berlaku saat `DEMO_NOW=2026-10-16T09:00:00+07:00` dengan `db/seed.sql`, dan
dipakai untuk mengecek bahwa web menampilkan data yang benar.

Desktop = 1280 px, HP = 390 px. Satu halaman responsif melayani keduanya;
artboard `M-*` menunjukkan susunan di HP (tab bar bawah: Beranda, Kamar,
Pesanan, Tanya).

Sebelum query ketersediaan apa pun, panggil `nm_expire_pending(now)` supaya
pesanan Pending yang lewat batas bayar tidak ikut memblok kamar.

---

## 1. Beranda `/` — `Main.dc.html`, `M-Home.dc.html`

**Navbar (kaca, di atas foto hero):** logo kiri; menu tengah (Kamar, Fasilitas,
Lokasi, Cek pesanan) lebar maks 640 px; kanan satu kapsul kaca berisi ikon
WhatsApp (link `https://wa.me/<NAMU_WA>`), garis pemisah, "Traveloka" dan
"tiket.com" (tab baru, URL di `.env`: `NEXT_PUBLIC_TRAVELOKA_URL`,
`NEXT_PUBLIC_TIKET_URL`).

**Hero:** foto penuh, H1 "TENANG DI TENGAH KOTA", subjudul, form pencarian
kaca (check-in, check-out, tamu 1–4, tombol oranye "Cek kamar" → `/kamar?in=&out=&tamu=`).
Default tanggal: besok sampai lusa.

**Kartu "Malam ini":** `nm_availability(today, today+1, 1)`; ambil tipe yang
`rooms_free > 0`. Contoh: "Sisa 1 kamar, Namu 21 King, Rp 445.000 untuk malam
Jumat." Kalau penuh semua: "Malam ini penuh. Cek tanggal lain."

**Ticker fasilitas** (animasi geser, berhenti saat hover).

**"Tiga tipe kamar":** 3 kartu dari `room_type` + jumlah kamar dari `room`.
"Mulai Rp 350rb/malam" = `base_rate`.

**"Yang kamu dapat"**, **lokasi** (peta Google embed, link Maps), **"Kata tamu"**
dari `nm_public_reviews(4)` (bintang oranye, nama "Kevin H.", kota, tipe
kamar, bulan menginap). Rating Google 4,8 / 577 ulasan statis di konfigurasi.

**"Sebelum kamu datang":** papan 3 kolom bernomor (check-in/out, deposit,
pembayaran) dan satu baris aturan rumah. Kebijakan pembatalan tidak ditampilkan.

**Footer:** 4 kolom (brand, alamat, menu, kontak termasuk Namu di Traveloka dan
tiket.com) + baris © dan kredit kelompok.

**Asisten Namu:** tombol melayang kanan bawah "Tanya Namu" membuka popup kaca
400×620 (lihat `docs/CHATBOT.md`). Di HP: tab "Tanya" membuka sheet kaca di
atas tab bar. Bukan halaman terpisah.

## 2. Cek ketersediaan `/kamar` — `C-Search.dc.html`

- Form tanggal + tamu di atas (kaca). Ringkasan: "2 malam: Sabtu (tarif
  weekend) dan Minggu. Harga sudah termasuk sarapan."
- Daftar dari `nm_availability(in, out, tamu)` (urutan dari DB).
- Tiap kartu: foto, nama, chip sisa kamar, meta (kasur, tamu, luas), strip
  14 malam dari `nm_type_calendar(type_id, in, 14)`: tiap malam titik sejumlah
  kamar kosong, "Penuh" kalau 0, malam pilihan disorot.
- Total dari `stay_total`, rincian per malam dari `nm_night_breakdown`.
- Tombol "Pilih tipe ini" → `/kamar/[slug]?in&out&tamu`.
- Tipe penuh: kartu redup, alasan, dan tombol "Pakai Sen 19 sampai Rab 21 Okt",
  yaitu baris `nm_alternatives` dengan `type_id` yang sama (tipe sama, tanggal
  digeser). Tipe lain di tanggal yang sama sudah tampil sebagai kartu biasa.
- Contoh 17–19 Okt, 2 tamu: King sisa 1 Rp 840.000, Twin sisa 1 Rp 745.000,
  Namu 28 penuh.

## 3. Detail kamar `/kamar/[slug]` — `C-Room.dc.html`, `M-Room.dc.html`

- Galeri (6 foto), nama, deskripsi, kasur, kapasitas, luas, fasilitas dari
  `room_type_amenity`.
- Kalender bulan: `nm_type_calendar(type_id, awal_bulan, jumlah_hari)`;
  sel menampilkan harga per malam, "Tinggal 1 kamar", atau "Penuh".
- Tabel tarif: weekday, weekend, harga khusus dari `rate_override` yang akan datang.
- Panel ringkasan (sticky di desktop): tanggal, tamu, rincian per malam
  (`nm_night_breakdown`), sarapan termasuk, total, CTA oranye "Pesan kamar ini"
  → `/pesan?type&in&out&tamu`. Catatan: belum ditagih, deposit Rp 50.000 di tempat.

## 4. Data tamu `/pesan` — `C-Checkout.dc.html`, `M-Checkout.dc.html`

- Wajib masuk akun tamu (lihat 6a). Belum masuk → `/masuk?next=/pesan?...`.
- Stepper 1 Pilih kamar, 2 Data tamu, 3 Bayar.
- Form: nama sesuai KTP (diisi awal dari akun), email (terkunci = email akun), WhatsApp, kota (opsional), perkiraan jam tiba
  (14.00–16.00, 16.00–18.00, 18.00–21.00, setelah 21.00 → simpan jam awal
  sebagai `arrival_time`), permintaan khusus (maks 300 karakter), metode bayar
  (QRIS / Transfer bank VA), centang aturan menginap.
- Validasi di server action juga (jangan percaya form).
- Submit: `nm_create_reservation(...)`.
  - 1 baris → buat transaksi di payment gateway (atau mode demo) → redirect
    `/bayar/[code]`.
  - 0 baris atau error `23P01` → tampilkan state **kamar baru saja habis**
    (`S-Unavailable.dc.html`) dengan dua pilihan dari `nm_alternatives`.
- Contoh: Sari Pratiwi, King 17–19 Okt → Kamar 03, Rp 840.000, ditahan sampai 11.02.

## 5. QRIS dan konfirmasi `/bayar/[code]` — `C-Payment.dc.html`

Wajib masuk akun tamu; hanya pesanan dengan email akun itu yang terbuka.

**Menunggu:** QR dari gateway (`[QRIS DARI PAYMENT GATEWAY]`), NMID, total,
hitung mundur sampai `expires_at`, langkah bayar. Halaman polling
`nm_lookup_booking` tiap 5 detik. Di `DEMO_MODE` ada tombol garis putus
"Simulasikan pembayaran berhasil (demo)" → `POST /api/demo/pay`.

**Lunas:** ikon centang, "SAMPAI JUMPA SABTU, SARI", info terkirim ke email/WA,
kode booking besar (mono, oranye), 4 kotak ringkasan, tombol:
"Lihat pesanan" (oranye), "Arah ke Namu" (Google Maps), "Unduh bukti (PDF)"
(`/api/receipt/[code]`, lihat `docs/RECEIPT.md`). Di bawahnya baris
"Namu juga ada di aplikasi travel" dengan tombol kaca Traveloka dan tiket.com.

**Kedaluwarsa:** kalau status Cancelled karena lewat batas: "Waktu bayar habis",
tombol cari lagi.

## 6. Cek pesanan `/pesanan` — `C-Booking.dc.html`, `M-Booking.dc.html`

- Wajib masuk akun tamu. Email yang dipakai selalu email akun.
- Daftar "Pesananmu": semua pesanan dengan email akun (`v_reservation`), klik untuk membuka.
- Form kode booking (6 huruf, otomatis kapital) → `nm_lookup_booking(kode, email akun)`.
- Tidak ditemukan: pesan + link WhatsApp.
- Ditemukan: tiket tanggal, chip status, timeline (dipesan, lunas, check-in,
  check-out), rincian harga dari `nm_receipt(...).night_rates`, nomor kamar
  ("Diberikan resepsionis saat check-in" sampai CheckedIn), sarapan.
- Catatan untuk resepsionis + jam tiba: tombol Ubah/Simpan →
  `nm_update_booking_note`.
- "Batalkan pesanan" (merah, dialog konfirmasi) → `nm_cancel_booking`; tangani
  `cancel_window` dan `cancel_status` dengan pesan + link WA.
- "Unduh bukti (PDF)" kalau sudah lunas.
- Ulasan: terkunci sampai CheckedOut, lalu form bintang + komentar →
  `nm_submit_review`.
- Contoh: JT8WE5 / hendra.gunawan@gmail.com → Namu 21 Twin, 16–18 Okt, Rp 790.000.

## 6a. Masuk tamu `/masuk`

- Melihat beranda, daftar kamar, dan detail kamar tidak perlu akun. Memesan
  (`/pesan`) dan Cek pesanan (`/pesanan`) wajib masuk; `?next=` membawa
  tamu kembali ke halaman tadi (hanya path di situs sendiri).
- Firebase Auth: Google, atau email/password (Daftar → link verifikasi dikirim
  ke email → baru bisa masuk; ada Kirim ulang dan Lupa password).
- Akun dicocokkan ke `guest` lewat email yang **sudah terverifikasi**
  (`guest.email` UNIQUE). Skema database tidak berubah.
- Cookie sesi httpOnly `nm_guest` (14 hari), terpisah dari sesi staf. Keluar
  menghapus `nm_guest` dan `nm_booking`.
- Navbar kanan: "Masuk" atau tombol profil (inisial + nama) → menu nama/email,
  Pesananku, Keluar.

## 7. Admin masuk `/admin/login` — `A-Login.dc.html`

Firebase Auth (Google atau email/password). Setelah login, server memverifikasi
ID token dengan `firebase-admin`, mencocokkan email ke tabel `staff`, lalu
mengisi `firebase_uid` kalau masih kosong. Email tidak ada di `staff` → tolak.
Tidak ada pendaftaran publik.

## 8. Admin hari ini `/admin` — `A-Dashboard.dc.html`

- Angka dari `nm_dashboard(now)`: terisi malam ini "4 dari 5" (+ kamar kosong),
  tiba/pulang "2 / 1", menunggu bayar Rp 1.235.000 (2 reservasi, batas 09.30
  dan 10.10), pembayaran Oktober Rp 9.215.000.
- Daftar tamu datang/pulang hari ini (`v_reservation`) dengan tombol aksi
  Check-in / Check-out.
- "Perlu tindakan": kamar `housekeeping = 'Dibersihkan'` (tombol "Tandai siap"
  → `UPDATE room SET housekeeping = 'Siap'`), pending dengan tombol "Ingatkan
  via WA" (link wa.me berisi pesan) dan "Batalkan".
- Grafik 14 malam dari `nm_occupancy(today, 14)`: "12 dari 70 kamar-malam".
- "Tambah reservasi walk-in": dialog → `nm_create_reservation` lalu
  `nm_confirm_payment(id, 'Tunai', now)`.

## 9. Kalender kamar `/admin/kalender` — `A-Calendar.dc.html`

Grid 5 kamar × 14 malam dari `nm_room_calendar(dari, 14)`, blok berwarna per
status, nama tamu, panah kalau mulai sebelum jendela. Klik blok → detail di
`/admin/reservasi?id=`. Navigasi minggu sebelum/sesudah.

## 10. Reservasi `/admin/reservasi` — `A-Reservations.dc.html`

Tabel `v_reservation` dengan cari (nama, email, kode) dan filter status.
Panel detail kanan: tamu, kontak, kamar, tanggal, pembayaran, permintaan,
tombol sesuai status: Konfirmasi bayar (`nm_confirm_payment`), Check-in +
deposit (`nm_check_in`), Check-out + kembalikan deposit (`nm_check_out`),
Batalkan (`UPDATE ... status = 'Cancelled'`). Error `status_flow` ditampilkan
sebagai pesan.

## 11. Kamar dan tarif `/admin/kamar` — `A-Rooms.dc.html` (Owner saja)

- Status kebersihan per kamar (Siap / Dibersihkan / Perbaikan).
- Tabel tarif dasar per tipe (weekday, weekend), tombol Simpan per baris.
  Catatan: tarif baru hanya untuk pesanan berikutnya (sudah dijamin
  `reservation_night`).
- Daftar harga khusus + form tambah; error `23P01` → "tanggalnya bertumpuk".
- Resepsionis hanya boleh mengubah kebersihan.

## Layar yang tidak perlu dibuat

- Halaman chat terpisah (sudah diganti popup/sheet).
