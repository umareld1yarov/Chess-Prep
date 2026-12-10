'use client';

import { useEffect, useRef, useState } from 'react';
import type { GameResult } from '@/lib/bot/game';
import {
  EMPTY_HISTORY,
  loadHistory,
  saveHistory,
  withPosition,
  withRun,
  type ConvertHistory,
  type ConvertRun,
} from '@/lib/convert-history';

/**
 * Итоги «Доведи до победы» в браузере: каждую позицию сохраняем сразу после результата,
 * сессию — когда сыграны все. `prevRun` — сессия до этой (для «в прошлый раз 1 из 5»),
 * `restart` — новая сессия на той же странице: прошлой становится только что сыгранная.
 */
export function useConvertHistory(ids: string[], results: GameResult['winner'][]) {
  const [history, setHistory] = useState<ConvertHistory>(EMPTY_HISTORY);
  const [prevRun, setPrevRun] = useState<ConvertRun>();
  const [thisRun, setThisRun] = useState<ConvertRun>();
  useEffect(() => {
    const h = loadHistory();
    setHistory(h);
    setPrevRun(h.runs.at(-1));
  }, []);
  const saved = useRef(0);
  useEffect(() => {
    if (results.length <= saved.current) {
      saved.current = results.length;
      return;
    }
    let h = loadHistory();
    for (let i = saved.current; i < results.length; i++) {
      const id = ids[i];
      if (id) h = withPosition(h, id, results[i] === 'me');
    }
    if (results.length === ids.length) {
      const won = results.filter((r) => r === 'me').length;
      const run = { at: Date.now(), won, total: ids.length };
      h = withRun(h, run);
      setThisRun(run);
    }
    saveHistory(h);
    saved.current = results.length;
  }, [results, ids]);
  const restart = () => {
    setPrevRun(thisRun ?? prevRun);
    setHistory(loadHistory());
  };
  return { positions: history.positions, prevRun, restart };
}
