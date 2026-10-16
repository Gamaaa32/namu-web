import Image from 'next/image';

/**
 * Foto penuh sebagai latar (absolute, mengisi induk yang relative).
 * Tanpa src (foto asli belum ada): gradasi gelap, bukan foto stok (design/README.md).
 */
export function PhotoFill({ src, alt = '', priority, className = '' }: { src: string | null; alt?: string; priority?: boolean; className?: string }) {
  if (!src) {
    return <div aria-hidden="true" className={`absolute inset-0 bg-[linear-gradient(160deg,#5a4636_0%,#2b241f_55%,#1E1B18_100%)] ${className}`} />;
  }
  return (
    <Image
      src={src}
      alt={alt}
      fill
      priority={priority}
      sizes="(min-width: 768px) 50vw, 100vw"
      className={`object-cover ${className}`}
    />
  );
}
