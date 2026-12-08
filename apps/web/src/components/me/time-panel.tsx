import type { TimeClass, TimeReport, TroubleErrors } from '@chess-prep/engine';
import { troubleRatio } from '@/components/report/time-text';
import { gamesLabel, ofGamesLabel, percent, TIME_CLASS_LABEL } from '@/lib/format';
import type { Perspective } from '@/lib/perspective';
import { NoData, Panel } from './panel';

const per100 = (errors: number, moves: number) => (100 * errors) / Math.max(1, moves);
const decimal = (x: number) => x.toFixed(1).replace('.', ',');

/** Две полосы: ошибок на 100 ходов спокойно и в цейтноте. */
function Bars({ e }: { e: TroubleErrors }) {
  const calm = per100(e.calmErrors, e.calmMoves);
  const trouble = per100(e.troubleErrors, e.troubleMoves);
  const max = Math.max(calm, trouble, 0.1);
  const rows = [
    { label: 'Спокойно', value: calm, className: 'bg-stone-400' },
    { label: 'В цейтноте', value: trouble, className: 'bg-felt' },
  ];
  return (
    <div className="grid gap-2">
      <p className="text-xs text-muted">Ошибок и зевков на 100 ходов</p>
      {rows.map((r) => (
        <div key={r.label} className="grid grid-cols-[84px_1fr_32px] items-center gap-2 text-sm">
          <span className="text-stone-700">{r.label}</span>
          <span className="h-2 overflow-hidden rounded-full bg-stone-100">
            <span
              className={`block h-full rounded-full ${r.className}`}
              style={{ width: `${(r.value / max) * 100}%` }}
            />
          </span>
          <span className="text-right font-medium">{decimal(r.value)}</span>
        </div>
      ))}
    </div>
  );
}

/** Больше ли ошибок в цейтноте: «в 2,3 раза больше» — только если разница заметная. */
function TroubleVerdict({ e, self }: { e: TroubleErrors; self: boolean }) {
  const calm = per100(e.calmErrors, e.calmMoves);
  const trouble = per100(e.troubleErrors, e.troubleMoves);
  return (
    <p className="text-[15px]">
      {trouble > calm * 1.2 ? (
        <>
          Когда мало времени, ошибок <b>{troubleRatio(e)}</b> больше.
        </>
      ) : trouble < calm * 0.8 ? (
        `В цейтноте ${self ? 'вы ошибаетесь' : 'соперник ошибается'} даже реже, чем обычно.`
      ) : (
        'В цейтноте ошибок примерно столько же, сколько обычно.'
      )}
    </p>
  );
}

/** Время: сколько партий проиграно по часам и насколько цейтнот добавляет ошибок. */
export function TimePanel({
  time,
  mainTimeClass,
  moreHref,
  perspective = 'self',
}: {
  time: TimeReport;
  /** Контроль «главной ошибки»: все карточки дашборда говорят про один контроль. */
  mainTimeClass: TimeClass | null;
  moreHref: string;
  perspective?: Perspective;
}) {
  const s =
    time.sections.find((x) => x.timeClass === mainTimeClass && !x.insufficientData) ??
    time.sections.find((x) => !x.insufficientData) ??
    time.sections[0];
  const e = s?.errors;
  return (
    <Panel
      icon="clock"
      title="Время"
      aside={s && <span>{TIME_CLASS_LABEL[s.timeClass]}</span>}
      more={{ href: moreHref, label: 'Подробно' }}
    >
      {!s ? (
        <NoData>В партиях нет данных о часах — обновите отчёт, часы скачаются заново.</NoData>
      ) : s.insufficientData ? (
        <NoData>Мало партий с часами: {gamesLabel(s.games)}. Выводы появятся позже.</NoData>
      ) : (
        <div className="grid gap-5">
          <div className="grid grid-cols-2 gap-4">
            <div className="grid content-start gap-1">
              <span className="text-2xl font-semibold">{percent(s.lostOnTime / s.games)}</span>
              <span className="text-sm leading-snug text-muted">
                партий проиграно по времени ({s.lostOnTime} из {ofGamesLabel(s.games)})
              </span>
            </div>
            <div className="grid content-start gap-1">
              <span className="text-2xl font-semibold">{percent(s.troubleGames / s.games)}</span>
              <span className="text-sm leading-snug text-muted">партий с цейтнотом</span>
            </div>
          </div>
          {e && e.troubleMoves > 0 && (
            <>
              <TroubleVerdict e={e} self={perspective === 'self'} />
              <Bars e={e} />
            </>
          )}
        </div>
      )}
    </Panel>
  );
}
