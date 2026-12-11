import type { Metadata } from 'next';
import { MatchupPage } from '@/components/matchup/matchup-page';
import type { QueryParams } from '@/lib/load-report';

// Качаем партии двух игроков по очереди — это может занять до минуты.
export const maxDuration = 60;

export const metadata: Metadata = { title: 'Подготовка к партии — Chess Prep' };

export default function VsPage({ searchParams }: { searchParams: Promise<QueryParams> }) {
  return <MatchupPage searchParams={searchParams} />;
}
