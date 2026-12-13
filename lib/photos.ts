// Foto di public/photos (peta lengkap: design/PHOTOS.md).
// Foto asli Namu (dari listing Traveloka, dipakai dengan izin pemilik), diperbesar untuk web.
export const ILLUSTRATIVE = false;

export const PHOTOS = {
  hero: '/photos/hero.jpg',
  heroWide: '/photos/hero-wide.jpg',
  breakfast: '/photos/fasilitas-sarapan.jpg',
  garden: '/photos/fasilitas-vertical-garden.jpg',
  location: '/photos/lokasi-malang.jpg',
  roomBackdrop: '/photos/latar-kamar.jpg',
};

const ROOM_ALT: Record<string, string> = {
  'namu-21-twin': 'Kamar Namu dengan dua ranjang dan dinding semen ekspos',
  'namu-21-king': 'Kamar Namu dengan ranjang besar, lampu gantung, dan meja kerja',
  'namu-28': 'Pintu kamar Namu di teras dengan tanaman',
};

/** Foto utama tipe kamar. Galeri -2 … -6 menyusul bersama foto asli. */
export const roomPhoto = (slug: string) => ({ src: `/photos/${slug}-1.jpg`, alt: ROOM_ALT[slug] ?? '' });
