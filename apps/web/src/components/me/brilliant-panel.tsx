import Link from 'next/link';
import type { BrilliantReport } from '@chess-prep/engine';
import type { Perspective } from '@/lib/perspective';
import { ofAnalyzedLabel } from '@/lib/format';
import { BrilliantList } from './brilliant-list';
import { HowCounted } from './how-counted';
import { NoData, Panel } from './panel';

/** Сколько ходов показываем в карточке. */
const MAX_ROWS = 3;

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

/**
 * Блестящие ходы: жертвы материала, после которых позиция стала лучше, и жертвы, которые
 * можно было сыграть вместо ошибки. Своё — повод для гордости и тема тренировки.
 */
export function BrilliantPanel({
  titleHidden = false,
  brilliant,
  trainHref,
  perspective = 'self',
  max = MAX_ROWS,
}: {
  /** На подробной странице заголовок уже есть. */
  titleHidden?: boolean;
  brilliant: BrilliantReport;
  /** Сколько ходов показать: на дашборде 3, в подробном разделе — все. */
  max?: number;
  /** Тренировка упущенных жертв (только своя игра). */
  trainHref?: string;
  perspective?: Perspective;
}) {
  const text = TEXT[perspective];
  const { played, missed } = brilliant;
  const rows = [...played.slice(0, Math.max(2, max - missed.length)), ...missed].slice(0, max);
  return (
    <Panel titleHidden={titleHidden} icon="spark" iconClass="text-brass" title="Блестящие ходы">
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
        <BrilliantList moves={rows} perspective={perspective} />
      )}
      <HowCounted>
        Жертва — отдать фигуру ради атаки или выигрыша. Из{' '}
        {ofAnalyzedLabel(brilliant.analyzedGames)}.
      </HowCounted>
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
