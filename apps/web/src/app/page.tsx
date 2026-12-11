import { redirect } from 'next/navigation';
import { ReportPage, type SearchParams } from '@/components/report/report-page';

// Скачивание партий может занять десятки секунд; позже уедет в фоновый воркер.
export const maxDuration = 60;

/**
 * Полный отчёт о сопернике. Без ника — на «Подготовку к партии»: вход в раздел один,
 * а сюда ведёт «Полный отчёт о сопернике» оттуда.
 */
export default async function OpponentPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  if (!params.lichess && !params.chesscom) redirect('/vs');
  return <ReportPage perspective="opponent" searchParams={Promise.resolve(params)} />;
}
