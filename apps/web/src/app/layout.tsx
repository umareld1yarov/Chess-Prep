import type { Metadata, Viewport } from 'next';
import { Golos_Text } from 'next/font/google';
import type { ReactNode } from 'react';
import { SiteNav } from '@/components/site-nav';
import { getCurrentUser } from '@/lib/auth';
import './globals.css';

/** Golos — современный гротеск, нарисованный под русский интерфейс. */
const golos = Golos_Text({
  subsets: ['latin', 'cyrillic'],
  weight: ['400', '500', '600'],
  variable: '--font-golos',
});

export const metadata: Metadata = {
  title: 'Chess Prep — подготовка к сопернику',
  description: 'Разбор своей игры и подготовка к сопернику по партиям с Lichess и Chess.com',
};

export const viewport: Viewport = { themeColor: '#0c0e1c' };

export default async function RootLayout({ children }: { children: ReactNode }) {
  const user = await getCurrentUser();
  return (
    <html lang="ru" className={golos.variable}>
      <body className="min-h-dvh font-sans antialiased">
        <SiteNav signedIn={user !== null} />
        <div className="lg:pl-60">{children}</div>
      </body>
    </html>
  );
}
