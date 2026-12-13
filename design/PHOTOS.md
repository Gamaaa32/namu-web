# Foto desain → file di public/photos

Semua foto di artboard (`/_blob/<id>`) sudah diunduh ke `public/photos/`.
Saat membangun halaman, ganti `/_blob/<id>` dengan path di kolom kanan.

| ID di artboard | File | Isi | Dipakai di |
|---|---|---|---|
| `184b2a5b6acd4296109296b7bc893e8f` | `/photos/hero.jpg` | Fasad Namu dengan papan nama oranye | Hero Beranda (desktop + HP), latar halaman bayar, Brand |
| (foto baru) | `/photos/hero-wide.jpg` | Fasad Namu landscape dengan papan nama | Hero Beranda di layar ≥ 768 px (`<picture>`) |
| `ac1f37c8d3c781cc28cf8003780c04e9` | `/photos/namu-21-twin-1.jpg` | Kamar dua ranjang, dinding semen ekspos | Kartu Namu 21 Twin |
| `1398bdc727d98d97839e8a4cb2a18d6c` | `/photos/namu-21-king-1.jpg` | Kamar ranjang besar, lampu gantung | Kartu dan galeri Namu 21 King, ringkasan checkout |
| `0e81a526533b5dd8df8344e31568ddbc` | `/photos/namu-28-1.jpg` | Pintu kamar 103/105 di teras (belum ada foto interior Namu 28) | Kartu Namu 28 |
| `b1f4de81fc50f2c848d266c65f9d3e06` | `/photos/fasilitas-sarapan.jpg` | Ruang makan, meja marmer | "Yang kamu dapat", detail kamar |
| `4f8fc5846cc86ffd699b4c321aee3634` | `/photos/fasilitas-vertical-garden.jpg` | Vertical garden dan tanaman menjuntai di lorong | "Yang kamu dapat", detail kamar, header cek pesanan |
| `358c672b237f7d1dd923792d2059f6da` | `/photos/lokasi-malang.jpg` | Masjid berornamen biru di Malang | Seksi lokasi Beranda |
| `0b274e3ce0c1a124f1caf085a6462d39` | `/photos/latar-kamar.jpg` | Atrium dengan tanaman menjuntai | Latar login staf, header cek ketersediaan |

Catatan:
- Sejak Desember 2026 semua file di atas adalah **foto asli Namu** dari listing
  Traveloka, dipakai dengan izin pemilik. Resolusinya kecil, jadi diperbesar
  dengan Real-ESRGAN (x4plus) lalu dikecilkan ke maksimal 2000 px, JPG q82.
  `ILLUSTRATIVE` di `lib/photos.ts` sudah `false`.
- Galeri detail kamar butuh 6 foto per tipe (`namu-21-king-1.jpg` …
  `-6.jpg`). Sampai foto asli ada, pakai foto `-1` saja dan sembunyikan tombol
  "Lihat 6 foto".
- Pakai `next/image` (otomatis dikecilkan dan diubah ke WebP).
