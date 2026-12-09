import type { Metadata } from 'next';
import { ReplayPage } from '@/components/replay/replay-page';
import type { QueryParams } from '@/lib/load-report';

// Партии обычно уже в кеше, но первая выгрузка может занять до минуты.
export const maxDuration = 60;

export const metadata: Metadata = { title: 'Переиграть с момента — Chess Prep' };

export default function ReplayRoute({ searchParams }: { searchParams: Promise<QueryParams> }) {
  return <ReplayPage searchParams={searchParams} />;
}
