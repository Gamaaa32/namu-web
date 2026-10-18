import { getApps, initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';

// Konfigurasi web Firebase memang publik (docs/SETUP.md). Rahasia ada di FIREBASE_ADMIN_* (server).
const config = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

export const firebaseConfigured = Boolean(config.apiKey && config.authDomain && config.projectId);
export const firebaseAuth = () => getAuth(getApps()[0] ?? initializeApp(config));

/** Kode error Firebase Auth → pesan untuk pengguna. */
export const FIREBASE_ERRORS: Record<string, string> = {
  'auth/invalid-credential': 'Email atau password salah.',
  'auth/wrong-password': 'Email atau password salah.',
  'auth/user-not-found': 'Email atau password salah.',
  'auth/invalid-email': 'Email belum benar.',
  'auth/email-already-in-use': 'Email ini sudah terdaftar. Pilih Masuk, atau masuk dengan Google.',
  'auth/weak-password': 'Password minimal 6 karakter.',
  'auth/too-many-requests': 'Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.',
  'auth/popup-closed-by-user': 'Jendela login Google ditutup sebelum selesai.',
  'auth/popup-blocked': 'Browser memblokir jendela login Google. Izinkan pop-up lalu coba lagi.',
  'auth/network-request-failed': 'Koneksi internet bermasalah.',
  'auth/operation-not-allowed': 'Cara masuk ini belum diaktifkan. Hubungi Namu lewat WhatsApp.',
};
