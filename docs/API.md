# Server: koneksi database, actions, dan route

## `lib/db.ts`

```ts
import { Pool } from 'pg';

// Neon: pakai connection string "pooled". Satu Pool per instance serverless.
const globalForPg = globalThis as unknown as { pgPool?: Pool };
export const pool = globalForPg.pgPool ?? new Pool({ connectionString: process.env.DATABASE_URL, max: 5 });
if (process.env.NODE_ENV !== 'production') globalForPg.pgPool = pool;

export async function q<T>(sql: string, params: unknown[] = []): Promise<T[]> {
  const { rows } = await pool.query(sql, params);
  return rows as T[];
}
```

- Selalu parameter `$1, $2, ...`. Tidak pernah menyambung string SQL.
- Setiap koneksi menjalankan `SET TIME ZONE 'Asia/Jakarta'` (atau set di
  connection string `options=-c%20timezone%3DAsia/Jakarta`).
- `DECIMAL` datang sebagai string dari `pg`; ubah ke number di `lib/format.ts`.
- Error: baca `err.code` (SQLSTATE) dan `err.constraint`, petakan ke pesan di
  `db/README.md`.

## `lib/now.ts`

```ts
export const now = () => (process.env.DEMO_NOW ? new Date(process.env.DEMO_NOW) : new Date());
```

Semua panggilan fungsi DB yang punya `p_now` memakai ini.

## Server Actions (form)

| Action | SQL | Catatan |
|---|---|---|
| `searchRooms(in, out, guests)` | `nm_expire_pending($now)`; `nm_availability` | Juga dipakai Beranda |
| `createReservation(form)` | `nm_create_reservation(...)` | 0 baris → state kamar habis + `nm_alternatives` |
| `findBooking(code)` | `nm_lookup_booking` | Email dari akun yang login; cookie httpOnly `nm_booking` = pesanan yang sedang dibuka, 2 jam |
| `updateNote(arrival, request)` | `nm_update_booking_note` | Kode dari cookie, harus milik akun yang login |
| `cancelBooking()` | `nm_cancel_booking($code, $email, $now)` | Tangani `cancel_window`, `cancel_status` |
| `submitReview(rating, comment)` | `nm_submit_review` | |
| Admin `confirmPayment(id, method)` | `nm_confirm_payment` | Staf saja |
| Admin `checkIn(id, depositMethod)` | `nm_check_in` | |
| Admin `checkOut(id)` | `nm_check_out` | |
| Admin `cancelReservation(id)` | `UPDATE reservation SET status='Cancelled', expires_at=NULL WHERE reservation_id=$1` | Trigger menjaga alur |
| Admin `setHousekeeping(roomId, value)` | `UPDATE room SET housekeeping=$2 WHERE room_id=$1` | |
| Owner `updateRates(typeId, base, weekend)` | `UPDATE room_type SET ...` | CHECK weekend ≥ base |
| Owner `addOverride(...)` | `INSERT INTO rate_override ...` | `23P01` → bertumpuk |
| Admin `walkIn(form)` | `nm_create_reservation` lalu `nm_confirm_payment(id,'Tunai',now)` | Satu transaksi |

Setiap action admin memanggil `requireStaff(role?)` dari `lib/auth.ts`
(verifikasi cookie sesi Firebase dengan `firebase-admin`, cocokkan ke `staff`).

## Route handlers

| Route | Isi |
|---|---|
| `POST /api/chat` | Lihat `docs/CHATBOT.md` |
| `GET /api/receipt/[code]` | Lihat `docs/RECEIPT.md` |
| `POST /api/payments/webhook` | Verifikasi tanda tangan gateway → cari reservasi dari order id (= `booking_code`) → `nm_confirm_payment(id, method, now, gateway_ref)`. `23505` di `gateway_ref` = webhook ganda, balas 200. Status bukan Pending (0 baris) = balas 200 juga. |
| `POST /api/demo/pay` | Hanya kalau `DEMO_MODE=true`: `nm_confirm_payment(id, 'QRIS', now, 'DEMO-' \|\| code)` |
| `GET /api/cron/expire` | Cek header `Authorization: Bearer $CRON_SECRET` → `nm_expire_pending(now)` |

Vercel Hobby hanya mengizinkan cron harian, jadi `nm_expire_pending` juga
dipanggil di awal setiap pencarian dan checkout (lihat tabel actions). Itu
sudah cukup supaya pesanan kedaluwarsa tidak memblok kamar.

## Payment gateway

Belum dipilih (Midtrans atau Xendit, lihat `docs/OPEN-QUESTIONS.md`).
Sampai dipilih: `DEMO_MODE=true`, QR berupa placeholder, tombol simulasi
memanggil `/api/demo/pay`. Saat gateway dipilih, cukup satu file
`lib/payments.ts` dengan `createCharge(reservation)` dan `verifyWebhook(req)`.
