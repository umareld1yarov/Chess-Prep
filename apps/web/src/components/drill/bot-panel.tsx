'use client';

import type { ReactNode } from 'react';
import { HARDER_BY, type BotStyle } from '@chess-prep/engine';
import { Button } from '@/components/ui/button';
import { bookPlies, type GamePly, type GameResult } from '@/lib/bot/game';
import { figurine } from '@/lib/figurine';
import { MOTIF_LABEL } from '@/lib/motif-text';
import { cn } from '@/lib/utils';

export type BotLevel = 'like' | 'harder';

const WINNER: Record<GameResult['winner'], string> = {
  me: 'Вы победили',
  opponent: 'Победил соперник',
  draw: 'Ничья',
};
const REASON: Record<Exclude<GameResult['reason'], 'time'>, string> = {
  mate: 'мат',
  stalemate: 'пат',
  repetition: 'троекратное повторение',
  material: 'не хватает материала для мата',
  fifty: 'правило 50 ходов',
  resign: 'вы сдались',
};
const FLAG: Record<GameResult['winner'], string> = {
  me: 'у соперника кончилось время',
  opponent: 'у вас кончилось время',
  draw: 'время кончилось, но у соперника нечем ставить мат',
};
const reasonText = (r: GameResult) => (r.reason === 'time' ? FLAG[r.winner] : REASON[r.reason]);
const SECONDARY = 'border border-stone-200 bg-sheet text-ink hover:bg-stone-50';

/** «Чаще всего: фигуры без защиты, вилки» — два главных вида его ошибок. */
function habitsText(like: BotStyle, self: boolean): string {
  const top = Object.entries(like.motifs ?? {})
    .filter(([type]) => type !== 'other')
    .sort((a, b) => (b[1] ?? 0) - (a[1] ?? 0))
    .slice(0, 2)
    .map(([type]) => MOTIF_LABEL[type as keyof typeof MOTIF_LABEL]);
  const whose = self ? 'ваши' : 'его';
  return top.length > 0 ? ` Ошибки — ${whose} виды, чаще всего: ${top.join(', ')}.` : '';
}

/** «Против себя» (`self`): бот играет вами — «как вы», «ваши ошибки». */
function levelHint(level: BotLevel, like: BotStyle, self: boolean, generic: boolean): string {
  if (level === 'harder') {
    return `Сила около ${like.rating + HARDER_BY} и без ${self ? 'ваших' : 'его'} привычных ошибок: проверка на прочность.`;
  }
  return like.fromGames
    ? `Сила около ${like.rating}, ошибается так же часто, как ${self ? 'вы в своих' : 'в своих'} разобранных партиях — по фазам.${habitsText(like, self)}`
    : generic
      ? `Сила около ${like.rating} — примерно ваша, ошибки — как обычно на этом рейтинге.`
      : `Сила около ${like.rating}, ошибки — как обычно на этом рейтинге: ${self ? 'ваши' : 'его'} партии ещё не разобраны.`;
}

/** Откуда ходы соперника: сколько он играл по своим партиям и с какого хода думает сам. */
function bookNote(history: GamePly[], over: boolean, self: boolean): string | null {
  const fromBook = bookPlies(history);
  const firstEngine = history.findIndex((p) => p.source === 'engine');
  if (firstEngine >= 0 && fromBook === 0) {
    return self
      ? 'Такого начала в ваших партиях не было: сразу играет бот вашей силы.'
      : 'Такого начала в его партиях не было: за него сразу играет бот его силы.';
  }
  if (firstEngine >= 0) {
    const move = Math.ceil((firstEngine + 1) / 2);
    return self
      ? `С ${move}-го хода играет бот вашей силы, до этого — ваши ходы из партий.`
      : `С ${move}-го хода за него играет бот его силы, до этого — его ходы из партий.`;
  }
  // После партии об этом говорит разбор дебюта ниже.
  if (fromBook === 0 || over) return null;
  return self ? 'Пока бот играет ваши ходы из партий.' : 'Пока он играет ходы из своих партий.';
}

/** Справа от доски: сила соперника, что происходит, ходы и кнопки. */
export function BotPanel(props: {
  history: GamePly[];
  result: GameResult | null;
  myTurn: boolean;
  level: BotLevel;
  onLevel: (level: BotLevel) => void;
  like: BotStyle;
  opponentName: string;
  /** «Сыграть против себя»: бот — это вы. */
  self?: boolean;
  /** Бот просто вашей силы, не чей-то двойник (дебюты). */
  generic?: boolean;
  onResign: () => void;
  onRestart: () => void;
  review: boolean;
  onReview: () => void;
  /** Разбор после партии — под кнопками. */
  after?: ReactNode;
  /** С какого полухода партии начал бот: переигрываем с момента партии, книги нет. */
  firstPly?: number;
}) {
  const { history, result, level } = props;
  const first = props.firstPly ?? 0;
  const self = props.self ?? false;
  const note = props.firstPly === undefined ? bookNote(history, props.result !== null, self) : null;
  return (
    <div className="grid gap-4 rounded-xl border border-stone-200 bg-sheet p-5">
      <div className="grid gap-2">
        <div
          className="inline-flex w-fit gap-1 rounded-lg border border-stone-200 p-1"
          role="radiogroup"
          aria-label="Сила соперника"
        >
          {(['like', 'harder'] as const).map((value) => (
            <button
              key={value}
              role="radio"
              aria-checked={level === value}
              onClick={() => props.onLevel(value)}
              className={cn(
                'rounded-md px-3 py-1.5 text-sm transition-colors',
                level === value
                  ? 'bg-felt-soft font-medium text-felt'
                  : 'text-muted hover:bg-stone-100 hover:text-ink',
              )}
            >
              {value === 'like' ? `Как ${self ? 'вы' : props.opponentName}` : 'Сложнее'}
            </button>
          ))}
        </div>
        <p className="text-xs text-muted">
          {levelHint(level, props.like, self, props.generic ?? false)}
        </p>
      </div>

      {result ? (
        <div className="grid gap-1">
          <p className="text-lg font-semibold">{WINNER[result.winner]}</p>
          <p className="text-sm text-muted">{reasonText(result)}</p>
        </div>
      ) : (
        <p className="font-semibold">{props.myTurn ? 'Ваш ход' : 'Соперник думает…'}</p>
      )}
      {note && <p className="text-sm text-muted">{note}</p>}

      {history.length > 0 && !props.review && (
        <p className="flex max-h-40 flex-wrap gap-x-1.5 gap-y-1 overflow-y-auto text-sm">
          {history.map((ply, i) => (
            <span key={i} className={cn(ply.by === 'me' && 'font-semibold')}>
              {(first + i) % 2 === 0 && <span className="text-muted">{(first + i) / 2 + 1}. </span>}
              {i === 0 && first % 2 === 1 && (
                <span className="text-muted">{(first + 1) / 2}… </span>
              )}
              {figurine(ply.san)}
            </span>
          ))}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-2 border-t border-stone-200 pt-4">
        {result ? (
          <>
            <Button onClick={props.onRestart}>
              {props.firstPly === undefined ? 'Новая партия' : 'Ещё раз с этого момента'}
            </Button>
            <Button className={SECONDARY} onClick={props.onReview}>
              {props.review ? 'К доске партии' : 'Разобрать партию'}
            </Button>
          </>
        ) : (
          <Button className={SECONDARY} onClick={props.onResign} disabled={history.length === 0}>
            Сдаться
          </Button>
        )}
      </div>
      {props.after}
    </div>
  );
}
