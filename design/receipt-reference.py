"""Acuan tata letak PDF bukti pemesanan Namu (BUKAN bagian dari web).

Membuat design/receipt-sample.pdf dengan reportlab, supaya implementasi
@react-pdf/renderer di web bisa meniru ukuran, warna, dan urutan isinya.
Data di sini contoh statis; di web semuanya dari nm_receipt(kode, email).

    pip install reportlab
    python design/receipt-reference.py assets/fonts design/receipt-sample.pdf
"""
import sys
from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.colors import HexColor
from reportlab.graphics.barcode.qr import QrCodeWidget
from reportlab.graphics.shapes import Drawing
from reportlab.graphics import renderPDF

F = sys.argv[1]
OUT = sys.argv[2]
for name, file in [("Display", "Unbounded-800"), ("Body", "Jakarta-400"), ("Semi", "Jakarta-600"),
                   ("Bold", "Jakarta-800"), ("Logo", "Fredoka-700"), ("Mono", "Mono-700")]:
    pdfmetrics.registerFont(TTFont(name, f"{F}/{file}.ttf"))

INK, ORANGE, BATA = HexColor("#1E1B18"), HexColor("#EE8A3C"), HexColor("#B4531A")
BETON, LINE, MUTED = HexColor("#F4F1EC"), HexColor("#E2DCD3"), HexColor("#6B625A")
CHIP_BG, CHIP_FG, WHITE = HexColor("#FBE7D6"), HexColor("#8A3E0F"), HexColor("#FFFFFF")

W, H = A4
M = 40
c = canvas.Canvas(OUT, pagesize=A4)
c.setTitle("Bukti pemesanan Namu Guesthouse R4KS2N")
c.setAuthor("Namu Guesthouse")
c.setSubject("Bukti pemesanan dan pembayaran")

# ---- header band
band = 128
c.setFillColor(INK)
c.rect(0, H - band, W, band, stroke=0, fill=1)
c.setFillColor(ORANGE)
c.setFont("Logo", 40)
c.drawString(M, H - 70, "namu")
lw = c.stringWidth("namu", "Logo", 40)
c.saveState()
c.translate(M + lw - 2, H - 86)
c.transform(1, 0, 0.2, 1, 0, 0)  # faux italic
c.setFont("Logo", 12)
c.drawRightString(0, 0, "guesthouse")
c.restoreState()

c.setFillColor(WHITE)
c.setFont("Display", 17)
c.drawRightString(W - M, H - 58, "BUKTI PEMESANAN")
c.setFont("Body", 9.5)
c.setFillColor(HexColor("#CFC7BD"))
c.drawRightString(W - M, H - 76, "Diterbitkan Jum, 16 Okt 2026, 09.05 WIB")
c.drawRightString(W - M, H - 90, "Jl. Lasem No. 03, Oro-oro Dowo, Klojen, Malang")

# ---- booking code card
y = H - band - 22
card_h = 118
c.setFillColor(BETON)
c.roundRect(M, y - card_h, W - 2 * M, card_h, 16, stroke=0, fill=1)
c.setFillColor(MUTED)
c.setFont("Semi", 10)
c.drawString(M + 20, y - 28, "Kode booking")
c.setFillColor(BATA)
c.setFont("Mono", 38)
c.drawString(M + 18, y - 68, "R4KS2N")
code_w = c.stringWidth("R4KS2N", "Mono", 38)
# status chip
chip_x = M + 20 + code_w + 14
c.setFillColor(CHIP_BG)
c.roundRect(chip_x, y - 66, 62, 22, 11, stroke=0, fill=1)
c.setFillColor(CHIP_FG)
c.setFont("Bold", 10)
c.drawCentredString(chip_x + 31, y - 58.5, "LUNAS")
c.setFillColor(MUTED)
c.setFont("Body", 9.5)
c.drawString(M + 20, y - 90, "Tunjukkan kode atau QR ini saat check-in.")
c.drawString(M + 20, y - 104, "Nomor kamar diberikan resepsionis saat kamu tiba.")
# QR
qr = QrCodeWidget("NAMU-R4KS2N")
b = qr.getBounds()
size = 78
d = Drawing(size, size, transform=[size / (b[2] - b[0]), 0, 0, size / (b[3] - b[1]), 0, 0])
d.add(qr)
c.setFillColor(WHITE)
c.roundRect(W - M - size - 26, y - card_h + 16, size + 12, size + 12, 10, stroke=0, fill=1)
renderPDF.draw(d, c, W - M - size - 20, y - card_h + 22)

# ---- helpers
def section(title, top):
    c.setFillColor(INK)
    c.setFont("Display", 11)
    c.drawString(M, top, title.upper())
    c.setStrokeColor(LINE)
    c.setLineWidth(1)
    c.line(M, top - 9, W - M, top - 9)
    return top - 30

def field(x, top, label, value, sub=None):
    c.setFillColor(MUTED)
    c.setFont("Semi", 9)
    c.drawString(x, top, label)
    c.setFillColor(INK)
    c.setFont("Bold", 12)
    c.drawString(x, top - 17, value)
    if sub:
        c.setFillColor(MUTED)
        c.setFont("Body", 9)
        c.drawString(x, top - 31, sub)

# ---- stay
y = section("Detail menginap", y - card_h - 30)
col = (W - 2 * M) / 3
field(M, y, "Tipe kamar", "Namu 21 King", "1 king bed, 21 m²")
field(M + col, y, "Check-in", "Sab, 17 Okt 2026", "Mulai 14.00")
field(M + 2 * col, y, "Check-out", "Sen, 19 Okt 2026", "Sebelum 12.00")
y -= 50
field(M, y, "Lama menginap", "2 malam")
field(M + col, y, "Tamu", "2 dewasa")
field(M + 2 * col, y, "Sarapan", "Termasuk, 2 orang")

# ---- guest
y = section("Pemesan", y - 50)
field(M, y, "Nama", "Sari Pratiwi")
field(M + col, y, "Email", "sari.pratiwi@gmail.com")
field(M + 2 * col, y, "WhatsApp", "0812 3456 7890")

# ---- payment
y = section("Rincian pembayaran", y - 48)
rows = [("Sab, 17 Okt 2026", "Malam akhir pekan", "Rp 445.000"),
        ("Min, 18 Okt 2026", "Malam biasa", "Rp 395.000")]
for d1, d2, amt in rows:
    c.setFillColor(INK)
    c.setFont("Semi", 11)
    c.drawString(M, y, d1)
    c.setFillColor(MUTED)
    c.setFont("Body", 10)
    c.drawString(M + col, y, d2)
    c.setFillColor(INK)
    c.setFont("Semi", 11)
    c.drawRightString(W - M, y, amt)
    c.setStrokeColor(LINE)
    c.line(M, y - 10, W - M, y - 10)
    y -= 26
# total bar
c.setFillColor(INK)
c.roundRect(M, y - 34, W - 2 * M, 44, 12, stroke=0, fill=1)
c.setFillColor(WHITE)
c.setFont("Bold", 11)
c.drawString(M + 16, y - 16, "Total dibayar")
c.setFillColor(ORANGE)
c.setFont("Display", 16)
c.drawRightString(W - M - 16, y - 18, "Rp 840.000")
y -= 50
c.setFillColor(MUTED)
c.setFont("Body", 9.5)
c.drawString(M, y, "Metode: QRIS  ·  Dibayar Jum, 16 Okt 2026, 09.05 WIB  ·  Ref. [ID TRANSAKSI DARI PAYMENT GATEWAY]")

# ---- arrival box
y -= 22
box_h = 90
c.setFillColor(BETON)
c.roundRect(M, y - box_h, W - 2 * M, box_h, 14, stroke=0, fill=1)
c.setFillColor(INK)
c.setFont("Display", 10.5)
c.drawString(M + 18, y - 24, "SAAT TIBA")
c.setFont("Body", 10)
lines = ["Bawa KTP sesuai nama pemesan.",
         "Siapkan deposit Rp 50.000, tunai atau debit. Dikembalikan saat check-out.",
         "Parkir mobil di gang depan, muat 4–5 mobil. Kabari kami jika membawa mobil."]
ly = y - 42
for t in lines:
    c.setFillColor(ORANGE)
    c.circle(M + 22, ly + 3.5, 2.5, stroke=0, fill=1)
    c.setFillColor(INK)
    c.drawString(M + 32, ly, t)
    ly -= 16

# ---- footer
c.setStrokeColor(LINE)
c.line(M, 74, W - M, 74)
c.setFillColor(MUTED)
c.setFont("Body", 8.5)
c.drawString(M, 58, "Dokumen ini dibuat otomatis oleh sistem Namu Guesthouse dan sah tanpa tanda tangan.")
c.drawString(M, 45, "Pertanyaan atau perubahan pesanan: WhatsApp [NOMOR WA NAMU]  ·  Instagram @namu.guesthouse")
c.setFillColor(ORANGE)
c.setFont("Logo", 14)
c.drawRightString(W - M, 48, "namu")

c.showPage()
c.save()
