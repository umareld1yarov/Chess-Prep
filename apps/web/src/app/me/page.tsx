import type { Metadata } from 'next';
import { ReportPage, type SearchParams } from '@/components/report/report-page';

// Скачивание партий может занять десятки секунд; позже уедет в фоновый воркер.
export const maxDuration = 60;

export const metadata: Metadata = { title: 'Моя игра — Chess Prep' };

export default function MyGamePage({ searchParams }: { searchParams: SearchParams }) {
  return <ReportPage perspective="self" searchParams={searchParams} />;
}
