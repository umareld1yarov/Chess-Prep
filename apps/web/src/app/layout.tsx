import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import './globals.css';

export const metadata: Metadata = {
  title: 'Chess Prep — подготовка к сопернику',
  description: 'Дебютный репертуар соперника по партиям с Lichess и Chess.com',
};

export const viewport: Viewport = { themeColor: '#faf8f5' };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ru">
      <body className="min-h-dvh font-sans antialiased">{children}</body>
    </html>
  );
}
