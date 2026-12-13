-- =====================================================================
-- Namu Guesthouse — data contoh
-- Waktu demo: Jumat, 16 Oktober 2026 pukul 09.00 WIB (env DEMO_NOW).
-- Nama tamu, ulasan, dan harga adalah DATA CONTOH untuk pengujian,
-- bukan data asli Namu. Tipe kamar mengikuti Instagram Namu (Namu 21 Twin,
-- Namu 21 King, Namu 28); jumlah kamar per tipe dan harga perlu dikonfirmasi.
-- =====================================================================

INSERT INTO room_type (type_id, type_name, bed_config, max_guests, size_m2, base_rate, weekend_rate, description) VALUES
(1, 'Namu 21 Twin', '2 single bed', 2, 21, 350000, 395000,
    'Dua kasur single untuk teman atau rekan kerja. Dinding bata ekspos dan shower air panas.'),
(2, 'Namu 21 King', '1 king bed',   2, 21, 395000, 445000,
    'Lebih lega dengan meja kerja dan jendela besar menghadap vertical garden.'),
(3, 'Namu 28',      '2 queen bed',  4, 28, 595000, 675000,
    'Dua queen bed untuk keluarga atau rombongan kecil, dengan sofa dan kamar mandi lebih luas.');

-- Tamu memesan TIPE kamar; nomor kamar dipilih otomatis oleh nm_create_reservation.
INSERT INTO room (room_id, type_id, room_name, floor, housekeeping) VALUES
(1, 1, 'Kamar 01', 1, 'Siap'),
(2, 1, 'Kamar 02', 1, 'Siap'),
(3, 2, 'Kamar 03', 2, 'Dibersihkan'),
(4, 2, 'Kamar 04', 2, 'Siap'),
(5, 3, 'Kamar 05', 2, 'Siap');

INSERT INTO amenity (amenity_id, amenity_name, icon) VALUES
(1, 'Sarapan',            'coffee'),
(2, 'Shower air panas',   'shower'),
(3, 'AC',                 'snow'),
(4, 'WiFi',               'wifi'),
(5, 'Smart TV',           'tv'),
(6, 'Meja kerja',         'desk'),
(7, 'Sofa',               'sofa'),
(8, 'Jendela ke taman',   'leaf');

INSERT INTO room_type_amenity (type_id, amenity_id) VALUES
(1, 1), (1, 2), (1, 3), (1, 4),
(2, 1), (2, 2), (2, 3), (2, 4), (2, 5), (2, 6), (2, 8),
(3, 1), (3, 2), (3, 3), (3, 4), (3, 5), (3, 7), (3, 8);

INSERT INTO rate_override (type_id, label, date_from, date_to, nightly_rate) VALUES
(1, 'Libur Natal dan Tahun Baru', '2026-12-24', '2027-01-01', 450000),
(2, 'Libur Natal dan Tahun Baru', '2026-12-24', '2027-01-01', 525000),
(3, 'Libur Natal dan Tahun Baru', '2026-12-24', '2027-01-01', 795000);

INSERT INTO guest (guest_id, full_name, email, phone_number, city, created_at) VALUES
(1,  'Rizky Ramadhan',   'rizky.ramadhan@gmail.com',   '081331200101', 'Surabaya',   '2026-09-10 10:00+07'),
(2,  'Ayu Wulandari',    'ayu.wulandari@gmail.com',    '081331200102', 'Jakarta',    '2026-09-15 19:20+07'),
(3,  'Fajar Nugroho',    'fajar.nugroho@gmail.com',    '081331200103', 'Bandung',    '2026-09-25 08:45+07'),
(4,  'Melati Hasanah',   'melati.hasanah@gmail.com',   '081331200104', 'Yogyakarta', '2026-10-01 13:10+07'),
(5,  'Kevin Halim',      'kevin.halim@gmail.com',      '081331200105', 'Semarang',   '2026-10-03 21:00+07'),
(6,  'Sinta Maharani',   'sinta.maharani@gmail.com',   '081331200106', 'Denpasar',   '2026-10-05 09:30+07'),
(7,  'Bagus Prakoso',    'bagus.prakoso@gmail.com',    '081331200107', 'Sidoarjo',   '2026-10-06 16:40+07'),
(8,  'Laras Ayuningtyas','laras.ayu@gmail.com',        '081331200108', 'Solo',       '2026-10-08 11:15+07'),
(9,  'Hendra Gunawan',   'hendra.gunawan@gmail.com',   '081331200109', 'Jakarta',    '2026-10-10 20:05+07'),
(10, 'Putri Anggraini',  'putri.anggraini@gmail.com',  '081331200110', 'Kediri',     '2026-10-11 07:50+07'),
(11, 'Dewa Saputra',     'dewa.saputra@gmail.com',     '081331200111', 'Surabaya',   '2026-10-16 08:10+07'),
(12, 'Nabila Zahra',     'nabila.zahra@gmail.com',     '081331200112', 'Bogor',      '2026-10-12 18:30+07'),
(13, 'Yusuf Maulana',    'yusuf.maulana@gmail.com',    '081331200113', 'Madiun',     '2026-10-16 07:30+07'),
(14, 'Clara Wijaya',     'clara.wijaya@gmail.com',     '081331200114', 'Balikpapan', '2026-10-13 12:00+07');

-- room_total tidak diisi: trigger menghitungnya dari tarif per malam.
INSERT INTO reservation (reservation_id, booking_code, guest_id, room_id, check_in, check_out, guests, status, arrival_time, special_request, created_at, expires_at) VALUES
-- sudah check-out
(1,  'JT4K2M', 1,  1, '2026-09-18', '2026-09-20', 2, 'CheckedOut', '15:00', NULL,                                   '2026-09-10 10:05+07', NULL),
(2,  'BR8QW3', 2,  5, '2026-09-25', '2026-09-27', 4, 'CheckedOut', '16:00', 'Butuh tempat parkir untuk 1 mobil.',   '2026-09-15 19:30+07', NULL),
(3,  'CM5TZ7', 3,  3, '2026-10-02', '2026-10-04', 1, 'CheckedOut', '20:00', NULL,                                   '2026-09-25 08:50+07', NULL),
(4,  'MH2LP9', 4,  2, '2026-10-09', '2026-10-11', 2, 'CheckedOut', '14:00', NULL,                                   '2026-10-01 13:15+07', NULL),
(5,  'PN7XC4', 5,  4, '2026-10-10', '2026-10-12', 2, 'CheckedOut', '17:00', NULL,                                   '2026-10-03 21:05+07', NULL),
-- dibatalkan (tanggalnya kembali tersedia)
(6,  'CM9RB1', 6,  3, '2026-10-17', '2026-10-18', 2, 'Cancelled',  NULL,    NULL,                                   '2026-10-05 09:35+07', NULL),
-- sedang menginap
(7,  'BR3HV6', 7,  5, '2026-10-14', '2026-10-17', 3, 'CheckedIn',  '15:30', 'Extra bantal satu.',                   '2026-10-06 16:45+07', NULL),
(8,  'MH6DN2', 8,  2, '2026-10-15', '2026-10-17', 1, 'CheckedIn',  '21:00', NULL,                                   '2026-10-08 11:20+07', NULL),
(9,  'PN4GS8', 14, 4, '2026-10-14', '2026-10-16', 2, 'CheckedIn',  '13:00', NULL,                                   '2026-10-13 12:05+07', NULL),
-- tiba hari ini
(10, 'JT8WE5', 9,  1, '2026-10-16', '2026-10-18', 2, 'Confirmed',  '15:00', 'Check-in agak telat, sekitar jam 9 malam kalau kereta terlambat.', '2026-10-10 20:10+07', NULL),
(11, 'CM2YA7', 10, 3, '2026-10-16', '2026-10-17', 1, 'Confirmed',  '19:00', NULL,                                   '2026-10-11 07:55+07', NULL),
-- akan datang
(12, 'PN5KF3', 11, 4, '2026-10-17', '2026-10-19', 2, 'Pending',    '14:00', NULL,                                   '2026-10-16 08:10+07', '2026-10-16 10:10+07'),
(13, 'BR7MJ4', 12, 5, '2026-10-17', '2026-10-19', 4, 'Confirmed',  '16:00', 'Datang dengan dua anak kecil.',        '2026-10-12 18:35+07', NULL),
(14, 'CM6VU8', 2,  3, '2026-10-23', '2026-10-25', 2, 'Confirmed',  '15:00', NULL,                                   '2026-10-14 09:00+07', NULL),
(15, 'JT3NH9', 13, 1, '2026-10-24', '2026-10-25', 1, 'Pending',    '18:00', NULL,                                   '2026-10-16 07:30+07', '2026-10-16 09:30+07'),
(16, 'MH9PT5', 3,  2, '2026-10-30', '2026-11-01', 2, 'Confirmed',  '14:00', NULL,                                   '2026-10-15 22:10+07', NULL);

-- Pembayaran kamar untuk reservasi Confirmed, CheckedIn, CheckedOut.
-- gateway_ref = ID transaksi contoh dari payment gateway.
INSERT INTO payment (reservation_id, kind, method, amount, paid_at, gateway_ref)
SELECT r.reservation_id, 'Kamar',
       CASE WHEN r.reservation_id % 3 = 0 THEN 'Transfer' ELSE 'QRIS' END,
       r.room_total, r.created_at + INTERVAL '20 minutes',
       'DEMO-' || r.booking_code
  FROM reservation r
 WHERE r.status IN ('Confirmed', 'CheckedIn', 'CheckedOut');

-- Deposit Rp 50.000 saat check-in, dikembalikan saat check-out.
INSERT INTO payment (reservation_id, kind, method, amount, paid_at)
SELECT r.reservation_id, 'Deposit', CASE WHEN r.reservation_id % 2 = 0 THEN 'Debit' ELSE 'Tunai' END,
       50000, r.check_in + TIME '15:00'
  FROM reservation r WHERE r.status IN ('CheckedIn', 'CheckedOut');

INSERT INTO payment (reservation_id, kind, method, amount, paid_at)
SELECT r.reservation_id, 'Refund', 'Tunai', 50000, r.check_out + TIME '11:30'
  FROM reservation r WHERE r.status = 'CheckedOut';

INSERT INTO review (reservation_id, rating, comment, created_at) VALUES
(1, 5, 'Kamarnya bersih dan tenang padahal dekat pusat kota. Sarapan roti dan kopi cukup buat mulai hari.', '2026-09-20 14:00+07'),
(2, 5, 'Namu 28 pas buat kami berempat. Staf bantu atur parkir di gang, vertical garden-nya bikin adem.', '2026-09-27 16:00+07'),
(3, 4, 'Kasur nyaman dan air panas lancar. Parkir mobil agak sempit, lebih enak datang naik motor atau taksi.', '2026-10-04 12:30+07'),
(4, 5, 'Check-in cepat, kamar rapi, jalan kaki ke Pasar Oro-oro Dowo untuk cari sarapan tambahan.', '2026-10-11 13:00+07');

-- Contoh log chatbot (pagi hari demo)
INSERT INTO chat_session (session_id, started_at, last_active_at, device, mode, reservation_id, handed_off) VALUES
('6f1c2a10-0000-4000-8000-000000000001', '2026-10-16 08:40+07', '2026-10-16 08:42+07', 'HP',      'AI',    NULL, FALSE),
('6f1c2a10-0000-4000-8000-000000000002', '2026-10-16 08:50+07', '2026-10-16 08:53+07', 'Desktop', 'AI',    10,   FALSE),
('6f1c2a10-0000-4000-8000-000000000003', '2026-10-16 08:55+07', '2026-10-16 08:57+07', 'Desktop', 'Cepat', NULL, TRUE);

INSERT INTO chat_message (session_id, role, content, tool_name, input_tokens, output_tokens, created_at) VALUES
('6f1c2a10-0000-4000-8000-000000000001', 'user',      'Sabtu sampai Senin buat berdua masih ada?', NULL, NULL, NULL, '2026-10-16 08:40+07'),
('6f1c2a10-0000-4000-8000-000000000001', 'tool',      '{"check_in":"2026-10-17","check_out":"2026-10-19","guests":2}', 'check_availability', NULL, NULL, '2026-10-16 08:40+07'),
('6f1c2a10-0000-4000-8000-000000000001', 'assistant', 'Masih ada 2 pilihan, 2 malam, sarapan termasuk: Namu 21 King Rp 840.000 dan Namu 21 Twin Rp 745.000.', NULL, 2150, 96, '2026-10-16 08:40+07'),
('6f1c2a10-0000-4000-8000-000000000001', 'user',      'Parkir mobil ada?', NULL, NULL, NULL, '2026-10-16 08:42+07'),
('6f1c2a10-0000-4000-8000-000000000001', 'assistant', 'Ada di gang depan, muat 4–5 mobil. Tulis "bawa mobil" di permintaan khusus saat pesan ya.', NULL, 2320, 41, '2026-10-16 08:42+07'),
('6f1c2a10-0000-4000-8000-000000000002', 'user',      'Pesanan JT8WE5 atas nama hendra.gunawan@gmail.com sudah lunas belum?', NULL, NULL, NULL, '2026-10-16 08:50+07'),
('6f1c2a10-0000-4000-8000-000000000002', 'tool',      '{"booking_code":"JT8WE5"}', 'lookup_booking', NULL, NULL, '2026-10-16 08:50+07'),
('6f1c2a10-0000-4000-8000-000000000002', 'assistant', 'Sudah lunas Rp 790.000. Check-in hari ini mulai 14.00 di Namu 21 Twin.', NULL, 2410, 38, '2026-10-16 08:53+07'),
('6f1c2a10-0000-4000-8000-000000000003', 'user',      'Jam check-in?', NULL, NULL, NULL, '2026-10-16 08:55+07'),
('6f1c2a10-0000-4000-8000-000000000003', 'assistant', 'Check-in mulai 14.00, check-out paling lambat 12.00.', NULL, NULL, NULL, '2026-10-16 08:55+07');

INSERT INTO staff (staff_id, full_name, email, role) VALUES
(1, 'Admin Namu',       'nyomang32@gmail.com',   'Owner'),
(2, 'Resepsionis Namu', 'nyomangam32@gmail.com', 'Resepsionis'),
(3, 'Christofer Djuhartono',  'djuhartonochristofer@gmail.com', 'Owner'),
(4, 'Efraim Marvel Oentoro',  'efraimmarvel184@gmail.com',      'Owner'),
(5, 'Muhammad Fariel Mugeni', 'fareillll914@gmail.com',         'Owner');

SELECT setval(pg_get_serial_sequence('room_type', 'type_id'),          (SELECT MAX(type_id) FROM room_type));
SELECT setval(pg_get_serial_sequence('room', 'room_id'),               (SELECT MAX(room_id) FROM room));
SELECT setval(pg_get_serial_sequence('amenity', 'amenity_id'),         (SELECT MAX(amenity_id) FROM amenity));
SELECT setval(pg_get_serial_sequence('guest', 'guest_id'),             (SELECT MAX(guest_id) FROM guest));
SELECT setval(pg_get_serial_sequence('reservation', 'reservation_id'), (SELECT MAX(reservation_id) FROM reservation));
SELECT setval(pg_get_serial_sequence('staff', 'staff_id'),             (SELECT MAX(staff_id) FROM staff));
