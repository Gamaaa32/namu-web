-- =====================================================================
-- Namu Guesthouse — uji fungsi terhadap seed. Angka yang diuji sama
-- dengan angka di desain. Semua dijalankan dalam satu transaksi lalu
-- di-ROLLBACK, jadi database tidak berubah.
--   psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f db/test.sql
-- Waktu demo: Jumat, 16 Oktober 2026 09.00 WIB.
-- =====================================================================
\set ON_ERROR_STOP on
SET timezone = 'Asia/Jakarta';
BEGIN;

-- Harga per malam dan total (C-Room: Sab Rp 445.000 + Min Rp 395.000)
DO $$ BEGIN
  ASSERT nm_night_rate(2, '2026-10-17') = 445000, 'King malam Sabtu';
  ASSERT nm_night_rate(2, '2026-10-18') = 395000, 'King malam Minggu';
  ASSERT nm_night_rate(2, '2026-12-25') = 525000, 'King harga Natal';
  ASSERT nm_stay_total(2, '2026-10-17', '2026-10-19') = 840000, 'King 17-19';
  ASSERT nm_stay_total(1, '2026-10-17', '2026-10-19') = 745000, 'Twin 17-19';
  RAISE NOTICE 'OK harga';
END $$;

-- C-Search: King 1 kosong Rp 840.000, Twin 1 kosong Rp 745.000, Namu 28 penuh
DO $$
DECLARE a record;
BEGIN
  SELECT array_agg(type_name ORDER BY ord) AS names, array_agg(rooms_free ORDER BY ord) AS free,
         array_agg(stay_total ORDER BY ord) AS total
    INTO a
    FROM (SELECT *, row_number() OVER () AS ord FROM nm_availability('2026-10-17', '2026-10-19', 2)) s;
  ASSERT a.names = ARRAY['Namu 21 King', 'Namu 21 Twin', 'Namu 28']::varchar[], 'urutan tipe: ' || a.names::text;
  ASSERT a.free = ARRAY[1, 1, 0], 'kamar kosong: ' || a.free::text;
  ASSERT a.total = ARRAY[840000, 745000, 1270000]::numeric[], 'total: ' || a.total::text;
  RAISE NOTICE 'OK ketersediaan';
END $$;

-- Strip 14 malam (C-Search, C-Room)
DO $$ BEGIN
  ASSERT (SELECT array_agg(rooms_free ORDER BY night) FROM nm_type_calendar(1, '2026-10-16', 14))
       = ARRAY[0,1,2,2,2,2,2,2,1,2,2,2,2,2], 'strip Twin';
  ASSERT (SELECT array_agg(rooms_free ORDER BY night) FROM nm_type_calendar(2, '2026-10-16', 14))
       = ARRAY[1,1,1,2,2,2,2,1,1,2,2,2,2,2], 'strip King';
  ASSERT (SELECT array_agg(rooms_free ORDER BY night) FROM nm_type_calendar(3, '2026-10-16', 14))
       = ARRAY[0,0,0,1,1,1,1,1,1,1,1,1,1,1], 'strip Namu 28';
  RAISE NOTICE 'OK kalender tipe';
END $$;

-- Beranda: malam ini sisa 1 kamar, yaitu Kamar 04 (Namu 21 King)
DO $$ BEGIN
  ASSERT (SELECT string_agg(room_name, ',') FROM room WHERE nm_room_free(room_id, '2026-10-16', '2026-10-17')) = 'Kamar 04', 'kosong malam ini';
  RAISE NOTICE 'OK malam ini';
END $$;

-- A-Dashboard: 4 dari 5, 2 tiba, 1 pulang, 2 menunggu bayar Rp 1.235.000, Oktober Rp 9.215.000
DO $$
DECLARE d record;
BEGIN
  SELECT * INTO d FROM nm_dashboard('2026-10-16 09:00+07');
  ASSERT d.occupied_tonight = 4 AND d.rooms_total = 5, 'terisi malam ini ' || d.occupied_tonight;
  ASSERT d.arrivals = 2 AND d.departures = 1, 'tiba/pulang';
  ASSERT d.pending_count = 2 AND d.pending_amount = 1235000, 'menunggu bayar ' || d.pending_amount;
  ASSERT d.next_expiry = '2026-10-16 09:30+07', 'batas bayar terdekat';
  ASSERT d.paid_this_month = 9215000, 'pembayaran Oktober ' || d.paid_this_month;
  ASSERT (SELECT array_agg(occupied ORDER BY night) FROM nm_occupancy('2026-10-16', 14))
       = ARRAY[4,3,2,0,0,0,0,1,2,0,0,0,0,0], 'grafik 14 malam';
  RAISE NOTICE 'OK dashboard';
END $$;

-- A-Calendar: 8 blok dalam 14 malam
DO $$ BEGIN
  ASSERT (SELECT COUNT(*) FROM nm_room_calendar('2026-10-16', 14) WHERE reservation_id IS NOT NULL) = 8, 'blok kalender';
  ASSERT (SELECT COUNT(*) FROM nm_room_calendar('2026-10-16', 14) WHERE starts_before) = 2, 'blok yang mulai sebelum jendela';
  RAISE NOTICE 'OK kalender kamar';
END $$;

-- C-Booking: kode + email, huruf besar/kecil tidak masalah
DO $$ BEGIN
  ASSERT (SELECT room_total FROM nm_lookup_booking('jt8we5', 'Hendra.Gunawan@gmail.com')) = 790000, 'cek pesanan';
  ASSERT (SELECT COUNT(*) FROM nm_lookup_booking('JT8WE5', 'orang.lain@gmail.com')) = 0, 'email salah';
  RAISE NOTICE 'OK cek pesanan';
END $$;

-- C-Checkout -> C-Payment: Sari memesan King 17-19, dapat Kamar 03, Rp 840.000, ditahan 2 jam
DO $$
DECLARE r record;
BEGIN
  SELECT * INTO r FROM nm_create_reservation(2, '2026-10-17', '2026-10-19', 2, 'Sari Pratiwi', 'Sari.Pratiwi@gmail.com',
                                              '081234567890', 'Surabaya', '14:00', '', '2026-10-16 09:02+07');
  ASSERT r.room_name = 'Kamar 03', 'kamar otomatis ' || r.room_name;
  ASSERT r.room_total = 840000, 'total';
  ASSERT r.expires_at = '2026-10-16 11:02+07', 'batas bayar';
  ASSERT (SELECT email FROM guest WHERE guest_id = (SELECT guest_id FROM reservation WHERE reservation_id = r.reservation_id)) = 'sari.pratiwi@gmail.com', 'email lowercase';
  ASSERT (SELECT status FROM nm_confirm_payment(r.reservation_id, 'QRIS', '2026-10-16 09:05+07', 'QR-TEST-0001')) = 'Confirmed', 'bayar';
  -- webhook yang sama datang lagi: tidak ada pembayaran kedua
  ASSERT (SELECT COUNT(*) FROM nm_confirm_payment(r.reservation_id, 'QRIS', '2026-10-16 09:06+07', 'QR-TEST-0001')) = 0, 'webhook ganda';
  ASSERT (SELECT COUNT(*) FROM payment WHERE reservation_id = r.reservation_id) = 1, 'satu pembayaran';
  ASSERT (SELECT room_paid FROM v_reservation WHERE reservation_id = r.reservation_id) = 840000, 'tercatat lunas';
  RAISE NOTICE 'OK buat reservasi';
END $$;

-- S-Unavailable: King 17-19 sudah habis, pengganti = Twin tanggal sama dan King geser 2 hari
DO $$
DECLARE a record;
BEGIN
  ASSERT (SELECT COUNT(*) FROM nm_create_reservation(2, '2026-10-17', '2026-10-19', 2, 'Tamu Lain', 'tamu.lain@gmail.com',
                                                     '0811', NULL, NULL, NULL, '2026-10-16 09:03+07')) = 0, 'King habis';
  SELECT array_agg(type_name || ' ' || check_in || ' ' || stay_total::int ORDER BY ord) AS alt INTO a
    FROM (SELECT *, row_number() OVER () ord FROM nm_alternatives(2, '2026-10-17', '2026-10-19', 2, '2026-10-16 09:03+07')) s;
  ASSERT a.alt = ARRAY['Namu 21 Twin 2026-10-17 745000', 'Namu 21 King 2026-10-19 790000'], 'pengganti: ' || a.alt::text;
  -- C-Search: Namu 28 penuh 17-19, saran tipe sama = Sen 19 sampai Rab 21
  ASSERT (SELECT check_in || ' ' || check_out FROM nm_alternatives(3, '2026-10-17', '2026-10-19', 2, '2026-10-16 09:03+07')
           WHERE type_id = 3) = '2026-10-19 2026-10-21', 'saran Namu 28';
  RAISE NOTICE 'OK pengganti';
END $$;

-- Aturan database
DO $$ BEGIN
  BEGIN
    INSERT INTO reservation (guest_id, room_id, check_in, check_out, guests) VALUES (1, 1, '2026-10-17', '2026-10-18', 1);
    RAISE EXCEPTION 'harusnya bentrok';
  EXCEPTION WHEN exclusion_violation THEN NULL;   -- 23P01: Kamar 01 sudah terisi malam 17
  END;
  -- tamu baru boleh check-in di hari tamu lama check-out (Kamar 01: Hendra keluar 18)
  INSERT INTO reservation (guest_id, room_id, check_in, check_out, guests) VALUES (1, 1, '2026-10-18', '2026-10-19', 1);
  BEGIN
    INSERT INTO reservation (guest_id, room_id, check_in, check_out, guests) VALUES (1, 1, '2026-11-02', '2026-11-03', 3);
    RAISE EXCEPTION 'harusnya ditolak kapasitas';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
  BEGIN
    UPDATE reservation SET status = 'CheckedOut' WHERE reservation_id = 12;   -- Pending langsung CheckedOut
    RAISE EXCEPTION 'harusnya ditolak alur status';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
  BEGIN
    INSERT INTO review (reservation_id, rating, comment) VALUES (10, 5, 'belum check-out');
    RAISE EXCEPTION 'harusnya ditolak ulasan';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
  BEGIN
    INSERT INTO rate_override (type_id, label, date_from, date_to, nightly_rate) VALUES (1, 'Bentrok', '2026-12-31', '2027-01-05', 400000);
    RAISE EXCEPTION 'harusnya harga khusus bentrok';
  EXCEPTION WHEN exclusion_violation THEN NULL;
  END;
  RAISE NOTICE 'OK aturan database';
END $$;

-- Alur resepsionis: check-out Clara (deposit kembali, kamar jadi Dibersihkan), check-in Hendra
DO $$ BEGIN
  ASSERT (SELECT status FROM nm_check_out(9, '2026-10-16 10:00+07')) = 'CheckedOut', 'check-out';
  ASSERT (SELECT deposit_held FROM v_reservation WHERE reservation_id = 9) = 0, 'deposit kembali';
  ASSERT (SELECT housekeeping FROM room WHERE room_id = 4) = 'Dibersihkan', 'kamar perlu dibersihkan';
  ASSERT (SELECT status FROM nm_check_in(10, 'Tunai', '2026-10-16 15:00+07')) = 'CheckedIn', 'check-in';
  ASSERT (SELECT deposit_held FROM v_reservation WHERE reservation_id = 10) = 50000, 'deposit diterima';
  ASSERT (SELECT COUNT(*) FROM nm_check_in(14, 'Tunai', '2026-10-16 15:00+07')) = 0, 'belum hari check-in';
  RAISE NOTICE 'OK check-in dan check-out';
END $$;

-- Pending lewat batas: Yusuf (09.30) batal pukul 09.45, Dewa (10.10) belum
DO $$ BEGIN
  ASSERT (SELECT string_agg(booking_code, ',') FROM nm_expire_pending('2026-10-16 09:45+07')) = 'JT3NH9', 'expire';
  ASSERT (SELECT status FROM reservation WHERE reservation_id = 12) = 'Pending', 'Dewa masih ditahan';
  RAISE NOTICE 'OK batas bayar';
END $$;

-- Rincian per malam (reservation_night) selalu sama dengan room_total
DO $$ BEGIN
  ASSERT NOT EXISTS (
    SELECT 1 FROM reservation r
      LEFT JOIN (SELECT reservation_id, SUM(rate) s, COUNT(*) c FROM reservation_night GROUP BY 1) n USING (reservation_id)
     WHERE n.s IS DISTINCT FROM r.room_total OR n.c IS DISTINCT FROM (r.check_out - r.check_in)), 'rincian = total';
  ASSERT (SELECT array_agg(label || ' ' || rate::int ORDER BY night) FROM nm_night_breakdown(2, '2026-10-17', '2026-10-19'))
       = ARRAY['Akhir pekan 445000', 'Biasa 395000'], 'label malam';
  ASSERT (SELECT label FROM nm_night_breakdown(2, '2026-12-25', '2026-12-26')) = 'Libur Natal dan Tahun Baru', 'label harga khusus';
  RAISE NOTICE 'OK rincian per malam';
END $$;

-- Bukti PDF (C-Payment): data Sari, nomor kamar belum tampil, harga terkunci walau tarif naik
DO $$
DECLARE j json;
BEGIN
  j := nm_receipt('', 'sari.pratiwi@gmail.com');
  ASSERT j IS NULL, 'kode kosong';
  SELECT nm_receipt(booking_code, 'SARI.PRATIWI@gmail.com') INTO j
    FROM v_reservation WHERE email = 'sari.pratiwi@gmail.com';
  ASSERT j->>'status' = 'Confirmed', 'status bukti';
  ASSERT (j->>'room_total')::numeric = 840000 AND (j->>'balance_due')::numeric = 0, 'lunas';
  ASSERT json_array_length(j->'night_rates') = 2, 'dua malam';
  ASSERT j->'room'->>'room_name' IS NULL, 'nomor kamar disembunyikan';
  ASSERT j->'payments'->0->>'gateway_ref' = 'QR-TEST-0001', 'ref gateway';
  UPDATE room_type SET weekend_rate = 500000 WHERE type_id = 2;
  ASSERT ((SELECT nm_receipt(booking_code, email) FROM v_reservation WHERE email = 'sari.pratiwi@gmail.com')->'night_rates'->0->>'rate')::numeric = 445000,
         'harga lama tetap';
  UPDATE room_type SET weekend_rate = 445000 WHERE type_id = 2;
  BEGIN
    INSERT INTO payment (reservation_id, kind, method, amount, gateway_ref) VALUES (16, 'Kamar', 'QRIS', 1, 'QR-TEST-0001');
    RAISE EXCEPTION 'harusnya ref ganda ditolak';
  EXCEPTION WHEN unique_violation THEN NULL;
  END;
  RAISE NOTICE 'OK bukti PDF';
END $$;

-- Layanan mandiri tamu: ubah catatan, batal, ulasan
DO $$
DECLARE c record;
BEGIN
  ASSERT (SELECT COUNT(*) FROM nm_update_booking_note('mh9pt5', 'fajar.nugroho@gmail.com', '18:00', 'Bawa mobil')) = 1, 'ubah catatan';
  ASSERT (SELECT special_request FROM reservation WHERE reservation_id = 16) = 'Bawa mobil', 'catatan tersimpan';
  -- Fajar (check-in 30 Okt) masih jauh: boleh batal, uang kamar perlu dikembalikan manual
  SELECT * INTO c FROM nm_cancel_booking('MH9PT5', 'fajar.nugroho@gmail.com', '2026-10-16 09:00+07');
  ASSERT c.status = 'Cancelled' AND c.refund_due = (SELECT room_total FROM reservation WHERE reservation_id = 16), 'batal';
  ASSERT (SELECT COUNT(*) FROM nm_update_booking_note('MH9PT5', 'fajar.nugroho@gmail.com', '18:00', 'x')) = 0, 'sudah batal';
  -- Putri check-in hari ini 14.00: kurang dari 24 jam
  BEGIN
    PERFORM nm_cancel_booking('CM2YA7', 'putri.anggraini@gmail.com', '2026-10-16 09:00+07');
    RAISE EXCEPTION 'harusnya ditolak batas waktu';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
  -- Kevin sudah check-out: tidak bisa batal
  BEGIN
    PERFORM nm_cancel_booking('PN7XC4', 'kevin.halim@gmail.com', '2026-10-16 09:00+07');
    RAISE EXCEPTION 'harusnya ditolak status';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
  BEGIN
    PERFORM nm_cancel_booking('XXXXXX', 'kevin.halim@gmail.com', '2026-10-16 09:00+07');
    RAISE EXCEPTION 'harusnya tidak ditemukan';
  EXCEPTION WHEN no_data_found THEN NULL;
  END;
  -- Ulasan Kevin boleh sekali
  ASSERT (SELECT COUNT(*) FROM nm_submit_review('PN7XC4', 'kevin.halim@gmail.com', 5, 'Meja kerjanya enak buat kerja remote.', '2026-10-16 09:10+07')) = 1, 'ulasan';
  BEGIN
    PERFORM nm_submit_review('PN7XC4', 'kevin.halim@gmail.com', 4, 'lagi', '2026-10-16 09:11+07');
    RAISE EXCEPTION 'harusnya ulasan kedua ditolak';
  EXCEPTION WHEN unique_violation THEN NULL;
  END;
  BEGIN
    PERFORM nm_submit_review('JT8WE5', 'hendra.gunawan@gmail.com', 5, 'belum pulang', '2026-10-16 16:00+07');
    RAISE EXCEPTION 'harusnya ditolak belum check-out';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
  ASSERT (SELECT display_name FROM nm_public_reviews(1)) = 'Kevin H.', 'nama di Beranda';
  ASSERT (SELECT COUNT(*) FROM nm_public_reviews(10)) = 5, 'jumlah ulasan';
  RAISE NOTICE 'OK layanan mandiri tamu';
END $$;

-- Chatbot: log, ringkasan harian, batas 20 pesan per jam
DO $$
DECLARE sid uuid; i int; d record;
BEGIN
  SELECT * INTO d FROM v_chat_daily WHERE day = '2026-10-16';
  ASSERT d.sessions = 3 AND d.user_messages = 4 AND d.handed_off = 1 AND d.quick_mode = 1, 'ringkasan chat seed';
  sid := nm_chat_start('HP', 'AI', '2026-10-16 10:00+07');
  FOR i IN 1..19 LOOP
    PERFORM nm_chat_log(sid, 'user', 'pesan ' || i, NULL, NULL, NULL, '2026-10-16 10:00+07'::timestamptz + i * INTERVAL '1 minute');
  END LOOP;
  ASSERT nm_chat_allowed(sid, '2026-10-16 10:20+07'), 'pesan ke-20 masih boleh';
  PERFORM nm_chat_log(sid, 'user', 'pesan 20', NULL, NULL, NULL, '2026-10-16 10:20+07');
  ASSERT NOT nm_chat_allowed(sid, '2026-10-16 10:21+07'), 'pesan ke-21 dalam sejam ditolak';
  ASSERT nm_chat_allowed(sid, '2026-10-16 11:30+07'), 'jam berikutnya boleh lagi';
  ASSERT NOT nm_chat_allowed(gen_random_uuid(), '2026-10-16 10:00+07'), 'sesi tidak dikenal';
  ASSERT (SELECT last_active_at FROM chat_session WHERE session_id = sid) = '2026-10-16 10:20+07', 'waktu aktif';
  BEGIN
    PERFORM nm_chat_log(sid, 'tool', '{}', NULL, NULL, NULL, '2026-10-16 10:22+07');
    RAISE EXCEPTION 'harusnya tool tanpa nama ditolak';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
  RAISE NOTICE 'OK chatbot';
END $$;

-- Tamu 4 orang: hanya Namu 28 yang muat, harga weekday dan weekend
DO $$
BEGIN
  ASSERT (SELECT array_agg(type_name) FROM nm_availability('2026-10-20', '2026-10-21', 4))
         = ARRAY['Namu 28']::varchar[], 'hanya Namu 28 untuk 4 tamu';
  ASSERT nm_night_rate(3, '2026-10-20') = 595000, 'Namu 28 malam Selasa';
  ASSERT nm_night_rate(3, '2026-10-24') = 675000, 'Namu 28 malam Sabtu';
  RAISE NOTICE 'OK kapasitas 4 tamu';
END $$;

ROLLBACK;
\echo 'Semua tes lulus. Database tidak berubah (ROLLBACK).'
