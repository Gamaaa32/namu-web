# Sistem visual Namu

Gaya diwarisi dari desain sebelumnya (foto penuh, liquid glass, display tebal),
warnanya mengikuti oranye Namu. Acuan visual paling akurat tetap artboard di
`design/artboards/`. Board `B-Brand.dc.html` merangkum semua aturan di bawah.

## Warna

| Token | Hex | Pakai untuk |
|---|---|---|
| `--nm-orange` | `#EE8A3C` | Satu CTA per layar (teks di atasnya `--nm-ink`), aksen di latar gelap |
| `--nm-bata` | `#B4531A` | Link, ikon, teks oranye di latar terang |
| `--nm-ink` | `#1E1B18` | Teks utama, navbar admin, panel gelap |
| `--nm-beton` | `#F4F1EC` | Latar halaman |
| `--nm-line` | `#E2DCD3` | Garis, border input |
| `--nm-muted` | `#6B625A` | Teks kedua |
| `--nm-danger` | `#B4342F` | Batalkan |
| `--nm-ok` | `#146C43` | Teks "sisa kamar", sukses |
| `--nm-online` | `#4ADE80` | Titik status chatbot online |

Chip status reservasi (latar / teks):

| Status DB | Label UI | Latar | Teks |
|---|---|---|---|
| Pending | Menunggu bayar | `#FFF1BF` | `#6B5200` |
| Confirmed | Lunas | `#FBE7D6` | `#8A3E0F` |
| CheckedIn | Menginap | `#1E1B18` | `#FFFFFF` |
| CheckedOut | Selesai | `#E4EFE8` | `#146C43` |
| Cancelled | Dibatalkan | `#EEEAE4` | `#6B625A` |

## Tipografi

| Peran | Font | Detail |
|---|---|---|
| Display (H1, judul seksi, harga besar) | Unbounded 800 | Huruf biasa (kapital di awal kalimat, bukan kapital semua), `line-height: 0.9`, letter-spacing normal |
| Teks | Plus Jakarta Sans 400–800 | Ukuran dasar 17 px desktop, 16 px HP |
| Kode booking | JetBrains Mono 700 | `letter-spacing: 0.1em` |
| Logo sementara | Fredoka 700 | "namu" + "guesthouse" Fredoka 600 italic, rata kanan di bawahnya |

Ambil dari Google Fonts lewat `next/font/google`. Untuk PDF, pakai TTF statis
di `assets/fonts/` (lisensi OFL ada di folder yang sama).

## Resep kaca

Kaca hanya di atas foto, maksimal satu lapis. Di latar polos pakai kartu putih
atau arang.

```css
:root {
  --nm-orange: #EE8A3C; --nm-bata: #B4531A; --nm-ink: #1E1B18; --nm-beton: #F4F1EC;
  --nm-line: #E2DCD3; --nm-muted: #6B625A; --nm-danger: #B4342F; --nm-ok: #146C43;
}

/* chip kecil, tombol sekunder di atas foto */
.glass-chip {
  background: rgba(255,255,255,0.12);
  backdrop-filter: blur(16px) saturate(180%); -webkit-backdrop-filter: blur(16px) saturate(180%);
  border: 1px solid rgba(255,255,255,0.3);
  box-shadow: inset 0 1px 0 rgba(255,255,255,0.45);
}

/* navbar tamu, form pencarian di hero */
.glass-bar {
  background: linear-gradient(160deg, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0) 60%), rgba(255,255,255,0.08);
  backdrop-filter: blur(20px) saturate(180%); -webkit-backdrop-filter: blur(20px) saturate(180%);
  border: 1px solid rgba(255,255,255,0.28);
  box-shadow: inset 0 1px 0 rgba(255,255,255,0.5), 0 10px 30px rgba(0,0,0,0.25);
}

/* panel di atas foto: kartu ringkasan, konfirmasi bayar */
.glass-panel {
  background: linear-gradient(155deg, rgba(255,255,255,0.26) 0%, rgba(255,255,255,0.03) 35%, rgba(255,255,255,0) 60%), rgba(30,27,24,0.35);
  backdrop-filter: blur(28px) saturate(180%); -webkit-backdrop-filter: blur(28px) saturate(180%);
  border: 1px solid rgba(255,255,255,0.3);
  box-shadow: inset 0 1px 0 rgba(255,255,255,0.55), 0 30px 80px rgba(0,0,0,0.45);
}

/* dialog, popup chat, bottom sheet HP, tab bar HP */
.glass-panel-dark {
  background: linear-gradient(155deg, rgba(255,255,255,0.26) 0%, rgba(255,255,255,0.04) 35%, rgba(255,255,255,0) 60%), rgba(30,27,24,0.72);
  backdrop-filter: blur(30px) saturate(180%); -webkit-backdrop-filter: blur(30px) saturate(180%);
  border: 1px solid rgba(255,255,255,0.3);
  box-shadow: inset 0 1px 0 rgba(255,255,255,0.55), 0 24px 60px rgba(0,0,0,0.45);
}
```

Popup chat desktop memakai tint `rgba(30,27,24,0.62)`, sheet HP `0.68`.

## Bentuk dan jarak

- Lebar konten maksimal 1200 px, gutter 24 px desktop, 12–16 px HP.
- Radius: pil `999px`, tombol 14–18 px, kartu 22–26 px, panel besar 30–36 px.
- Tinggi tombol: 44 px minimum; CTA utama 52–56 px.
- Ikon: garis 1.9–2.4 px, `stroke-linecap: round`, 18–22 px.

## Gerak dan hover

Salin perilaku ini (dari helmet `Main.dc.html`):

```css
a, button, article, figure { transition: transform .25s cubic-bezier(.2,.7,.2,1), box-shadow .25s, background-color .2s, color .2s; }
.card-photo img { transition: transform .6s cubic-bezier(.2,.7,.2,1); }
@media (hover: hover) {
  .card:hover { transform: translateY(-4px); box-shadow: 0 18px 40px rgba(30,27,24,.16); }
  .card:hover img { transform: scale(1.06); }
  .btn:hover { transform: translateY(-2px); }
  .btn-primary:hover { box-shadow: 0 12px 28px rgba(238,138,60,.4); }
  .nav-glass a:not([aria-current]):hover { background: rgba(255,255,255,.16); color: #fff; }
  tbody tr:hover { background: #FAF7F3; }
}
.btn:active { transform: scale(.97); }
@keyframes nm-pop { from { opacity: 0; transform: translateY(12px) scale(.96) } to { opacity: 1; transform: none } }
@keyframes nm-in  { from { opacity: 0; transform: translateY(6px) } to { opacity: 1; transform: none } }
@keyframes nm-dot { 0%, 80%, 100% { opacity: .25 } 40% { opacity: 1 } }
@keyframes nm-ticker { from { transform: translateX(0) } to { transform: translateX(-50%) } }
@media (prefers-reduced-motion: reduce) { * { transition: none !important; animation: none !important; } }
```

## Format angka dan tanggal

- Rupiah: `Rp 840.000` (titik ribuan, tanpa desimal). Singkat di kartu HP: `Rp 840rb`.
- Tanggal: `Sab, 17 Okt` atau `Sabtu, 17 Oktober 2026`. Jam: `14.00` (titik).
- Rentang menginap: "Sab 17 sampai Sen 19 Okt" (bukan tanda hubung).
- Semua di `lib/format.ts` dengan `Intl` locale `id-ID`, zona `Asia/Jakarta`.

## Larangan

- Jangan memakai logo resmi Traveloka atau tiket.com; cukup nama teks + ikon panah keluar.
- Jangan teks oranye `#EE8A3C` di latar terang (kontras kurang).
- Jangan menumpuk kaca di atas kaca, jangan kaca di latar polos.
- Jangan lebih dari satu tombol oranye per layar.
