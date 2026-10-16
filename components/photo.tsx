import Image from 'next/image';

/**
 * Foto penuh sebagai latar (absolute, mengisi induk yang relative).
 * Tanpa src: gradasi gelap, bukan foto stok (design/README.md).
 */
export function PhotoFill({
  src,
  alt = '',
  priority,
  sizes = '(min-width: 768px) 66vw, 100vw',
  className = '',
}: {
  src: string | null;
  alt?: string;
  priority?: boolean;
  sizes?: string;
  className?: string;
}) {
  if (!src) {
    return <div aria-hidden="true" className={`absolute inset-0 bg-[linear-gradient(160deg,#5a4636_0%,#2b241f_55%,#1E1B18_100%)] ${className}`} />;
  }
  return <Image src={src} alt={alt} fill priority={priority} sizes={sizes} className={`object-cover ${className}`} />;
}

/** Label kecil "Foto ilustrasi" selama foto belum foto asli Namu (design/PHOTOS.md). */
export function IllustrativeTag({ className = '' }: { className?: string }) {
  return (
    <span className={`relative rounded-full bg-nm-ink/55 px-3 py-1.5 text-[13px] font-semibold text-white ${className}`}>
      Foto ilustrasi
    </span>
  );
}
