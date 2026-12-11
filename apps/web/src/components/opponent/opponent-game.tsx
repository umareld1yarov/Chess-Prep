import Link from 'next/link';
import { giftStats, type PlayerAccount } from '@chess-prep/engine';
import { DetailPage } from '@/components/me/detail-page';
import { MeHeader } from '@/components/me/me-header';
import { MistakesPanel } from '@/components/me/mistakes-panel';
import { TiltPanel } from '@/components/me/tilt-panel';
import { TimePanel } from '@/components/me/time-panel';
import { meHref, type DetailView, type MeParams, type PeriodLimit } from '@/components/me/views';
import { BrilliantPanel } from '@/components/me/brilliant-panel';
import { MissedWinsPanel } from '@/components/me/missed-wins-panel';
import { AnalyzeButton } from '@/components/report/analyze-button';
import { HabitHero } from '@/components/report/habit-hero';
import { drillHref } from '@/lib/drill';
import { accountsToQuery, loadReport } from '@/lib/load-report';
import { getAdminDb } from '@/lib/supabase/server';
import { PunishPanel } from './punish-panel';
import { RepertoirePanel } from './repertoire-panel';
import { SteerPanel } from './steer-panel';

/** «Соперник»: дашборд подготовки или один подробный раздел (?view=…, без прогресса). */
export async function OpponentGame({
  accounts,
  limit,
  view,
}: {
  accounts: PlayerAccount[];
  limit?: PeriodLimit;
  view?: DetailView;
}) {
  const data = await loadReport(accounts, 'opponent', limit);
  const { report, mistakes, tilt, time } = data;
  const query = accountsToQuery(accounts);
  const params: MeParams = { query, path: '/', ...(limit && { limit }) };
  const detailHref = (v: DetailView) => meHref(params, { view: v });
  // У соперника тренировки нет; ссылка нужна только карточкам, которые её не показывают.
  const trainHref = '/train';

  if (view && view !== 'progress') {
    return (
      <DetailPage
        view={view}
        data={data}
        trainHref={trainHref}
        backHref={meHref(params)}
        perspective="opponent"
      />
    );
  }

  return (
    <div className="grid gap-6">
      <MeHeader report={report} errors={data.errors} params={params} perspective="opponent" />
      <Link
        href={`/vs?${new URLSearchParams({ ...query }).toString()}`}
        className="w-fit rounded-lg bg-felt px-4 py-2 text-sm font-medium text-white hover:bg-felt-dark"
      >
        Подготовиться к партии с ним →
      </Link>
      {report.totalGames === 0 ? (
        <p className="text-muted">Партий не найдено — отчёт строить не из чего.</p>
      ) : (
        <>
          {getAdminDb() && (
            <AnalyzeButton
              perspective="opponent"
              query={query}
              analyzed={mistakes.analyzedGames}
              total={mistakes.totalGames}
            />
          )}
          <div className="grid gap-6 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
            <HabitHero report={mistakes} perspective="opponent" trainHref={trainHref} />
            <SteerPanel
              report={report}
              moreHref={detailHref('openings')}
              drillHref={drillHref(query)}
            />
          </div>
          <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
            <RepertoirePanel report={report} moreHref={detailHref('openings')} />
            <MistakesPanel
              report={mistakes}
              moreHref={detailHref('mistakes')}
              perspective="opponent"
            />
          </div>
          <div className="grid gap-6 md:grid-cols-2">
            <MissedWinsPanel report={data.missedWins} perspective="opponent" />
            <BrilliantPanel brilliant={data.brilliant} perspective="opponent" />
            <TimePanel
              time={time}
              mainTimeClass={data.mainTimeClass}
              moreHref={detailHref('time')}
              perspective="opponent"
            />
            <TiltPanel tilt={tilt} moreHref={detailHref('tilt')} perspective="opponent" />
            <PunishPanel gifts={giftStats(data.games, accounts)} />
          </div>
        </>
      )}
    </div>
  );
}
