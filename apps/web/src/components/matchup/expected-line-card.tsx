import type { ExpectedLine } from '@chess-prep/engine';
import { HowCounted } from '@/components/me/how-counted';
import { Panel } from '@/components/me/panel';
import { cn } from '@/lib/utils';
import { moveLabel, percent } from '@/lib/format';
import { figurine, figurineText } from '@/lib/figurine';
import { lineEndText } from '@/lib/matchup-text';
import { DrillLink } from '@/components/drill/drill-link';
import { ResultBar } from '../report/result-bar';

/** Ход за ходом: кто ходит, насколько это для него типично и как обоим тут играется. */
export function ExpectedLineCard({ line, drillHref }: { line: ExpectedLine; drillHref?: string }) {
  return (
    <Panel icon="trend" title="Ожидаемая линия">
      {line.moves.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-muted">
              <tr>
                <th className="py-2 pr-3 font-normal">Ход</th>
                <th className="py-2 pr-3 font-normal">Как часто</th>
                <th className="py-2 pr-3 font-normal">Вы</th>
                <th className="py-2 font-normal">Соперник</th>
              </tr>
            </thead>
            <tbody>
              {line.moves.map((m) => (
                <tr key={m.ply} className="border-t border-stone-100">
                  <td
                    className={cn('py-2 pr-3 whitespace-nowrap', m.by === 'me' && 'font-semibold')}
                  >
                    {figurine(moveLabel(m.ply, m.san))}
                  </td>
                  <td className="py-2 pr-3 text-xs whitespace-nowrap text-muted">
                    {m.by === 'me' ? 'вы' : 'соперник'}, {percent(m.share)}
                  </td>
                  <td className="py-2 pr-3">
                    <ResultBar stats={m.me} />
                  </td>
                  <td className="py-2">
                    <ResultBar stats={m.opponent} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="text-sm leading-relaxed">
        {line.moves.length === 0 && 'Общих позиций с первого хода нет. '}
        {figurineText(lineEndText(line))}
      </p>
      <HowCounted>
        На каждом ходу — самый частый выбор того, кто ходит. Результаты — у каждого в своих партиях,
        дошедших до этого хода.
      </HowCounted>
      {drillHref && <DrillLink href={drillHref}>Отрепетировать дебют против него</DrillLink>}
    </Panel>
  );
}
