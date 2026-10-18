'use server';

import { redirect } from 'next/navigation';
import { setBookingCookie, type PayMethod } from '@/lib/booking-cookie';
import { q } from '@/lib/db';
import { friendlyDbError, pgCode } from '@/lib/db-errors';
import { currentGuest } from '@/lib/guest-auth';
import { isoDate } from '@/lib/format';
import { now } from '@/lib/now';
import { getAlternatives, getRoomTypeBySlug, type Alternative } from '@/lib/rooms';
import { ARRIVALS, parseStay } from '@/lib/stay';

export type CheckoutState = {
  error?: string;
  fieldErrors?: Partial<Record<Field, string>>;
  /** Kamar habis (0 baris dari nm_create_reservation atau 23P01): pilihan dari nm_alternatives. */
  unavailable?: { typeName: string; checkIn: string; checkOut: string; alternatives: Alternative[] };
  values?: Partial<Record<Field, string>>;
};

type Field = 'name' | 'email' | 'phone' | 'city' | 'arrival' | 'request' | 'method' | 'agree';


const METHODS: Record<string, PayMethod> = { qris: 'QRIS', va: 'Transfer' };
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const text = (fd: FormData, key: string) => String(fd.get(key) ?? '').trim();

/** Wajib login. Validasi ulang di server (jangan percaya form), lalu nm_create_reservation. */
export async function createReservation(_prev: CheckoutState, fd: FormData): Promise<CheckoutState> {
  // Email selalu dari akun yang login, bukan dari form.
  const guest = await currentGuest();
  if (!guest) return { error: 'Sesi masuk sudah habis. Muat ulang halaman lalu masuk lagi.' };
  const values = {
    name: text(fd, 'name'),
    email: guest.email,
    phone: text(fd, 'phone'),
    city: text(fd, 'city'),
    arrival: text(fd, 'arrival'),
    request: text(fd, 'request'),
    method: text(fd, 'method'),
    agree: fd.get('agree') ? 'on' : '',
  };

  const fieldErrors: CheckoutState['fieldErrors'] = {};
  if (values.name.length < 2 || values.name.length > 100) fieldErrors.name = 'Isi nama lengkap sesuai KTP.';
  if (!EMAIL.test(values.email) || values.email.length > 100) fieldErrors.email = 'Email belum benar.';
  const phone = values.phone.replace(/[\s\-().]/g, '');
  if (!/^\+?\d{8,15}$/.test(phone)) fieldErrors.phone = 'Nomor WhatsApp belum benar, contoh 0812 3456 7890.';
  if (values.city.length > 50) fieldErrors.city = 'Maksimal 50 karakter.';
  if (!ARRIVALS.some((a) => a.value === values.arrival)) fieldErrors.arrival = 'Pilih perkiraan jam tiba.';
  if (values.request.length > 300) fieldErrors.request = 'Maksimal 300 karakter.';
  if (!METHODS[values.method]) fieldErrors.method = 'Pilih metode bayar.';
  if (!values.agree) fieldErrors.agree = 'Centang dulu persetujuan aturan menginap.';
  if (Object.keys(fieldErrors).length) return { fieldErrors, values };

  const type = await getRoomTypeBySlug(text(fd, 'type'));
  if (!type) return { error: 'Tipe kamar tidak dikenal. Pilih ulang kamarnya.', values };
  const t = await now();
  const stay = parseStay({ in: text(fd, 'in'), out: text(fd, 'out'), tamu: text(fd, 'tamu') }, isoDate(t), type.max_guests);
  if (stay.error) return { error: stay.error, values };

  const unavailable = async (): Promise<CheckoutState> => ({
    values,
    unavailable: {
      typeName: type.type_name,
      checkIn: stay.checkIn,
      checkOut: stay.checkOut,
      alternatives: await getAlternatives(type.type_id, stay.checkIn, stay.checkOut, stay.guests, t),
    },
  });

  let created: { booking_code: string } | undefined;
  try {
    await q('SELECT nm_expire_pending($1)', [t]);
    [created] = await q<{ booking_code: string }>(
      'SELECT * FROM nm_create_reservation($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)',
      [type.type_id, stay.checkIn, stay.checkOut, stay.guests, values.name, values.email, phone, values.city || null, values.arrival, values.request, t],
    );
  } catch (e) {
    if (pgCode(e) === '23P01') return unavailable(); // kalah cepat dengan tamu lain
    return { error: friendlyDbError(e), values };
  }
  if (!created) return unavailable(); // 0 baris: tidak ada kamar kosong

  // Belum ada payment gateway: mode demo, QR placeholder (docs/API.md).
  await setBookingCookie({ code: created.booking_code, email: values.email, method: METHODS[values.method] });
  redirect(`/bayar/${created.booking_code}`);
}
