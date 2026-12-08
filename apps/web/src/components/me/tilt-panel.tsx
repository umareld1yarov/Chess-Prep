import { TILT_MIN_GAMES, type OutcomeStats, type TiltReport } from '@chess-prep/engine';
import type { ReactNode } from 'react';
import { Icon } from '@/components/icons';
import { ResultBar } from '@/components/report/result-bar';
import { gamesLabel, percent } from '@/lib/format';
import type { Perspective } from '@/lib/perspective';
import { NoData, Panel } from './panel';

/** Вывод и совет: свой тильт — сделать перерыв, тильт соперника — давить после его поражения. */
const TEXT: Record<
  Perspective,
  { tilts: (after: string, usual: string) => ReactNode; steady: string; tip: string }
> = {
  self: {
    tilts: (after, usual) => (
      <>
        Сразу после проигрыша вы набираете <b>{after}</b> вместо обычных {usual}.
      </>
    ),
    steady: 'После поражений вы держите свой уровень — тильт не ваша проблема.',
    tip: 'Проиграли — перерыв 10–15 минут. Два поражения подряд — конец сессии.',
  },
  opponent: {
    tilts: (after, usual) => (
      <>
        Сразу после проигрыша соперник набирает <b>{after}</b> вместо обычных {usual}.
      </>
    ),
    steady: 'Поражения соперника не выбивают: после них он играет на своём обычном уровне.',
    tip: 'Если он только что проиграл — играйте на давление и не соглашайтесь на раннюю ничью.',
  },
};

function Row({ label, stats }: { label: string; stats: OutcomeStats }) {
  return (
    <div className="flex items-center gap-3 text-sm">
      <span className="w-32 text-stone-700">{label}</span>
      {stats.games > 0 ? (
        <ResultBar stats={stats} />
      ) : (
        <span className="text-muted">нет партий</span>
      )}
    </div>
  );
}

/** После поражения: играет ли игрок хуже сразу после проигрыша. */
export function TiltPanel({
  tilt,
  moreHref,
  perspective = 'self',
}: {
  tilt: TiltReport;
  moreHref: string;
  perspective?: Perspective;
}) {
  const text = TEXT[perspective];
  return (
    <Panel icon="mood" title="После поражения" more={{ href: moreHref, label: 'Партии' }}>
      {tilt.insufficientData ? (
        <NoData>
          Мало данных: нужно хотя бы {gamesLabel(TILT_MIN_GAMES)} сразу после поражения.
        </NoData>
      ) : (
        <div className="grid gap-5">
          <p className="text-[15px] leading-snug">
            {tilt.tilts
              ? text.tilts(percent(tilt.afterLoss.score), percent(tilt.baseline))
              : text.steady}
          </p>
          <div className="grid gap-2">
            <Row label="После поражения" stats={tilt.afterLoss} />
            <Row label="После победы" stats={tilt.afterWin} />
          </div>
          {tilt.tilts && (
            <p className="flex items-start gap-3 rounded-md bg-amber-50 px-4 py-3 text-sm text-amber-900">
              <Icon name="bulb" className="mt-0.5 text-amber-500" />
              {text.tip}
            </p>
          )}
        </div>
      )}
    </Panel>
  );
}
