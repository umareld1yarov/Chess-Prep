import { ReportPage, type SearchParams } from '@/components/report/report-page';

// Скачивание партий может занять десятки секунд; позже уедет в фоновый воркер.
export const maxDuration = 60;

export default function OpponentPage({ searchParams }: { searchParams: SearchParams }) {
  return <ReportPage perspective="opponent" searchParams={searchParams} />;
}
