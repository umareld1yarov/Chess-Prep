'use client';

import { useEffect, useRef, useState } from 'react';
import { Chessboard } from 'react-chessboard';
import type { Color, OpponentIdea, Threat, TrainingPosition } from '@chess-prep/engine';
import { PromotionPicker } from '@/components/analysis/promotion-picker';
import { useBoardInput } from '@/components/analysis/use-board-input';
import { Button } from '@/components/ui/button';
import { applyMove, type BoardMove } from '@/lib/analysis/board-input';
import { checkAlternative } from '@/lib/analysis/check-answer';
import { ARROW_PLAYED, BOARD_STYLE } from '@/lib/board-style';
import { figurine, figurineText } from '@/lib/figurine';
import { motifSentence } from '@/lib/motif-text';
import { Checklist } from './checklist';

type Status = 'asking' | 'checking' | 'seen' | 'missed';

/** Свой ход из партии — спокойная латунь, угроза соперника — красная. */
const ARROW_OWN = 'rgba(176, 138, 62, 0.8)';
const arrow = (uci: string, color: string) => ({
  startSquare: uci.slice(0, 2),
  endSquare: uci.slice(2, 4),
  color,
});

const other = (c: Color): Color => (c === 'white' ? 'black' : 'white');

/** Взял ту же фигуру, что и движок (другой фигурой) — угрозу тоже увидел. */
const sameCapture = (threat: Threat, uci: string) =>
  uci.slice(2, 4) === threat.uci.slice(2, 4) && threat.san.includes('x');

/** «Проверка перед ходом» — ответ на свой ход; «Что хочет соперник?» — угроза до своего хода. */
export type StepMode = 'check' | 'idea';

const TEXT: Record<
  StepMode,
  { question: string; hint: string; seen: string; missed: string; next: string; checklist: string }
> = {
  check: {
    question: 'Чем ответит соперник?',
    hint: 'Сделайте на доске ход за соперника — самый опасный.',
    seen: 'Верно, угрозу видно: ',
    missed: 'Соперник отвечает ',
    next: 'Найти ход лучше',
    checklist: 'Перед каждым ходом спросите себя:',
  },
  idea: {
    question: 'Что он угрожает?',
    hint: 'Сделайте на доске ход за соперника — как будто он ходит ещё раз.',
    seen: 'Верно, соперник угрожает ',
    missed: 'Соперник угрожает ',
    next: 'Найти защиту',
    checklist: 'После каждого хода соперника спросите: зачем он так сыграл?',
  },
};

/** Какой ход показан стрелкой: свой из партии или последний ход соперника. */
function Intro({ p, threat }: { p: TrainingPosition; threat: Threat | OpponentIdea }) {
  if ('lastSan' in threat) {
    const last =
      p.color === 'white'
        ? `${p.moveNumber - 1}… ${threat.lastSan}`
        : `${p.moveNumber}. ${threat.lastSan}`;
    return <p className="text-muted">Соперник сыграл {figurine(last)} (стрелка на доске).</p>;
  }
  const dots = p.color === 'white' ? '.' : '…';
  return (
    <p className="text-muted">
      Вы сыграли {figurine(`${p.moveNumber}${dots} ${p.playedSan}`)} (стрелка на доске).
    </p>
  );
}

/**
 * Первый шаг «Проверки перед ходом» (позиция после хода из партии) или «Что хочет соперник?»
 * (позиция перед ним, ход передан сопернику): игрок делает ход за соперника — его угрозу.
 * Засчитывается и любой почти такой же сильный.
 */
export function ThreatStep({
  position,
  threat,
  mode,
  onDone,
}: {
  position: TrainingPosition;
  threat: Threat | OpponentIdea;
  mode: StepMode;
  /** Увидел ли угрозу; вызывается по кнопке перехода к задаче. */
  onDone: (seen: boolean) => void;
}) {
  const [status, setStatus] = useState<Status>('asking');
  const [tried, setTried] = useState<{ san: string; fen: string } | null>(null);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const onMove = (boardMove: BoardMove) => {
    const move = applyMove(threat.fen, boardMove);
    if (status !== 'asking' || !move) return;
    setTried({ san: move.san, fen: move.fen });
    if (move.lan === threat.uci || sameCapture(threat, move.lan)) return setStatus('seen');
    setStatus('checking');
    void checkAlternative(threat.fen, threat.uci, move.lan, other(position.color)).then((r) => {
      if (mounted.current) setStatus(r?.verdict.kind === 'good' ? 'seen' : 'missed');
    });
  };
  const input = useBoardInput(threat.fen, onMove, status === 'asking');

  const answered = status === 'seen' || status === 'missed';
  const arrows = [
    arrow(threat.playedUci, ARROW_OWN),
    ...(answered ? [arrow(threat.uci, ARROW_PLAYED)] : []),
  ];
  const text = TEXT[mode];
  const why = motifSentence(position.motif, position.playedSan);
  const boardId = `threat-${position.id.replace(/[^A-Za-z0-9-]/g, '-')}`;

  return (
    <div className="@container">
      <div className="grid gap-4 @3xl:grid-cols-[minmax(0,520px)_1fr] @3xl:items-start">
        <div className="flex w-full max-w-[520px] gap-1.5">
          <div className="w-5 shrink-0 rounded-sm bg-stone-100" />
          <div className="relative aspect-square min-w-0 flex-1">
            <Chessboard
              options={{
                ...BOARD_STYLE,
                id: boardId,
                position: status === 'checking' && tried ? tried.fen : threat.fen,
                boardOrientation: position.color,
                arrows,
                onPieceDrop: input.onPieceDrop,
                onSquareClick: input.onSquareClick,
                squareStyles: input.squareStyles,
                allowDrawingArrows: false,
                allowDragging: status === 'asking',
              }}
            />
            {input.promotion && (
              <PromotionPicker
                color={input.promotion.color}
                onChoose={input.choosePromotion}
                onCancel={input.cancelPromotion}
              />
            )}
          </div>
        </div>
        <div className="grid gap-3 text-sm">
          <Intro p={position} threat={threat} />
          {status === 'asking' && (
            <>
              <p className="text-lg leading-snug font-semibold">{text.question}</p>
              <p className="text-stone-700">{text.hint}</p>
            </>
          )}
          {status === 'checking' && (
            <p className="text-base font-medium">Проверяю ход {figurine(tried?.san ?? '')}…</p>
          )}
          {answered && (
            <div
              className={
                status === 'seen'
                  ? 'grid gap-1 rounded-lg border border-green-200 bg-green-50 p-4 text-green-800'
                  : 'grid gap-1 rounded-lg border border-stone-200 bg-stone-50 p-4'
              }
            >
              <p className="font-semibold">
                {status === 'seen' ? text.seen : text.missed}
                {figurine(threat.san)}
              </p>
              {why && <p>{figurineText(why)}</p>}
              {mode === 'idea' && (
                <p>В партии вы сыграли {figurine(position.playedSan)} и угрозу не остановили.</p>
              )}
              {status === 'missed' && tried && (
                <p className="text-muted">Ваш вариант {figurine(tried.san)} не так опасен.</p>
              )}
            </div>
          )}
          {status === 'asking' && (
            <Button
              className="w-fit border border-stone-200 bg-sheet text-ink hover:bg-stone-50"
              onClick={() => setStatus('missed')}
            >
              Не вижу — показать
            </Button>
          )}
          {answered && (
            <Button className="w-fit" onClick={() => onDone(status === 'seen')}>
              {text.next}
            </Button>
          )}
          <Checklist title={text.checklist} />
        </div>
      </div>
    </div>
  );
}
