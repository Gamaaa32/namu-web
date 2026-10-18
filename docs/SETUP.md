# Setup akun dan deploy

Semua resource di sini BARU. Tidak ada yang dipakai bersama YukPadel.

## 0. Yang perlu ada di laptop

- Node.js 20 atau lebih baru dan git.
- `psql` untuk menjalankan file SQL (macOS: `brew install libpq`; Windows:
  installer PostgreSQL, centang "Command Line Tools" saja).

## 1. Folder dan repo

```bash
# di luar folder yukpadel
unzip namu-web-starter.zip
mv namu-web-starter namu-web
cd namu-web
git init && git add . && git commit -m "Paket awal: database, dokumen, desain"
```

Buat repo baru di GitHub bernama `namu-web` (private), undang 3 anggota lain,
lalu `git remote add origin ...` dan `git push -u origin main`.

## 2. Database (Neon)

1. Buka https://neon.tech (atau Vercel → Storage → Neon setelah langkah 5),
   buat project **namu-web**, region Singapore.
2. Salin connection string **pooled** ke `.env.local` sebagai `DATABASE_URL`.
3. Jalankan:

```bash
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f db/schema.sql
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f db/seed.sql
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f db/functions.sql
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f db/test.sql
```

Baris terakhir harus "Semua tes lulus. Database tidak berubah (ROLLBACK)."
`test.sql` memakai perintah psql (`\set`, `\echo`), jadi jalankan lewat psql,
bukan SQL Editor web.

Saran: buat branch Neon `dev` untuk eksperimen, `main` untuk demo.

## 3. Firebase (login staf dan akun tamu)

1. https://console.firebase.google.com → Add project → **namu-web** (Analytics tidak perlu).
2. Authentication → Sign-in method → aktifkan **Google** dan **Email/Password**.
3. Project settings → General → Add app → Web → salin config ke
   `NEXT_PUBLIC_FIREBASE_*`.
4. Project settings → Service accounts → Generate new private key → isi
   `FIREBASE_ADMIN_*`. File JSON-nya jangan dimasukkan ke repo.
5. Authentication → Settings → Authorized domains → tambahkan domain Vercel
   setelah deploy.
6. Authentication → Templates: ubah bahasa ke Indonesia (email verifikasi dan
   reset password untuk akun tamu).
7. Ganti email di tabel `staff` dengan email staf yang asli (atau email
   anggota kelompok untuk demo).

## 4. Claude API (Asisten Namu)

1. https://platform.claude.com → masuk → Billing: isi kredit (atau pakai
   kredit API bawaan paket kalau ada).
2. Pasang batas belanja (spend limit) bulanan yang kecil di pengaturan Console.
3. Buat API key baru bernama **namu-web** → salin ke `ANTHROPIC_API_KEY` di
   `.env.local` dan Vercel. Jangan pakai key dari penjual pihak ketiga.
4. Tanpa key pun web tetap jalan: chatbot otomatis memakai mode cepat.

## 5. Vercel

1. https://vercel.com → Add New → Project → import repo **namu-web** (BUKAN
   repo YukPadel). Framework: Next.js.
2. Settings → Environment Variables: isi semua dari `.env.example`
   (Production dan Preview). Untuk demo, `DEMO_NOW` dan `DEMO_MODE=true`.
3. Deploy. Tambahkan domain `*.vercel.app` ke Firebase Authorized domains.
4. Cron (opsional, harian di Hobby) di `vercel.json`:

```json
{ "crons": [{ "path": "/api/cron/expire", "schedule": "0 17 * * *" }] }
```

## Cek bahwa YukPadel aman

- [ ] Folder lokal berbeda (`namu-web/`), remote git menunjuk ke repo `namu-web`.
- [ ] Project Vercel berbeda, domain berbeda.
- [ ] `DATABASE_URL` menunjuk ke database Neon project `namu-web`.
- [ ] Firebase project `namu-web`, bukan project YukPadel.
- [ ] Editor dan terminal dibuka di folder `namu-web/`.
