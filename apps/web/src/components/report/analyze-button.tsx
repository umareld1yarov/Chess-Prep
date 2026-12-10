'use client';

import { useCallback, useEffect, useRef, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { analysisQueue, saveAnalysis } from '@/app/me/actions';
import { analysisThreads, analyzeInBrowser } from '@/lib/analysis/game-analysis';
import { ofGamesLabel } from '@/lib/format';
import type { ReportQuery } from '@/lib/load-report';
import type { Perspective } from '@/lib/perspective';

/** Отчёт перестраивается после каждых стольких разобранных партий — видно, что дело идёт. */
const REFRESH_EVERY = 10;

const TEXT: Record<Perspective, { button: string; why: string }> = {
  self: { button: 'Разобрать партии', why: 'Ошибки, план и прогресс точнее, когда разобраны все.' },
  opponent: {
    button: 'Разобрать его партии',
    why: 'Без разбора не видно, где соперник ошибается и как он играет в цейтноте.',
  },
};

type State =
  | { kind: 'idle' }
  | { kind: 'running'; done: number; total: number; startedAt: number }
  | { kind: 'failed' };

function minutesLeft(s: Extract<State, { kind: 'running' }>): string | null {
  if (s.done === 0) return null;
  const ms = ((Date.now() - s.startedAt) / s.done) * (s.total - s.done);
  const min = Math.ceil(ms / 60_000);
  return min <= 1 ? 'меньше минуты' : `≈ ${min} мин`;
}

/**
 * Разбор Stockfish'ем прямо в браузере: партии без оценок берутся из кеша, движок считает их
 * на устройстве пользователя, оценки проверяет и сохраняет сервер. Отчёт обновляется по ходу.
 */
export function AnalyzeButton({
  query,
  analyzed,
  total,
  perspective,
  autoStart = false,
}: {
  query: ReportQuery;
  analyzed: number;
  total: number;
  perspective: Perspective;
  /** Начать сразу при открытии (своя игра); соперника — по кнопке. */
  autoStart?: boolean;
}) {
  const router = useRouter();
  const [state, setState] = useState<State>({ kind: 'idle' });
  const [refreshing, startRefresh] = useTransition();
  const abort = useRef<AbortController | null>(null);

  const start = useCallback(async () => {
    abort.current?.abort();
    const controller = new AbortController();
    abort.current = controller;
    try {
      const games = await analysisQueue(query);
      if (controller.signal.aborted) return;
      if (games.length === 0) return setState({ kind: 'idle' });
      setState({ kind: 'running', done: 0, total: games.length, startedAt: Date.now() });
      await analyzeInBrowser(games, {
        threads: analysisThreads(),
        signal: controller.signal,
        save: async (game, evals) => {
          await saveAnalysis({ platform: game.platform, id: game.id, evals });
        },
        onGame: (done) => {
          setState((s) => (s.kind === 'running' ? { ...s, done } : s));
          // Первая партия в очереди — самая свежая: сразу показываем её разбор.
          if (done === 1 || done % REFRESH_EVERY === 0) startRefresh(() => router.refresh());
        },
      });
      if (controller.signal.aborted) return;
      setState({ kind: 'idle' });
      startRefresh(() => router.refresh());
    } catch (err) {
      console.error('Разбор в браузере:', err);
      if (!controller.signal.aborted) setState({ kind: 'failed' });
    }
  }, [query, router]);

  const stop = () => {
    abort.current?.abort();
    setState({ kind: 'idle' });
    startRefresh(() => router.refresh());
  };

  useEffect(() => {
    if (autoStart && analyzed < total) void start();
    return () => abort.current?.abort();
    // Автозапуск один раз при открытии отчёта.
  }, []);

  // Полоса остаётся смонтированной во время разбора: иначе обновление отчёта, где всё уже
  // разобрано, убрало бы её и оборвало разбор оставшихся партий.
  if (state.kind !== 'running' && !refreshing && analyzed >= total) return null;

  if (state.kind === 'running') {
    const left = minutesLeft(state);
    return (
      <div className="grid gap-2 rounded-xl border border-stone-200 bg-sheet px-4 py-3 text-sm">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
          <span>
            Разбираю партии: <b>{state.done}</b> из {state.total}
            {left && <span className="text-muted">, осталось {left}</span>}
          </span>
          <button type="button" onClick={stop} className="text-muted hover:text-ink">
            Остановить
          </button>
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-stone-200">
          <div
            className="h-full bg-felt transition-[width] duration-500"
            style={{ width: `${(state.done / state.total) * 100}%` }}
          />
        </div>
        <span className="text-xs text-muted">
          Отчёт обновляется по ходу разбора. Не закрывайте страницу — иначе разбор остановится.
        </span>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-3 rounded-xl border border-stone-200 bg-sheet px-4 py-3 text-sm">
      <span>
        Разобрано: <b>{analyzed}</b> из {ofGamesLabel(total)}. {TEXT[perspective].why}
      </span>
      {refreshing ? (
        <span className="text-muted">Обновляю отчёт…</span>
      ) : (
        <button
          type="button"
          onClick={() => void start()}
          className="rounded-lg bg-felt px-3 py-1.5 text-white hover:bg-felt-dark"
        >
          {TEXT[perspective].button}
        </button>
      )}
      {state.kind === 'failed' && (
        <span className="text-loss">Разбор прервался. Попробуйте ещё раз.</span>
      )}
    </div>
  );
}
