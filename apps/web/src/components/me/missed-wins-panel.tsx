import Link from 'next/link';
import type { MissedWinsReport } from '@chess-prep/engine';
import { inGamesLabel, percent } from '@/lib/format';
import type { Perspective } from '@/lib/perspective';
import { MissedWinsList } from './missed-wins-list';
import { HowCounted } from './how-counted';
import { NoData, Panel } from './panel';

/** Сколько упущенных побед показываем в карточке. */
const MAX_ROWS = 3;
/** Доля упущенных, с которой даём совет: перевес уходит заметно часто. */
const TIP_SHARE = 0.3;

const points = (x: number) => String(x).replace('.', ',');

const TEXT: Record<
  Perspective,
  {
    summary: (r: MissedWinsReport) => string;
    tip: string;
    allWon: string;
    few: string;
  }
> = {
  self: {
    summary: (r) =>
      `Выигрышная позиция была в ${inGamesLabel(r.winningGames)}, выиграли вы ${r.converted}. ` +
      `Потеряно очков: ${points(r.pointsLost)}.`,
    tip: 'Получили перевес — играйте проще: меняйте фигуры, защищайте свои, не спешите с атакой.',
    allWon: 'Все выигранные позиции вы довели до победы.',
    few: 'Мало партий с выигранной позицией — выводов пока нет.',
  },
  opponent: {
    summary: (r) =>
      `Выигрышная позиция была у соперника в ${inGamesLabel(r.winningGames)}, выиграл он ${r.converted}. ` +
      `Упустил очков: ${points(r.pointsLost)}.`,
    tip: 'Даже в плохой позиции не сдавайтесь: соперник часто упускает перевес.',
    allWon: 'Выигранные позиции соперник доводит до победы — на его ошибку в конце не надейтесь.',
    few: 'Мало партий с выигранной позицией у соперника — выводов пока нет.',
  },
};

/** Упущенные победы: был выигрыш на доске, а итог — ничья или поражение. */
export function MissedWinsPanel({
  titleHidden = false,
  report: r,
  trainHref,
  convertHref,
  perspective = 'self',
  rows = MAX_ROWS,
}: {
  /** На подробной странице заголовок уже есть. */
  titleHidden?: boolean;
  report: MissedWinsReport;
  /** Сколько партий показать: на дашборде 3, в подробном разделе — все. */
  rows?: number;
  /** Тренировка позиций, где перевес начал уходить (только своя игра). */
  trainHref?: string;
  /** «Доведи до победы»: доиграть эти позиции против бота (только своя игра). */
  convertHref?: string;
  perspective?: Perspective;
}) {
  const text = TEXT[perspective];
  const share = r.winningGames > 0 ? r.missed.length / r.winningGames : 0;
  return (
    <Panel titleHidden={titleHidden} icon="trophy" iconClass="text-brass" title="Упущенные победы">
      {r.insufficientData ? (
        <NoData>{text.few}</NoData>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-lg bg-stone-50 px-3 py-2">
              <div className="text-xs text-muted">Доведено до победы</div>
              <div className="text-2xl font-semibold text-win">
                {percent(r.converted / r.winningGames)}
              </div>
            </div>
            <div className="rounded-lg bg-stone-50 px-3 py-2">
              <div className="text-xs text-muted">Упущено побед</div>
              <div className="text-2xl font-semibold text-loss">{r.missed.length}</div>
            </div>
          </div>
          {r.missed.length === 0 ? (
            <NoData>{text.allWon}</NoData>
          ) : (
            <MissedWinsList wins={r.missed.slice(0, rows)} perspective={perspective} />
          )}
          {share >= TIP_SHARE && <p className="text-sm text-amber-800">{text.tip}</p>}
        </>
      )}
      <HowCounted>
        {!r.insufficientData && `${text.summary(r)} `}
        Выигрышная позиция — перевес +3 и больше (лишняя фигура) или мат. Из {r.analyzedGames}{' '}
        разобранных партий.
      </HowCounted>
      {r.missed.length > 0 && (trainHref || convertHref) && (
        <div className="flex flex-wrap gap-2">
          {convertHref && (
            <Link
              href={convertHref}
              className="rounded-md bg-felt px-3 py-1.5 text-sm font-medium text-white hover:bg-felt-dark"
            >
              Доведи до победы против бота
            </Link>
          )}
          {trainHref && (
            <Link
              href={trainHref}
              className="rounded-md border border-stone-200 px-3 py-1.5 text-sm hover:bg-stone-50"
            >
              Тренировать реализацию перевеса
            </Link>
          )}
        </div>
      )}
    </Panel>
  );
}
