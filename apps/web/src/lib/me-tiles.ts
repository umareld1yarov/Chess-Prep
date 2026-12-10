import type { GamePhase, ProgressMetric } from '@chess-prep/engine';
import { percent, plural } from './format';
import type { LoadedReport } from './load-report';
import { openingNameRu } from './opening-names';
import { mergeOpenings } from './openings-merge';

/** Плитки «Ваша игра в цифрах» внизу «Моей игры»: каждая ведёт в подробный раздел. */
export type TileKey =
  | 'progress'
  | 'mistakes'
  | 'effect'
  | 'week'
  | 'time'
  | 'tilt'
  | 'openings'
  | 'wins'
  | 'brilliant'
  | 'scout';

export type TileTone = 'good' | 'bad' | 'neutral';

export interface Tile {
  key: TileKey;
  /** Одна цифра крупно; null — плитка без цифры (мало данных или раздел без числа). */
  value: string | null;
  /** Что значит цифра — простыми словами. */
  note: string;
  tone: TileTone;
}

const DAY_MS = 24 * 60 * 60 * 1000;
const PHASE_IN: Record<GamePhase, string> = {
  opening: 'в дебюте',
  middlegame: 'в середине партии',
  endgame: 'в эндшпиле',
};
const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0');
const trendTone = (m: ProgressMetric): TileTone =>
  m.trend === 'better' ? 'good' : m.trend === 'worse' ? 'bad' : 'neutral';

function progressTile(data: LoadedReport): Tile {
  const section = data.progress.sections.find((s) => s.timeClass === data.weekly.timeClass);
  const rating = section?.metrics.find((m) => m.key === 'rating');
  if (rating && rating.earlier !== null && rating.recent !== null) {
    const diff = Math.round(rating.recent - rating.earlier);
    const note = `рейтинг за неделю, сейчас ${Math.round(rating.recent)}`;
    return { key: 'progress', value: signed(diff), note, tone: trendTone(rating) };
  }
  const blunders = section?.metrics.find((m) => m.key === 'blunders');
  if (!blunders || blunders.earlier === null || blunders.recent === null || !blunders.earlier) {
    return {
      key: 'progress',
      value: null,
      note: 'Мало партий, чтобы сравнить недели',
      tone: 'neutral',
    };
  }
  const change = Math.round(
    (Math.abs(blunders.recent - blunders.earlier) / blunders.earlier) * 100,
  );
  const value =
    blunders.trend === 'same'
      ? '0%'
      : `${blunders.recent < blunders.earlier ? '↓' : '↑'} ${change}%`;
  return { key: 'progress', value, note: 'зевков за неделю', tone: trendTone(blunders) };
}

function mistakesTile(data: LoadedReport): Tile {
  const s = data.mistakes.sections.find((x) => !x.insufficientData);
  const total = s?.phases.reduce((n, p) => n + p.errors, 0) ?? 0;
  const worst = s?.phases.reduce((a, b) => (b.errors > a.errors ? b : a));
  if (!s || !worst || total === 0) {
    return { key: 'mistakes', value: null, note: 'Появятся после разбора партий', tone: 'neutral' };
  }
  const note = `ошибок и зевков ${PHASE_IN[worst.phase]}`;
  return { key: 'mistakes', value: percent(worst.errors / total), note, tone: 'bad' };
}

function timeTile(data: LoadedReport): Tile {
  const sections = data.time.sections;
  const s =
    sections.find((x) => x.timeClass === data.mainTimeClass && !x.insufficientData) ??
    sections.find((x) => !x.insufficientData);
  if (!s) return { key: 'time', value: null, note: 'Мало партий с часами', tone: 'neutral' };
  const share = s.troubleGames / s.games;
  const flagged = s.lostOnTime > 0 ? `, ${s.lostOnTime} проиграно по времени` : '';
  const tone = share >= 0.25 ? 'bad' : 'neutral';
  return { key: 'time', value: percent(share), note: `партий с цейтнотом${flagged}`, tone };
}

function tiltTile(data: LoadedReport): Tile {
  const t = data.tilt;
  if (t.insufficientData) {
    return { key: 'tilt', value: null, note: 'Мало партий сразу после поражения', tone: 'neutral' };
  }
  const note = t.tilts
    ? `очков сразу после поражения, обычно ${percent(t.baseline)}`
    : `очков после поражения, обычно ${percent(t.baseline)}: тильта нет`;
  return { key: 'tilt', value: percent(t.afterLoss.score), note, tone: t.tilts ? 'bad' : 'good' };
}

function openingsTile(data: LoadedReport): Tile {
  const { rows, baseline } = mergeOpenings(data.report);
  if (rows.length === 0 || baseline === null) {
    return { key: 'openings', value: null, note: 'Мало партий в одних дебютах', tone: 'neutral' };
  }
  const scored = rows.map((r) => ({ ...r, score: r.points / r.games }));
  const worst = scored.reduce((a, b) => (b.score < a.score ? b : a));
  if (worst.score - baseline <= -0.05) {
    const note = `очков в «${openingNameRu(worst.name)}», обычно ${percent(baseline)}`;
    return { key: 'openings', value: percent(worst.score), note, tone: 'bad' };
  }
  const best = scored.reduce((a, b) => (b.score > a.score ? b : a));
  const note = `очков в «${openingNameRu(best.name)}» — ваш лучший дебют`;
  return { key: 'openings', value: percent(best.score), note, tone: 'good' };
}

function winsTile(data: LoadedReport): Tile {
  const r = data.missedWins;
  if (r.insufficientData || r.winningGames === 0) {
    return { key: 'wins', value: null, note: 'Мало партий с выигрышной позицией', tone: 'neutral' };
  }
  const n = r.missed.length;
  const note = `из ${r.winningGames} выигрышных позиций не довели до победы`;
  const tone = n === 0 ? 'good' : n / r.winningGames >= 0.3 ? 'bad' : 'neutral';
  return { key: 'wins', value: String(n), note, tone };
}

function brilliantTile(data: LoadedReport): Tile {
  const { played, missed } = data.brilliant;
  const more = missed.length > 0 ? `, ещё ${missed.length} упущено` : '';
  const note = `${plural(played.length, ['жертва сыграна', 'жертвы сыграны', 'жертв сыграно'])}${more}`;
  return {
    key: 'brilliant',
    value: String(played.length),
    note,
    tone: played.length > 0 ? 'good' : 'neutral',
  };
}

function weekTile(data: LoadedReport, now: number): Tile {
  const n = data.games.filter((g) => g.playedAt >= now - 7 * DAY_MS && g.playedAt <= now).length;
  const note = `${plural(n, ['партия', 'партии', 'партий'])} за 7 дней: итоги и что дальше`;
  return { key: 'week', value: String(n), note, tone: 'neutral' };
}

/** Плитки по порядку важности: сначала «становлюсь ли лучше», потом причины, потом остальное. */
export function meTiles(data: LoadedReport, now: number): Tile[] {
  return [
    progressTile(data),
    mistakesTile(data),
    {
      key: 'effect',
      value: null,
      note: 'Реже ли вы ошибаетесь в темах, которые тренируете',
      tone: 'neutral',
    },
    weekTile(data, now),
    timeTile(data),
    tiltTile(data),
    openingsTile(data),
    winsTile(data),
    brilliantTile(data),
    { key: 'scout', value: null, note: 'Куда вас поведут и на чём будут ловить', tone: 'neutral' },
  ];
}
