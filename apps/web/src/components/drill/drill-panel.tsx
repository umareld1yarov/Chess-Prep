'use client';

import type { BookMove, PickMode } from '@chess-prep/engine';
import { Button } from '@/components/ui/button';
import type { DrillEnd, DrillPly } from '@/lib/drill-line';
import { lineRecord } from '@/lib/drill-line';
import { figurine } from '@/lib/figurine';
import { inGamesLabel, ofGamesLabel, percent } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { DrillVoice } from '@/lib/drill-voice';
import { DrillOptions } from './drill-options';

function Status({
  history,
  end,
  myTurn,
  voice,
}: {
  history: DrillPly[];
  end: DrillEnd | null;
  myTurn: boolean;
  voice: DrillVoice;
}) {
  if (end) {
    const record = lineRecord(history);
    return (
      <div className="grid gap-1">
        <p className="font-semibold">{voice.endTitle[end.kind]}</p>
        <p className="text-sm text-muted">{voice.endText[end.kind]}</p>
        {record && (
          <p className="text-sm">
            До этого места линия доходила в {inGamesLabel(record.games)}, {voice.scored}{' '}
            {percent(record.score)}.
          </p>
        )}
      </div>
    );
  }
  const last = history.at(-1);
  if (!myTurn) return <p className="text-muted">Соперник выбирает ход…</p>;
  return (
    <div className="grid gap-1">
      <p className="font-semibold">Ваш ход</p>
      {last?.by === 'opponent' && last.book && (
        <p className="text-sm text-muted">
          {voice.played} {figurine(last.san)} — так в {last.book.games} из{' '}
          {ofGamesLabel(Math.round(last.book.games / last.share))} в этой позиции
          {last.share < 0.25 && `: ${voice.rare}`}.
        </p>
      )}
    </div>
  );
}

function Moves({ history }: { history: DrillPly[] }) {
  if (history.length === 0) return null;
  return (
    <p className="flex flex-wrap gap-x-1.5 gap-y-1 text-sm">
      {history.map((ply, i) => (
        <span
          key={i}
          className={cn(ply.by === 'me' && 'font-semibold', !ply.book && 'text-muted italic')}
        >
          {i % 2 === 0 && <span className="text-muted">{i / 2 + 1}. </span>}
          {figurine(ply.san)}
        </span>
      ))}
    </p>
  );
}

/** Справа от доски: режим, что происходит, ходы линии и как против него играли здесь. */
export function DrillPanel(props: {
  history: DrillPly[];
  end: DrillEnd | null;
  myTurn: boolean;
  options: BookMove[];
  opponentName: string;
  voice: DrillVoice;
  mode: PickMode;
  onMode: (mode: PickMode) => void;
  onPlay: (san: string) => void;
  onRestart: () => void;
  onUndo: () => void;
  finished: number;
}) {
  const { history, end, myTurn, mode } = props;
  const myMoves = history.some((p) => p.by === 'me');
  return (
    <div className="grid gap-4 rounded-xl border border-stone-200 bg-sheet p-5">
      <div className="grid gap-2">
        <div
          className="inline-flex w-fit gap-1 rounded-lg border border-stone-200 p-1"
          role="radiogroup"
          aria-label="Какие ходы делает соперник"
        >
          {props.voice.modes.map((m) => (
            <button
              key={m.value}
              role="radio"
              aria-checked={mode === m.value}
              onClick={() => props.onMode(m.value)}
              className={cn(
                'rounded-md px-3 py-1.5 text-sm transition-colors',
                mode === m.value
                  ? 'bg-felt-soft font-medium text-felt'
                  : 'text-muted hover:bg-stone-100 hover:text-ink',
              )}
            >
              {m.label}
            </button>
          ))}
        </div>
        <p className="text-xs text-muted">
          {props.voice.modes.find((m) => m.value === mode)?.hint}
        </p>
      </div>
      <Status history={history} end={end} myTurn={myTurn} voice={props.voice} />
      <Moves history={history} />
      {myTurn && !end && (
        <DrillOptions
          options={props.options}
          opponentName={props.opponentName}
          voice={props.voice}
          onPlay={props.onPlay}
        />
      )}
      <div className="flex flex-wrap items-center gap-2 border-t border-stone-200 pt-4">
        <Button onClick={props.onRestart}>{end ? 'Ещё линия' : 'Заново'}</Button>
        {myMoves && (
          <Button
            className="border border-stone-200 bg-sheet text-ink hover:bg-stone-50"
            onClick={props.onUndo}
          >
            Вернуть ход
          </Button>
        )}
        {props.finished > 0 && (
          <span className="ml-auto text-sm text-muted">Пройдено линий: {props.finished}</span>
        )}
      </div>
    </div>
  );
}
