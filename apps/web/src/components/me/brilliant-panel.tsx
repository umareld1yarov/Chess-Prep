import Link from 'next/link';
import type { BrilliantMove, BrilliantReport } from '@chess-prep/engine';
import { moveUrl } from '@/components/report/mistake-row';
import { figurine } from '@/lib/figurine';
import { formatDate } from '@/lib/format';
import type { Perspective } from '@/lib/perspective';
import { MiniBoard } from './mini-board';
import { NoData, Panel } from './panel';

/** Сколько ходов показываем в карточке. */
const MAX_ROWS = 3;
/** Кого отдали (винительный падеж). */
const PIECE: Record<string, string> = {
  p: 'пешку',
  n: 'коня',
  b: 'слона',
  r: 'ладью',
  q: 'ферзя',
};

const TEXT: Record<Perspective, { played: string; missed: string; none: string }> = {
  self: {
    played: 'Ваши жертвы',
    missed: 'Упущено',
    none: 'В разобранных партиях жертв не нашлось — ни сыгранных, ни упущенных.',
  },
  opponent: {
    played: 'Его жертвы',
    missed: 'Он упустил',
    none: 'Соперник не жертвует и не упускает жертв — играет без резких ходов.',
  },
};

const moveText = (b: BrilliantMove, san: string) =>
  figurine(`${b.moveNumber}${b.color === 'white' ? '.' : '…'} ${san}`);

function Row({ b }: { b: BrilliantMove }) {
  const missed = b.playedSan !== undefined;
  return (
    <li>
      <a
        href={moveUrl(b)}
        target="_blank"
        rel="noreferrer"
        className="-mx-2 flex items-center gap-3 rounded-md px-2 py-1.5 hover:bg-stone-50"
      >
        <MiniBoard fen={b.fenBefore} orientation={b.color} />
        <span className="grid min-w-0 gap-0.5">
          <span className="text-sm font-medium">
            {missed ? 'Можно было ' : ''}
            {moveText(b, b.san)}
            {missed ? '' : '!!'} — {missed ? 'отдать' : 'отдали'} {PIECE[b.piece] ?? 'фигуру'}
          </span>
          <span className="text-xs text-muted">
            {missed && b.playedSan && <>Сыграно {figurine(b.playedSan)}, </>}
            {formatDate(b.playedAt)}
          </span>
        </span>
        <span className={`ml-auto text-sm font-medium ${missed ? 'text-muted' : 'text-win'}`}>
          {missed ? 'Упущено' : 'Блестяще'}
        </span>
      </a>
    </li>
  );
}

/**
 * Блестящие ходы: жертвы материала, после которых позиция стала лучше, и жертвы, которые
 * можно было сыграть вместо ошибки. Своё — повод для гордости и тема тренировки.
 */
export function BrilliantPanel({
  brilliant,
  trainHref,
  perspective = 'self',
}: {
  brilliant: BrilliantReport;
  /** Тренировка упущенных жертв (только своя игра). */
  trainHref?: string;
  perspective?: Perspective;
}) {
  const text = TEXT[perspective];
  const { played, missed } = brilliant;
  const rows = [...played.slice(0, 2), ...missed].slice(0, MAX_ROWS);
  return (
    <Panel icon="spark" iconClass="text-brass" title="Блестящие ходы">
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-lg bg-stone-50 px-3 py-2">
          <div className="text-xs text-muted">{text.played}</div>
          <div className="text-2xl font-semibold text-win">{played.length}</div>
        </div>
        <div className="rounded-lg bg-stone-50 px-3 py-2">
          <div className="text-xs text-muted">{text.missed}</div>
          <div className="text-2xl font-semibold">{missed.length}</div>
        </div>
      </div>
      {rows.length === 0 ? (
        <NoData>{text.none}</NoData>
      ) : (
        <ol className="grid gap-2">
          {rows.map((b) => (
            <Row key={`${b.gameId}-${b.ply}`} b={b} />
          ))}
        </ol>
      )}
      <p className="text-xs text-muted">
        Жертва — отдать фигуру ради атаки или выигрыша. Из {brilliant.analyzedGames} разобранных
        партий.
      </p>
      {trainHref && missed.length > 0 && (
        <Link
          href={trainHref}
          className="self-start rounded-md border border-stone-200 px-3 py-1.5 text-sm hover:bg-stone-50"
        >
          Тренировать жертвы
        </Link>
      )}
    </Panel>
  );
}
