import type { Metadata, Viewport } from 'next';
import { Golos_Text } from 'next/font/google';
import { cookies } from 'next/headers';
import type { ReactNode } from 'react';
import { SiteNav } from '@/components/site-nav';
import { getCurrentUser } from '@/lib/auth';
import { parseTheme, THEME_COOKIE } from '@/lib/theme';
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

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f5f6f8' },
    { media: '(prefers-color-scheme: dark)', color: '#0f1013' },
  ],
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const user = await getCurrentUser();
  const theme = parseTheme((await cookies()).get(THEME_COOKIE)?.value);
  return (
    <html lang="ru" data-theme={theme} className={golos.variable}>
      <body className="min-h-dvh font-sans antialiased">
        <SiteNav signedIn={user !== null} theme={theme} />
        <div className="lg:pl-60">{children}</div>
      </body>
    </html>
  );
}
