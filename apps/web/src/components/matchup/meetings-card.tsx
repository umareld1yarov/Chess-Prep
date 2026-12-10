import type { Meeting, OutcomeStats } from '@chess-prep/engine';
import { HowCounted } from '@/components/me/how-counted';
import { NoData, Panel } from '@/components/me/panel';
import { cn } from '@/lib/utils';
import { gamesLabel } from '@/lib/format';
import { VERDICT_CLASS, VERDICT_LABEL } from '@/lib/matchup-text';
import { ResultBar } from '../report/result-bar';
import { openingNameRu } from '@/lib/opening-names';

const MAX_ROWS = 6;

function Side({ label, stats }: { label: string; stats: OutcomeStats }) {
  return (
    <div className="flex items-center gap-2 text-sm">
      <span className="w-20 shrink-0 text-muted">{label}</span>
      <ResultBar stats={stats} />
      <span className="text-xs whitespace-nowrap text-muted">{gamesLabel(stats.games)}</span>
    </div>
  );
}

/** Дебюты, которые есть в репертуаре обоих, и на чьей они стороне. */
export function MeetingsCard({ meetings }: { meetings: Meeting[] }) {
  return (
    <Panel icon="versus" title="Где вы встретитесь">
      {meetings.length === 0 ? (
        <NoData>Общих дебютов нет — ваши репертуары не пересекаются.</NoData>
      ) : (
        <ul className="divide-y divide-stone-200 border-t border-stone-200">
          {meetings.slice(0, MAX_ROWS).map((m) => (
            <li key={m.name} className="grid gap-2 py-3 last:pb-0">
              <div className="flex items-start justify-between gap-3">
                <h3 className="text-[15px] font-medium">{openingNameRu(m.name)}</h3>
                <span
                  className={cn(
                    'shrink-0 rounded-md border px-2 py-0.5 text-xs whitespace-nowrap',
                    VERDICT_CLASS[m.verdict],
                  )}
                >
                  {VERDICT_LABEL[m.verdict]}
                </span>
              </div>
              <div className="flex flex-wrap gap-x-8 gap-y-1.5">
                <Side label="Вы" stats={m.me} />
                <Side label="Соперник" stats={m.opponent} />
              </div>
            </li>
          ))}
        </ul>
      )}
      <HowCounted>
        Дебюты из репертуара обоих, от самых вероятных. Перевес — с поправкой на обычный уровень
        каждого: соперники у вас разные, сырые проценты сравнивать нельзя.
      </HowCounted>
    </Panel>
  );
}
