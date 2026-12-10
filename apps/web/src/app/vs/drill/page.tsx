import type { Metadata } from 'next';
import { DrillPage } from '@/components/drill/drill-page';
import type { QueryParams } from '@/lib/load-report';

// Партии соперника обычно уже в кеше, но первая выгрузка может занять до минуты.
export const maxDuration = 60;

/** Заголовок вкладки — по режиму: «против себя» (?self=1) или с соперником. */
export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<QueryParams>;
}): Promise<Metadata> {
  const { self } = await searchParams;
  return {
    title: self === '1' ? 'Сыграть против себя — Chess Prep' : 'Сыграть с соперником — Chess Prep',
  };
}

export default function DrillRoute({ searchParams }: { searchParams: Promise<QueryParams> }) {
  return <DrillPage searchParams={searchParams} />;
}
