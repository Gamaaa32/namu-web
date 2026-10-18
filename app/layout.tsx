import type { Metadata } from 'next';
import localFont from 'next/font/local';
import './globals.css';

// Font dari assets/fonts (OFL, sama dengan PDF bukti), jadi build tidak perlu mengunduh dari Google.
// Rentang berat: file statis terdekat dipakai untuk berat di antaranya (mis. 700 → file 600), tanpa bold palsu.
const jakarta = localFont({
  variable: '--font-jakarta',
  src: [
    { path: '../assets/fonts/Jakarta-400.ttf', weight: '400 500', style: 'normal' },
    { path: '../assets/fonts/Jakarta-600.ttf', weight: '600 700', style: 'normal' },
    { path: '../assets/fonts/Jakarta-800.ttf', weight: '800', style: 'normal' },
  ],
});
const unbounded = localFont({ variable: '--font-unbounded', src: '../assets/fonts/Unbounded-800.ttf', weight: '800' });
const jetbrains = localFont({ variable: '--font-jetbrains', src: '../assets/fonts/Mono-700.ttf', weight: '700' });
const fredoka = localFont({ variable: '--font-fredoka', src: '../assets/fonts/Fredoka-700.ttf', weight: '600 700' });

export const metadata: Metadata = {
  title: 'Namu Guesthouse Malang',
  description: 'Pesan kamar di Namu Guesthouse, Jl. Lasem No. 03, Oro-oro Dowo, Malang. Sarapan termasuk.',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html
      lang="id"
      className={`${jakarta.variable} ${unbounded.variable} ${jetbrains.variable} ${fredoka.variable} antialiased`}
    >
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
