# Yang masih perlu dikonfirmasi ke Namu

Selama belum ada jawaban, web memakai placeholder dalam [KURUNG SIKU] atau data
contoh di seed. Setelah dapat jawaban, ubah di satu tempat (konfigurasi atau
seed) dan coret dari daftar ini.

| # | Hal | Dipakai di | Sementara |
|---|---|---|---|
| 1 | Harga weekday dan weekend tiap tipe | `room_type` di seed | 350/395, 395/445, 595/675 ribu |
| 2 | Jumlah kamar per tipe dan nomornya | `room` di seed | Twin 2, King 2, Namu 28 1 |
| 3 | Konfigurasi kasur Namu 28 | `room_type.bed_config` | 2 queen bed, 4 tamu |
| 4 | Kebijakan pembatalan dan batas waktunya | Beranda, Checkout, chatbot, `nm_cancel_booking(p_min_hours)` | Diputuskan kelompok (Desember 2026): tidak ditampilkan di web. Batas batal online tetap 24 jam di `nm_cancel_booking` |
| 5 | Uang kamar dikembalikan saat batal? Berapa persen? | Admin, kebijakan | Diproses manual |
| 6 | Nomor WhatsApp resepsionis | Navbar, footer, chatbot, PDF | Terjawab: 0877-4546-7071 (Desember 2026) |
| 7 | Payment gateway (Midtrans / Xendit) dan NMID QRIS | `/bayar`, webhook | Mode demo |
| 8 | Harga khusus (Natal, libur panjang, event kampus) | `rate_override` | Natal–Tahun Baru |
| 9 | Foto asli tiap tipe kamar, fasilitas, gedung | `public/photos/` | Foto ilustrasi |
| 10 | File logo asli (SVG/PNG) | Navbar, PDF | Wordmark Fredoka |
| 11 | Isi sarapan dan jamnya | Beranda, chatbot | Kopi, teh, roti dan selai |
| 12 | Email dan nama akun staf | `staff` | Email Google anggota kelompok untuk demo (nyomang32@, djuhartonochristofer@, efraimmarvel184@, fareillll914@ Owner; nyomangam32@ Resepsionis) |
| 13 | Deposit Rp 50.000 masih berlaku? | Semua halaman, `nm_check_in` | Rp 50.000 |
| 14 | Rating dan jumlah ulasan Google terbaru | Beranda | 4,8 / 577 |
| 15 | Domain web | Vercel | `*.vercel.app` |
