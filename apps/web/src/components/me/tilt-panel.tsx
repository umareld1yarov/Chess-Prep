import { TILT_MIN_GAMES, type OutcomeStats, type TiltReport } from '@chess-prep/engine';
import { Icon } from '@/components/icons';
import { ResultBar } from '@/components/report/result-bar';
import { gamesLabel, percent } from '@/lib/format';
import { NoData, Panel } from './panel';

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

/** После поражения: играете ли вы хуже сразу после проигрыша. */
export function TiltPanel({ tilt, moreHref }: { tilt: TiltReport; moreHref: string }) {
  return (
    <Panel icon="mood" title="После поражения" more={{ href: moreHref, label: 'Партии' }}>
      {tilt.insufficientData ? (
        <NoData>
          Мало данных: нужно хотя бы {gamesLabel(TILT_MIN_GAMES)} сразу после поражения.
        </NoData>
      ) : (
        <div className="grid gap-5">
          <p className="text-[15px] leading-snug">
            {tilt.tilts ? (
              <>
                Сразу после проигрыша вы набираете <b>{percent(tilt.afterLoss.score)}</b> вместо
                обычных {percent(tilt.baseline)}.
              </>
            ) : (
              <>После поражений вы держите свой уровень — тильт не ваша проблема.</>
            )}
          </p>
          <div className="grid gap-2">
            <Row label="После поражения" stats={tilt.afterLoss} />
            <Row label="После победы" stats={tilt.afterWin} />
          </div>
          {tilt.tilts && (
            <p className="flex items-start gap-3 rounded-md bg-amber-50 px-4 py-3 text-sm text-amber-900">
              <Icon name="bulb" className="mt-0.5 text-amber-500" />
              Проиграли — перерыв 10–15 минут. Два поражения подряд — конец сессии.
            </p>
          )}
        </div>
      )}
    </Panel>
  );
}
