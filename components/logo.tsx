import Link from 'next/link';

// Wordmark sementara "namu / guesthouse" (Fredoka) sampai ada logo asli.
const sizes = {
  sm: { namu: 'text-[32px]', sub: 'text-[11px]' },
  md: { namu: 'text-[36px]', sub: 'text-[12px]' },
  lg: { namu: 'text-[48px]', sub: 'text-[15px]' },
};

export function Wordmark({ size = 'md' }: { size?: keyof typeof sizes }) {
  const s = sizes[size];
  return (
    <span className="inline-flex flex-col items-end font-logo leading-[0.8] text-nm-orange">
      <span className={`font-bold ${s.namu}`}>namu</span>
      <span className={`mt-[3px] font-semibold italic ${s.sub}`}>guesthouse</span>
    </span>
  );
}

export function Logo({ size = 'md' }: { size?: keyof typeof sizes }) {
  return (
    <Link href="/" aria-label="Namu Guesthouse, beranda" className="inline-flex min-h-11 items-center no-underline">
      <Wordmark size={size} />
    </Link>
  );
}
