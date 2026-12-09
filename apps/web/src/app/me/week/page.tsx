import type { Metadata } from 'next';
import { WeekPage } from '@/components/week/week-page';
import type { QueryParams } from '@/lib/load-report';

export const maxDuration = 60;

export const metadata: Metadata = { title: 'Итоги недели — Chess Prep' };

export default function WeekRoute({ searchParams }: { searchParams: Promise<QueryParams> }) {
  return <WeekPage searchParams={searchParams} />;
}
