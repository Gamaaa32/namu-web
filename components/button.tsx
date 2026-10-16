import Link from 'next/link';
import type { ComponentProps } from 'react';

// Varian dari artboard. "primary" (oranye) hanya satu per layar.
const variants = {
  primary: 'btn-primary bg-nm-orange text-nm-ink font-display text-[14px] leading-none',
  dark: 'bg-nm-ink text-white font-bold',
  secondary: 'bg-white text-nm-ink border-[1.5px] border-nm-line font-semibold',
  glass: 'glass-chip text-white font-bold',
  outline: 'border border-white/40 text-white font-bold',
};

const sizes = {
  md: 'min-h-12 px-5 rounded-2xl',
  lg: 'min-h-14 px-6 rounded-[18px]',
  pill: 'min-h-11 px-4 rounded-full text-[14px]',
};

type Style = { variant?: keyof typeof variants; size?: keyof typeof sizes; className?: string };

const classes = ({ variant = 'secondary', size = 'md', className = '' }: Style) =>
  `btn inline-flex items-center justify-center gap-2 no-underline cursor-pointer disabled:cursor-not-allowed disabled:opacity-60 ${variants[variant]} ${sizes[size]} ${className}`;

export function Button({ variant, size, className, type = 'button', ...rest }: Style & ComponentProps<'button'>) {
  return <button type={type} className={classes({ variant, size, className })} {...rest} />;
}

// Link yang tampil sebagai tombol. Link eksternal otomatis buka tab baru.
export function ButtonLink({ variant, size, className, href, children, ...rest }: Style & ComponentProps<'a'> & { href: string }) {
  const cls = classes({ variant, size, className });
  if (/^https?:/.test(href)) {
    return (
      <a href={href} target="_blank" rel="noopener" className={cls} {...rest}>
        {children}
        <span className="sr-only"> (tab baru)</span>
      </a>
    );
  }
  return (
    <Link href={href} className={cls} {...rest}>
      {children}
    </Link>
  );
}
