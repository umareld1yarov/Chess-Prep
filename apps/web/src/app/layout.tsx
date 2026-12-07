import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { SiteNav } from '@/components/site-nav';
import { getCurrentUser } from '@/lib/auth';
import './globals.css';

export const metadata: Metadata = {
  title: 'Chess Prep — подготовка к сопернику',
  description: 'Разбор своей игры и подготовка к сопернику по партиям с Lichess и Chess.com',
};

export const viewport: Viewport = { themeColor: '#faf8f5' };

export default async function RootLayout({ children }: { children: ReactNode }) {
  const user = await getCurrentUser();
  return (
    <html lang="ru">
      <body className="min-h-dvh font-sans antialiased">
        <SiteNav signedIn={user !== null} />
        {children}
      </body>
    </html>
  );
}
