# Bahan desain

- `artboards/*.dc.html` — salinan tiap layar desain per 16 Oktober 2026. Ini HTML
  desain (bukan kode produksi): gaya ditulis inline, `{{...}}` adalah isian
  data contoh, `<sc-if>`/`<sc-for>` adalah kondisi dan perulangan. Baca untuk
  struktur, teks, ukuran, dan warna. Gambar `/_blob/...` tidak bisa dibuka di
  luar canvas; pakai foto di `public/photos/`.
- `receipt-sample.pdf` — contoh PDF bukti pemesanan.
- `receipt-reference.py` — skrip pembuat contoh PDF (acuan tata letak saja).

## Daftar artboard

| File | Layar | Route |
|---|---|---|
| `Main.dc.html` | Beranda + popup Asisten Namu | `/` |
| `C-Search.dc.html` | Cek ketersediaan | `/kamar` |
| `C-Room.dc.html` | Detail kamar | `/kamar/[slug]` |
| `C-Checkout.dc.html` | Data tamu dan pembayaran | `/pesan` |
| `C-Payment.dc.html` | QRIS dan konfirmasi (2 state) | `/bayar/[code]` |
| `C-Booking.dc.html` | Cek pesanan | `/pesanan` |
| `S-Unavailable.dc.html` | State kamar baru saja dipesan | bagian dari `/pesan` |
| `M-Home.dc.html` | Beranda HP + sheet Asisten Namu | `/` di 390 px |
| `M-Room.dc.html` | Detail kamar HP | `/kamar/[slug]` di 390 px |
| `M-Checkout.dc.html` | Data tamu HP | `/pesan` di 390 px |
| `M-Booking.dc.html` | Pesanan saya HP | `/pesanan` di 390 px |
| `A-Login.dc.html` | Masuk staf | `/admin/login` |
| `A-Dashboard.dc.html` | Admin hari ini | `/admin` |
| `A-Calendar.dc.html` | Kalender kamar | `/admin/kalender` |
| `A-Reservations.dc.html` | Reservasi | `/admin/reservasi` |
| `A-Rooms.dc.html` | Kamar dan tarif | `/admin/kamar` |
| `B-Brand.dc.html` | Sistem visual | — |

## Foto

Foto di desain adalah ilustrasi. Taruh foto asli Namu di `public/photos/`
dengan nama: `hero.jpg`, `namu-21-twin-1.jpg` … `-6.jpg`,
`namu-21-king-1.jpg` …, `namu-28-1.jpg` …, `fasilitas-*.jpg`. Sampai foto
asli ada, pakai warna latar `#1E1B18` dengan gradasi, jangan foto stok
yang terlihat seperti kamar Namu.
