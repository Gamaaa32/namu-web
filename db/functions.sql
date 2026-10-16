-- =====================================================================
-- Namu Guesthouse — fungsi yang dipakai website
-- Jalankan setelah schema.sql. Semua fungsi menerima "sekarang" sebagai
-- parameter p_now (timestamptz) supaya bisa diuji dengan waktu demo
-- Jumat, 16 Oktober 2026 09.00 WIB, bukan jam server.
--
-- Website memanggilnya dengan SQL biasa, misalnya:
--   SELECT * FROM nm_availability($1, $2, $3);
-- =====================================================================

SET timezone = 'Asia/Jakarta';

-- Signature lama (tanpa p_ref) dihapus supaya tidak ambigu saat file ini dijalankan ulang.
DROP FUNCTION IF EXISTS nm_confirm_payment(int, varchar, timestamptz);

-- Kamar tertentu kosong untuk rentang malam [p_in, p_out)?
CREATE OR REPLACE FUNCTION nm_room_free(p_room int, p_in date, p_out date) RETURNS boolean
LANGUAGE sql STABLE AS $$
  SELECT NOT EXISTS (
    SELECT 1 FROM reservation x
     WHERE x.room_id = p_room AND x.status <> 'Cancelled'
       AND daterange(x.check_in, x.check_out) && daterange(p_in, p_out))
$$;

-- ---------------------------------------------------------------------
-- 1. Cek ketersediaan per tipe (layar C-Search, M-Home)
--    Tipe yang masih punya kamar kosong muncul duluan.
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION nm_availability(p_in date, p_out date, p_guests int)
RETURNS TABLE (type_id int, type_name varchar, bed_config varchar, max_guests int, size_m2 int,
               rooms_total int, rooms_free int, stay_total numeric, base_rate numeric, weekend_rate numeric)
LANGUAGE sql STABLE AS $$
  SELECT rt.type_id, rt.type_name, rt.bed_config, rt.max_guests, rt.size_m2,
         COUNT(r.room_id)::int,
         (COUNT(r.room_id) FILTER (WHERE nm_room_free(r.room_id, p_in, p_out)))::int,
         nm_stay_total(rt.type_id, p_in, p_out),
         rt.base_rate, rt.weekend_rate
    FROM room_type rt
    JOIN room r ON r.type_id = rt.type_id AND r.housekeeping <> 'Perbaikan'
   WHERE rt.max_guests >= p_guests
   GROUP BY rt.type_id
   ORDER BY COUNT(r.room_id) FILTER (WHERE nm_room_free(r.room_id, p_in, p_out)) > 0 DESC,
            rt.base_rate DESC
$$;

-- ---------------------------------------------------------------------
-- 2. Kamar kosong per malam untuk satu tipe (strip 14 malam, kalender
--    di C-Room dan M-Room)
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION nm_type_calendar(p_type int, p_from date, p_days int)
RETURNS TABLE (night date, rooms_free int, rooms_total int, nightly_rate numeric)
LANGUAGE sql STABLE AS $$
  SELECT d::date,
         (SELECT COUNT(*) FROM room r
           WHERE r.type_id = p_type AND r.housekeeping <> 'Perbaikan'
             AND nm_room_free(r.room_id, d::date, d::date + 1))::int,
         (SELECT COUNT(*) FROM room r WHERE r.type_id = p_type AND r.housekeeping <> 'Perbaikan')::int,
         nm_night_rate(p_type, d::date)
    FROM generate_series(p_from, p_from + p_days - 1, INTERVAL '1 day') AS d
$$;

-- ---------------------------------------------------------------------
-- 3. Buat reservasi (C-Checkout). Satu transaksi:
--    simpan atau perbarui tamu (berdasarkan email), pilih nomor kamar
--    kosong pertama untuk tipe itu, lalu INSERT reservasi Pending yang
--    ditahan 2 jam. Kalau tidak ada kamar kosong: 0 baris (tampilkan
--    S-Unavailable). Kalau dua orang menekan Bayar bersamaan, kunci
--    FOR UPDATE SKIP LOCKED membuat yang kedua mengambil kamar lain atau
--    tidak dapat kamar, dan no_room_overlap tetap jadi pengaman terakhir.
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION nm_create_reservation(
    p_type int, p_in date, p_out date, p_guests int,
    p_name varchar, p_email varchar, p_phone varchar, p_city varchar,
    p_arrival time, p_request varchar, p_now timestamptz)
RETURNS TABLE (reservation_id int, booking_code char(6), room_name varchar, room_total numeric, expires_at timestamptz)
LANGUAGE plpgsql AS $$
DECLARE
  v_guest int;
  v_room  int;
BEGIN
  IF p_in < (p_now AT TIME ZONE 'Asia/Jakarta')::date THEN
    RAISE EXCEPTION 'Tanggal check-in sudah lewat' USING ERRCODE = 'check_violation', CONSTRAINT = 'check_in_not_past';
  END IF;

  SELECT r.room_id INTO v_room
    FROM room r
   WHERE r.type_id = p_type AND r.housekeeping <> 'Perbaikan'
     AND nm_room_free(r.room_id, p_in, p_out)
   ORDER BY r.room_id
   LIMIT 1
   FOR UPDATE SKIP LOCKED;

  IF v_room IS NULL THEN
    RETURN;                       -- tidak ada kamar kosong: 0 baris
  END IF;

  INSERT INTO guest (full_name, email, phone_number, city)
  VALUES (p_name, lower(p_email), p_phone, p_city)
  ON CONFLICT (email) DO UPDATE
     SET full_name = EXCLUDED.full_name,
         phone_number = EXCLUDED.phone_number,
         city = COALESCE(EXCLUDED.city, guest.city)
  RETURNING guest.guest_id INTO v_guest;

  RETURN QUERY
  INSERT INTO reservation AS x (guest_id, room_id, check_in, check_out, guests, arrival_time,
                                special_request, created_at, expires_at)
  VALUES (v_guest, v_room, p_in, p_out, p_guests, p_arrival, NULLIF(p_request, ''),
          p_now, p_now + INTERVAL '2 hours')
  RETURNING x.reservation_id, x.booking_code,
            (SELECT rm.room_name FROM room rm WHERE rm.room_id = x.room_id),
            x.room_total, x.expires_at;
END;
$$;

-- ---------------------------------------------------------------------
-- 4. Pilihan pengganti saat kamar habis (S-Unavailable, kartu penuh di C-Search).
--    Maksimal dua baris, satu dari tiap jenis:
--      a. tipe lain di tanggal yang sama (yang termurah),
--      b. tipe yang sama digeser 1-3 hari (yang paling dekat, maju dulu).
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION nm_alternatives(p_type int, p_in date, p_out date, p_guests int, p_now timestamptz)
RETURNS TABLE (type_id int, type_name varchar, check_in date, check_out date, shift_days int, stay_total numeric)
LANGUAGE sql STABLE AS $$
  SELECT a.type_id, a.type_name, a.check_in, a.check_out, a.shift_days, a.stay_total
    FROM (
      SELECT DISTINCT ON (s = 0)
             rt.type_id, rt.type_name, p_in + s AS check_in, p_out + s AS check_out, s AS shift_days,
             nm_stay_total(rt.type_id, p_in + s, p_out + s) AS stay_total
        FROM room_type rt
       CROSS JOIN generate_series(-3, 3) AS s
       WHERE rt.max_guests >= p_guests
         AND ((rt.type_id <> p_type AND s = 0) OR (rt.type_id = p_type AND s <> 0))
         AND p_in + s >= (p_now AT TIME ZONE 'Asia/Jakarta')::date
         AND EXISTS (SELECT 1 FROM room r
                      WHERE r.type_id = rt.type_id AND r.housekeeping <> 'Perbaikan'
                        AND nm_room_free(r.room_id, p_in + s, p_out + s))
       ORDER BY s = 0, abs(s), s DESC, rt.base_rate
    ) a
   ORDER BY a.shift_days = 0 DESC
$$;

-- ---------------------------------------------------------------------
-- 5. Cek pesanan tanpa akun (C-Booking): kode + email harus cocok
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION nm_lookup_booking(p_code varchar, p_email varchar)
RETURNS SETOF v_reservation
LANGUAGE sql STABLE AS $$
  SELECT * FROM v_reservation
   WHERE booking_code = upper(p_code) AND email = lower(p_email)
$$;

-- ---------------------------------------------------------------------
-- 6. Alur status (A-Reservations, A-Dashboard). Masing-masing satu
--    statement: catat pembayaran lalu ubah status. Trigger
--    nm_reservation_before_write menolak lompatan status yang salah.
-- ---------------------------------------------------------------------
-- p_ref = ID transaksi dari payment gateway. Webhook yang sama dikirim dua kali
-- -> INSERT kedua ditolak UNIQUE (23505); API cukup membalas 200 OK.
CREATE OR REPLACE FUNCTION nm_confirm_payment(p_id int, p_method varchar, p_now timestamptz,
                                              p_ref varchar DEFAULT NULL)
RETURNS TABLE (reservation_id int, status varchar)
LANGUAGE sql AS $$
  WITH pay AS (
    INSERT INTO payment (reservation_id, kind, method, amount, paid_at, gateway_ref)
    SELECT r.reservation_id, 'Kamar', p_method, r.room_total, p_now, p_ref
      FROM reservation r WHERE r.reservation_id = p_id AND r.status = 'Pending'
    RETURNING payment.reservation_id
  )
  UPDATE reservation r SET status = 'Confirmed', expires_at = NULL
    FROM pay WHERE r.reservation_id = pay.reservation_id
  RETURNING r.reservation_id, r.status
$$;

CREATE OR REPLACE FUNCTION nm_check_in(p_id int, p_deposit_method varchar, p_now timestamptz)
RETURNS TABLE (reservation_id int, status varchar)
LANGUAGE sql AS $$
  WITH dep AS (
    INSERT INTO payment (reservation_id, kind, method, amount, paid_at)
    SELECT r.reservation_id, 'Deposit', p_deposit_method, 50000, p_now
      FROM reservation r
     WHERE r.reservation_id = p_id AND r.status = 'Confirmed'
       AND r.check_in <= (p_now AT TIME ZONE 'Asia/Jakarta')::date
    RETURNING payment.reservation_id
  )
  UPDATE reservation r SET status = 'CheckedIn'
    FROM dep WHERE r.reservation_id = dep.reservation_id
  RETURNING r.reservation_id, r.status
$$;

CREATE OR REPLACE FUNCTION nm_check_out(p_id int, p_now timestamptz)
RETURNS TABLE (reservation_id int, status varchar)
LANGUAGE sql AS $$
  WITH refund AS (
    INSERT INTO payment (reservation_id, kind, method, amount, paid_at)
    SELECT v.reservation_id, 'Refund', 'Tunai', v.deposit_held, p_now
      FROM v_reservation v
     WHERE v.reservation_id = p_id AND v.status = 'CheckedIn' AND v.deposit_held > 0
    RETURNING payment.reservation_id
  ), room_dirty AS (
    UPDATE room SET housekeeping = 'Dibersihkan'
     WHERE room_id = (SELECT room_id FROM reservation WHERE reservation_id = p_id AND status = 'CheckedIn')
    RETURNING room_id
  )
  UPDATE reservation r SET status = 'CheckedOut'
   WHERE r.reservation_id = p_id AND r.status = 'CheckedIn'
  RETURNING r.reservation_id, r.status
$$;

-- Dijalankan terjadwal (misalnya tiap 5 menit): batalkan Pending yang lewat batas bayar.
CREATE OR REPLACE FUNCTION nm_expire_pending(p_now timestamptz)
RETURNS TABLE (reservation_id int, booking_code char(6))
LANGUAGE sql AS $$
  UPDATE reservation r SET status = 'Cancelled'
   WHERE r.status = 'Pending' AND r.expires_at < p_now
  RETURNING r.reservation_id, r.booking_code
$$;

-- ---------------------------------------------------------------------
-- 7. Admin: angka di A-Dashboard
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION nm_dashboard(p_now timestamptz)
RETURNS TABLE (rooms_total int, occupied_tonight int, arrivals int, departures int,
               pending_count int, pending_amount numeric, next_expiry timestamptz,
               paid_this_month numeric)
LANGUAGE sql STABLE AS $$
  WITH t AS (SELECT (p_now AT TIME ZONE 'Asia/Jakarta')::date AS today)
  SELECT
    (SELECT COUNT(*) FROM room)::int,
    (SELECT COUNT(DISTINCT room_id) FROM reservation, t
      WHERE status IN ('Confirmed', 'CheckedIn', 'Pending')
        AND t.today >= check_in AND t.today < check_out)::int,
    (SELECT COUNT(*) FROM reservation, t WHERE status = 'Confirmed' AND check_in = t.today)::int,
    (SELECT COUNT(*) FROM reservation, t WHERE status = 'CheckedIn' AND check_out = t.today)::int,
    (SELECT COUNT(*) FROM reservation WHERE status = 'Pending' AND expires_at > p_now)::int,
    (SELECT COALESCE(SUM(room_total), 0) FROM reservation WHERE status = 'Pending' AND expires_at > p_now),
    (SELECT MIN(expires_at) FROM reservation WHERE status = 'Pending' AND expires_at > p_now),
    (SELECT COALESCE(SUM(amount), 0) FROM payment, t
      WHERE kind = 'Kamar' AND paid_at >= date_trunc('month', t.today)
        AND paid_at < date_trunc('month', t.today) + INTERVAL '1 month')
$$;

-- Kamar terisi per malam (grafik 14 malam di A-Dashboard)
CREATE OR REPLACE FUNCTION nm_occupancy(p_from date, p_days int)
RETURNS TABLE (night date, occupied int, rooms_total int)
LANGUAGE sql STABLE AS $$
  SELECT d::date,
         (SELECT COUNT(*) FROM reservation x
           WHERE x.status <> 'Cancelled' AND d::date >= x.check_in AND d::date < x.check_out)::int,
         (SELECT COUNT(*) FROM room)::int
    FROM generate_series(p_from, p_from + p_days - 1, INTERVAL '1 day') AS d
$$;

-- Blok di kalender kamar (A-Calendar): reservasi yang beririsan dengan jendela tanggal
CREATE OR REPLACE FUNCTION nm_room_calendar(p_from date, p_days int)
RETURNS TABLE (room_id int, room_name varchar, type_name varchar, housekeeping varchar,
               reservation_id int, full_name varchar, status varchar,
               first_night date, nights_in_window int, starts_before boolean)
LANGUAGE sql STABLE AS $$
  SELECT rm.room_id, rm.room_name, rt.type_name, rm.housekeeping,
         x.reservation_id, g.full_name, x.status,
         GREATEST(x.check_in, p_from),
         (LEAST(x.check_out, p_from + p_days) - GREATEST(x.check_in, p_from)),
         x.check_in < p_from
    FROM room rm
    JOIN room_type rt ON rt.type_id = rm.type_id
    LEFT JOIN reservation x ON x.room_id = rm.room_id AND x.status <> 'Cancelled'
         AND daterange(x.check_in, x.check_out) && daterange(p_from, p_from + p_days)
    LEFT JOIN guest g ON g.guest_id = x.guest_id
   ORDER BY rm.room_id, x.check_in
$$;

-- =====================================================================
-- 8. Layanan mandiri tamu (C-Booking, M-Booking). Semua butuh kode + email.
-- =====================================================================

-- Data untuk PDF bukti pemesanan (C-Payment "Unduh bukti", C-Booking).
-- NULL kalau kode/email tidak cocok. Nomor kamar hanya muncul setelah check-in.
CREATE OR REPLACE FUNCTION nm_receipt(p_code varchar, p_email varchar)
RETURNS json
LANGUAGE sql STABLE AS $$
  SELECT json_build_object(
    'booking_code', v.booking_code,
    'status',       v.status,
    'guest',        json_build_object('name', v.full_name, 'email', v.email, 'phone', v.phone_number),
    'room',         json_build_object('type_name', v.type_name, 'bed_config', v.bed_config,
                                      'size_m2', rt.size_m2,
                                      'room_name', CASE WHEN v.status IN ('CheckedIn', 'CheckedOut') THEN v.room_name END),
    'check_in',     v.check_in,
    'check_out',    v.check_out,
    'nights',       v.nights,
    'guests',       v.guests,
    'arrival_time', v.arrival_time,
    'night_rates',  (SELECT json_agg(json_build_object('night', n.night, 'rate', n.rate, 'label', n.label) ORDER BY n.night)
                       FROM reservation_night n WHERE n.reservation_id = v.reservation_id),
    'room_total',   v.room_total,
    'room_paid',    v.room_paid,
    'balance_due',  v.balance_due,
    'payments',     (SELECT json_agg(json_build_object('kind', p.kind, 'method', p.method, 'amount', p.amount,
                                                       'paid_at', p.paid_at, 'gateway_ref', p.gateway_ref) ORDER BY p.paid_at)
                       FROM payment p WHERE p.reservation_id = v.reservation_id),
    'created_at',   v.created_at)
  FROM v_reservation v
  JOIN room_type rt ON rt.type_id = v.type_id
  WHERE v.booking_code = upper(p_code) AND v.email = lower(p_email)
$$;

-- Ubah perkiraan jam tiba dan catatan (C-Booking "Ubah" dan "Simpan").
-- Hanya untuk pesanan yang belum check-in. 0 baris = tidak cocok atau sudah lewat.
CREATE OR REPLACE FUNCTION nm_update_booking_note(p_code varchar, p_email varchar,
                                                  p_arrival time, p_request varchar)
RETURNS TABLE (reservation_id int)
LANGUAGE sql AS $$
  UPDATE reservation r
     SET arrival_time = p_arrival, special_request = NULLIF(p_request, '')
    FROM guest g
   WHERE g.guest_id = r.guest_id
     AND r.booking_code = upper(p_code) AND g.email = lower(p_email)
     AND r.status IN ('Pending', 'Confirmed')
  RETURNING r.reservation_id
$$;

-- Pembatalan oleh tamu (C-Booking "Batalkan pesanan").
-- Pending: selalu boleh. Confirmed: paling lambat p_min_hours sebelum jam
-- check-in (14.00 WIB). Angka 24 jam masih SEMENTARA, ganti sesuai kebijakan
-- Namu. refund_due = uang kamar yang sudah dibayar; pengembaliannya diproses
-- manual oleh admin sesuai kebijakan.
CREATE OR REPLACE FUNCTION nm_cancel_booking(p_code varchar, p_email varchar, p_now timestamptz,
                                             p_min_hours int DEFAULT 24)
RETURNS TABLE (reservation_id int, status varchar, refund_due numeric)
LANGUAGE plpgsql AS $$
DECLARE
  v reservation%ROWTYPE;
BEGIN
  SELECT r.* INTO v
    FROM reservation r JOIN guest g ON g.guest_id = r.guest_id
   WHERE r.booking_code = upper(p_code) AND g.email = lower(p_email)
     FOR UPDATE OF r;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Pesanan tidak ditemukan' USING ERRCODE = 'no_data_found';
  END IF;
  IF v.status NOT IN ('Pending', 'Confirmed') THEN
    RAISE EXCEPTION 'Pesanan berstatus % tidak bisa dibatalkan', v.status
      USING ERRCODE = 'check_violation', CONSTRAINT = 'cancel_status';
  END IF;
  IF v.status = 'Confirmed'
     AND ((v.check_in + TIME '14:00') AT TIME ZONE 'Asia/Jakarta') - p_now < make_interval(hours => p_min_hours) THEN
    RAISE EXCEPTION 'Pembatalan online paling lambat % jam sebelum check-in', p_min_hours
      USING ERRCODE = 'check_violation', CONSTRAINT = 'cancel_window';
  END IF;

  UPDATE reservation r SET status = 'Cancelled', expires_at = NULL WHERE r.reservation_id = v.reservation_id;

  RETURN QUERY
  SELECT x.reservation_id, x.status, x.room_paid FROM v_reservation x WHERE x.reservation_id = v.reservation_id;
END;
$$;

-- Tulis ulasan (C-Booking, setelah check-out). Trigger menolak kalau belum
-- check-out (check_violation), PRIMARY KEY menolak ulasan kedua (unique_violation).
CREATE OR REPLACE FUNCTION nm_submit_review(p_code varchar, p_email varchar, p_rating int,
                                            p_comment varchar, p_now timestamptz)
RETURNS TABLE (reservation_id int)
LANGUAGE sql AS $$
  INSERT INTO review (reservation_id, rating, comment, created_at)
  SELECT r.reservation_id, p_rating, p_comment, p_now
    FROM reservation r JOIN guest g ON g.guest_id = r.guest_id
   WHERE r.booking_code = upper(p_code) AND g.email = lower(p_email)
  RETURNING review.reservation_id
$$;

-- Kartu "Kata tamu" di Beranda: nama depan + inisial, tanpa email/telepon.
CREATE OR REPLACE FUNCTION nm_public_reviews(p_limit int)
RETURNS TABLE (rating int, comment varchar, display_name text, city varchar,
               type_name varchar, stayed_on date, created_at timestamptz)
LANGUAGE sql STABLE AS $$
  SELECT rv.rating, rv.comment,
         trim(split_part(g.full_name, ' ', 1) || ' ' ||
              COALESCE(NULLIF(left(split_part(g.full_name, ' ', 2), 1), '') || '.', '')),
         g.city, rt.type_name, r.check_in, rv.created_at
    FROM review rv
    JOIN reservation r ON r.reservation_id = rv.reservation_id
    JOIN guest g       ON g.guest_id = r.guest_id
    JOIN room rm       ON rm.room_id = r.room_id
    JOIN room_type rt  ON rt.type_id = rm.type_id
   WHERE rv.is_published
   ORDER BY rv.created_at DESC
   LIMIT p_limit
$$;

-- =====================================================================
-- 9. Chatbot "Asisten Namu" (popup di Beranda, sheet di HP)
-- =====================================================================

CREATE OR REPLACE FUNCTION nm_chat_start(p_device varchar, p_mode varchar, p_now timestamptz)
RETURNS uuid
LANGUAGE sql AS $$
  INSERT INTO chat_session (started_at, last_active_at, device, mode)
  VALUES (p_now, p_now, p_device, p_mode)
  RETURNING session_id
$$;

-- Simpan satu pesan dan perbarui waktu aktif sesi.
CREATE OR REPLACE FUNCTION nm_chat_log(p_session uuid, p_role varchar, p_content text, p_tool varchar,
                                       p_input_tokens int, p_output_tokens int, p_now timestamptz)
RETURNS bigint
LANGUAGE sql AS $$
  WITH s AS (
    UPDATE chat_session SET last_active_at = GREATEST(last_active_at, p_now)
     WHERE session_id = p_session
    RETURNING session_id
  )
  INSERT INTO chat_message (session_id, role, content, tool_name, input_tokens, output_tokens, created_at)
  SELECT s.session_id, p_role, left(p_content, 4000), p_tool, p_input_tokens, p_output_tokens, p_now FROM s
  RETURNING message_id
$$;

-- Batas pemakaian supaya kredit API tidak habis oleh satu orang:
-- maksimal p_per_hour pesan tamu per jam dan p_per_session pesan per sesi.
-- FALSE -> API langsung pindah ke "mode cepat" tanpa memanggil Claude.
CREATE OR REPLACE FUNCTION nm_chat_allowed(p_session uuid, p_now timestamptz,
                                           p_per_hour int DEFAULT 20, p_per_session int DEFAULT 60)
RETURNS boolean
LANGUAGE sql STABLE AS $$
  SELECT EXISTS (SELECT 1 FROM chat_session WHERE session_id = p_session)
     AND (SELECT COUNT(*) FROM chat_message
           WHERE session_id = p_session AND role = 'user'
             AND created_at > p_now - INTERVAL '1 hour') < p_per_hour
     AND (SELECT COUNT(*) FROM chat_message
           WHERE session_id = p_session AND role = 'user') < p_per_session
$$;
