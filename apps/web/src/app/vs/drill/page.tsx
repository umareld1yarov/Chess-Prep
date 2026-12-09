import type { Metadata } from 'next';
import { DrillPage } from '@/components/drill/drill-page';
import type { QueryParams } from '@/lib/load-report';

// Партии соперника обычно уже в кеше, но первая выгрузка может занять до минуты.
export const maxDuration = 60;

export const metadata: Metadata = { title: 'Сыграть с соперником — Chess Prep' };

export default function DrillRoute({ searchParams }: { searchParams: Promise<QueryParams> }) {
  return <DrillPage searchParams={searchParams} />;
}
