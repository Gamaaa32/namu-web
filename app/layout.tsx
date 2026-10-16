import type { Metadata } from 'next';
import { Fredoka, JetBrains_Mono, Plus_Jakarta_Sans, Unbounded } from 'next/font/google';
import './globals.css';

const jakarta = Plus_Jakarta_Sans({ variable: '--font-jakarta', subsets: ['latin'] });
const unbounded = Unbounded({ variable: '--font-unbounded', subsets: ['latin'], weight: '800' });
const jetbrains = JetBrains_Mono({ variable: '--font-jetbrains', subsets: ['latin'], weight: '700' });
const fredoka = Fredoka({ variable: '--font-fredoka', subsets: ['latin'], weight: ['600', '700'] });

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
