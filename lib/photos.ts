// Foto di public/photos (peta lengkap: design/PHOTOS.md).
// Masih foto ilustrasi: ganti file dengan foto asli Namu (nama sama), lalu set ILLUSTRATIVE = false.
export const ILLUSTRATIVE = true;

export const PHOTOS = {
  hero: '/photos/hero.jpg',
  breakfast: '/photos/fasilitas-sarapan.jpg',
  garden: '/photos/fasilitas-vertical-garden.jpg',
  location: '/photos/lokasi-malang.jpg',
  roomBackdrop: '/photos/latar-kamar.jpg',
};

const ROOM_ALT: Record<string, string> = {
  'namu-21-twin': 'Kamar dengan ranjang besi dan jendela',
  'namu-21-king': 'Kamar dengan dinding bata ekspos dan kamar mandi kaca',
  'namu-28': 'Kamar terang dengan dinding bata putih',
};

/** Foto utama tipe kamar. Galeri -2 … -6 menyusul bersama foto asli. */
export const roomPhoto = (slug: string) => ({ src: `/photos/${slug}-1.jpg`, alt: ROOM_ALT[slug] ?? '' });
