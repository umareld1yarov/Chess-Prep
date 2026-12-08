'use client';

import { useEffect, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { analysisStatus, startAnalysis } from '@/app/me/actions';
import type { ReportQuery } from '@/lib/load-report';
import type { Perspective } from '@/lib/perspective';

const POLL_MS = 10_000;

const TEXT: Record<Perspective, { button: string; why: string }> = {
  self: { button: 'Обновить разбор', why: ' Ошибки, план и прогресс точнее, когда разобраны все.' },
  opponent: {
    button: 'Разобрать его партии',
    why: ' Без разбора не видно, где соперник ошибается и как он играет в цейтноте.',
  },
};

/**
 * «Обновить разбор» / «Разобрать его партии»: Stockfish разбирает ещё не разобранные партии
 * (локально, в фоне), по окончании отчёт перестраивается сам.
 */
export function AnalyzeButton({
  query,
  analyzed,
  total,
  initiallyRunning,
  perspective,
}: {
  query: ReportQuery;
  analyzed: number;
  total: number;
  initiallyRunning: boolean;
  perspective: Perspective;
}) {
  const router = useRouter();
  const [running, setRunning] = useState(initiallyRunning);
  const [failed, setFailed] = useState(false);
  const [refreshing, startRefresh] = useTransition();

  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => {
      void analysisStatus(query).then(({ running: still }) => {
        if (still) return;
        setRunning(false);
        startRefresh(() => router.refresh());
      });
    }, POLL_MS);
    return () => clearInterval(timer);
  }, [running, query, router]);

  const start = async () => {
    setFailed(false);
    const { started } = await startAnalysis(query);
    if (started) setRunning(true);
    else setFailed(true);
  };

  const pending = total - analyzed;
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-xl border border-stone-200 bg-sheet px-4 py-3 text-sm">
      <span>
        Разобрано движком: <b>{analyzed}</b> из {total} партий.
        {pending > 0 && !running && TEXT[perspective].why}
      </span>
      {running || refreshing ? (
        <span className="text-muted">
          {running
            ? 'Идёт разбор Stockfish… Отчёт обновится сам (≈2–3 с на партию).'
            : 'Обновляю отчёт…'}
        </span>
      ) : (
        pending > 0 && (
          <button
            type="button"
            onClick={() => void start()}
            className="rounded-lg bg-felt px-3 py-1.5 text-white hover:bg-felt-dark"
          >
            {TEXT[perspective].button}
          </button>
        )
      )}
      {failed && <span className="text-loss">Не удалось запустить разбор.</span>}
    </div>
  );
}
