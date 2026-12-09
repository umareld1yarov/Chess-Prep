import type { Metadata } from 'next';
import { ScoutPage } from '@/components/scout/scout-page';
import type { QueryParams } from '@/lib/load-report';

export const maxDuration = 60;

export const metadata: Metadata = { title: 'Глазами соперника — Chess Prep' };

export default function ScoutRoute({ searchParams }: { searchParams: Promise<QueryParams> }) {
  return <ScoutPage searchParams={searchParams} />;
}
