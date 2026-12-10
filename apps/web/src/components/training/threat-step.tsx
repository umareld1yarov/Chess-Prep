'use client';

import { useEffect, useRef, useState } from 'react';
import { Chessboard } from 'react-chessboard';
import type { Color, OpponentIdea, Threat, TrainingPosition } from '@chess-prep/engine';
import { PromotionPicker } from '@/components/analysis/promotion-picker';
import { useBoardInput } from '@/components/analysis/use-board-input';
import { Button } from '@/components/ui/button';
import { applyMove, type BoardMove } from '@/lib/analysis/board-input';
import { checkAlternative } from '@/lib/analysis/check-answer';
import { ARROW_PLAYED, BOARD_STYLE, HINT_SQUARE } from '@/lib/board-style';
import { figurine, figurineText } from '@/lib/figurine';
import { motifSentence } from '@/lib/motif-text';
import { Checklist } from './checklist';
import { Intro, TEXT, type StepMode } from './threat-text';

export type { StepMode } from './threat-text';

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
  const [hinted, setHinted] = useState(false);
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
                squareStyles: {
                  ...(hinted && status === 'asking' && { [threat.uci.slice(0, 2)]: HINT_SQUARE }),
                  ...input.squareStyles,
                },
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
              {status === 'seen' && hinted && (
                <p className="text-muted">С подсказкой — в счёт «угрозу увидели» не идёт.</p>
              )}
            </div>
          )}
          {status === 'asking' && (
            <div className="flex flex-wrap gap-2">
              {!hinted && (
                <Button
                  className="w-fit border border-stone-200 bg-sheet text-ink hover:bg-stone-50"
                  onClick={() => setHinted(true)}
                >
                  Какой фигурой?
                </Button>
              )}
              <Button
                className="w-fit border border-stone-200 bg-sheet text-ink hover:bg-stone-50"
                onClick={() => setStatus('missed')}
              >
                Не вижу — показать
              </Button>
            </div>
          )}
          {status === 'asking' && hinted && (
            <p className="text-muted">Этой фигурой соперник и сходит — её поле обведено.</p>
          )}
          {answered && (
            <Button className="w-fit" onClick={() => onDone(status === 'seen' && !hinted)}>
              {text.next}
            </Button>
          )}
          <Checklist title={text.checklist} />
        </div>
      </div>
    </div>
  );
}
