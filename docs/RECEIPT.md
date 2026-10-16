# PDF bukti pemesanan

Tombol "Unduh bukti (PDF)" ada di halaman konfirmasi bayar (`/bayar/[code]`)
dan di Cek pesanan setelah lunas. Contoh hasil: `design/receipt-sample.pdf`.

## Route `GET /api/receipt/[code]`

- Email diambil dari cookie httpOnly yang diset setelah checkout atau setelah
  Cek pesanan berhasil (bukan dari query string, supaya link tidak bocor).
- Data: `SELECT nm_receipt($1, $2)` → JSON. `NULL` → 404.
- Hanya kalau `balance_due = 0` dan status `Confirmed`, `CheckedIn`, atau
  `CheckedOut`. Pending → 409 "Selesaikan pembayaran dulu".
- Header: `Content-Type: application/pdf`,
  `Content-Disposition: attachment; filename="Bukti-Namu-<KODE>.pdf"`,
  `Cache-Control: private, no-store`.
- Render dengan `@react-pdf/renderer` (`renderToBuffer`). Daftarkan font dari
  `assets/fonts/` (Unbounded-800, Jakarta-400/600/800, Fredoka-700, Mono-700).
- QR berisi `NAMU-<KODE>` (paket `qrcode` → data URL PNG).

## Isi dan tata letak (A4, satu halaman)

1. Pita gelap `#1E1B18`: logo "namu / guesthouse" oranye kiri; kanan
   "BUKTI PEMESANAN" (Unbounded), tanggal terbit, alamat.
2. Kartu beton `#F4F1EC`: "Kode booking", kode besar mono bata `#B4531A`, chip
   status (LUNAS = `#FBE7D6` / `#8A3E0F`), dua baris instruksi, QR di kanan.
3. **Detail menginap** (3 kolom): tipe kamar + kasur + luas, check-in (mulai
   14.00), check-out (sebelum 12.00), lama menginap, tamu, sarapan.
   Nomor kamar hanya kalau `room.room_name` tidak null.
4. **Pemesan**: nama, email, WhatsApp.
5. **Rincian pembayaran**: satu baris per `night_rates` (tanggal, label
   "Malam akhir pekan" / "Malam biasa" / nama harga khusus, nominal), bar
   gelap "Total dibayar" dengan angka oranye, baris metode + waktu bayar +
   `gateway_ref`.
6. Kotak "SAAT TIBA": KTP, deposit Rp 50.000, parkir.
7. Footer: "Dokumen ini dibuat otomatis oleh sistem Namu Guesthouse dan sah
   tanpa tanda tangan.", WhatsApp `[NOMOR WA NAMU]`, Instagram, logo kecil.

Label malam dari database: `Biasa` → "Malam biasa", `Akhir pekan` → "Malam
akhir pekan", selain itu tampilkan apa adanya.

`design/receipt-reference.py` adalah skrip Python (reportlab) yang membuat
contoh PDF. Hanya acuan tata letak dan ukuran, tidak dipakai di web.
