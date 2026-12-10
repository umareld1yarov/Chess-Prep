import {
  mainMotif,
  missesGifts,
  motifGroup,
  type Color,
  type Gifts,
  type MistakeReport,
  type RepertoireReport,
  type TiltReport,
  type TimeClass,
  type TimeReport,
} from '@chess-prep/engine';
import { troubleRatio } from '../components/report/time-text';
import { drillHref, type DrillQuery } from './drill';
import { formatLine, gamesLabel, percent, plural, TIME_CLASS_LABEL } from './format';
import type { ReportQuery } from './load-report';
import { MOTIF_HABIT } from './motif-text';
import { openingNameRu } from './opening-names';
import { spots } from './steer';

/** Что увидит соперник, готовясь по вашим партиям, и как закрыть эту дыру. */
export interface ScoutFact {
  kind: 'steer' | 'habit' | 'gift' | 'time' | 'tilt';
  title: string;
  text: string;
  fix: string;
  action?: { label: string; href: string };
}

/** Цейтнот в такой доле партий — уже повод затягивать игру по времени. */
const TROUBLE_SHARE = 0.3;
const WHO: Record<Color, string> = { white: 'вы белыми', black: 'вы чёрными' };
const OPPOSITE: Record<Color, Color> = { white: 'black', black: 'white' };

const trainHref = (query: ReportQuery, extra: Record<string, string>) =>
  `/train?${new URLSearchParams({ ...query, ...extra })}`;

function steerFact(report: RepertoireReport, query: ReportQuery): ScoutFact | null {
  const spot = spots(report)[0];
  if (!spot) return null;
  const { w, color, timeClass } = spot;
  const where =
    w.kind === 'opening'
      ? `В дебюте «${openingNameRu(w.name ?? '')}»`
      : `После ${formatLine(w.moves)}`;
  const family = w.name?.split(':')[0]?.trim();
  const self: DrillQuery = { ...query, self: '1' };
  return {
    kind: 'steer',
    title: 'Куда поведут',
    text:
      `${where}: ${WHO[color]}, ${TIME_CLASS_LABEL[timeClass].toLowerCase()} — набираете ` +
      `${percent(w.stats.score)} против обычных ${percent(w.baseline)} (${gamesLabel(w.stats.games)}).`,
    fix: 'Сыграйте эту линию против себя — увидите, чем вас там бьют, и подготовьте ответ.',
    action: {
      label: 'Прогнать против себя',
      href: drillHref(self, { timeClass, myColor: OPPOSITE[color] }),
    },
    ...(family &&
      w.kind === 'opening' && {
        action: {
          label: 'Ошибки в этом дебюте',
          href: trainHref(query, { opening: family, focus: 'opening' }),
        },
      }),
  };
}

/** Главная привычка: вид ошибки, тема и сколько раз за сколько разобранных партий. */
export function habitStats(mistakes: MistakeReport) {
  const section = mistakes.sections.find((s) => !s.insufficientData);
  const main = section && mainMotif(section.motifs);
  if (!section || !main || main.type === 'other') return null;
  const group = motifGroup(main.type);
  // Счёт по теме, как в «главной ошибке»: и своя фигура без защиты, и незабранная чужая.
  const count = group
    ? section.motifs.filter((m) => motifGroup(m.type) === group).reduce((n, m) => n + m.count, 0)
    : main.count;
  return { type: main.type, group, count, games: section.analyzedGames };
}

/** «7 раз за 40 партий». */
export const timesText = (count: number, games: number) =>
  `${count} ${plural(count, ['раз', 'раза', 'раз'])} за ${games} ${plural(games, ['партию', 'партии', 'партий'])}`;

function habitFact(mistakes: MistakeReport, query: ReportQuery): ScoutFact | null {
  const stats = habitStats(mistakes);
  if (!stats) return null;
  const { type, group, count, games } = stats;
  return {
    kind: 'habit',
    title: 'На чём будут ловить',
    text: `Вы ${MOTIF_HABIT.self[type]}: ${timesText(count, games)}.`,
    fix: 'Готовый соперник будет создавать именно такие моменты. Перед каждым ходом — «шах, взятие, угроза».',
    action: {
      label: 'Тренировать эту привычку',
      href: trainHref(query, { focus: group ?? 'blunders' }),
    },
  };
}

function timeFact(time: TimeReport, mainTimeClass: TimeClass | null, query: ReportQuery) {
  const s =
    time.sections.find((x) => x.timeClass === mainTimeClass && !x.insufficientData) ??
    time.sections.find((x) => !x.insufficientData);
  if (!s || s.games === 0) return null;
  const share = s.troubleGames / s.games;
  const e = s.errors;
  const worse =
    e &&
    e.troubleErrors / Math.max(1, e.troubleMoves) > (1.3 * e.calmErrors) / Math.max(1, e.calmMoves);
  if (share < TROUBLE_SHARE && !worse) return null;
  const parts = [
    `в цейтнот вы попадаете в ${percent(share)} партий (${TIME_CLASS_LABEL[s.timeClass].toLowerCase()})`,
    s.lostOnTime > 0 && `${s.lostOnTime} проиграно по времени`,
    worse && e && `в цейтноте ошибок ${troubleRatio(e)} больше`,
  ].filter((p): p is string => Boolean(p));
  return {
    kind: 'time',
    title: 'Затянут по времени',
    text: `${parts.join(', ')}.`.replace(/^в/, 'В'),
    fix: 'Соперник будет играть быстро и усложнять. Меньше думайте в дебюте, оставляйте запас на конец.',
    action: { label: 'Ошибки в цейтноте', href: trainHref(query, { focus: 'time' }) },
  } satisfies ScoutFact;
}

/** Ошибки соперника часто остаются без наказания — против вас можно рисковать. */
function giftFact(gifts: Gifts | undefined, query: ReportQuery): ScoutFact | null {
  if (!gifts || !missesGifts(gifts)) return null;
  const missed = gifts.total - gifts.punished;
  return {
    kind: 'gift',
    title: 'Будут рисковать',
    text:
      `Ошибки соперников вы наказываете в ${percent(gifts.punished / gifts.total)} случаев: ` +
      `упущено ${missed} из ${gifts.total}.`,
    fix: 'Против вас выгодно обострять: даже если соперник ошибётся, вы можете не заметить. После каждого его хода спрашивайте: что он оставил без защиты?',
    action: { label: 'Подарки соперника', href: trainHref(query, { focus: 'gift' }) },
  };
}

function tiltFact(tilt: TiltReport): ScoutFact | null {
  if (tilt.insufficientData || !tilt.tilts) return null;
  return {
    kind: 'tilt',
    title: 'Предложат реванш',
    text:
      `Сразу после поражения вы набираете ${percent(tilt.afterLoss.score)} вместо обычных ` +
      `${percent(tilt.baseline)}.`,
    fix: 'Проиграли — перерыв 10–15 минут. Реванш сразу играет на руку сопернику.',
  };
}

/** Главное, что соперник найдёт в ваших партиях: до пяти фактов, каждый — с действием. */
export function scoutFacts(
  data: {
    report: RepertoireReport;
    mistakes: MistakeReport;
    time: TimeReport;
    tilt: TiltReport;
    mainTimeClass: TimeClass | null;
    /** Подарки соперников за все разобранные партии (giftStats). */
    gifts?: Gifts;
  },
  query: ReportQuery,
): ScoutFact[] {
  return [
    steerFact(data.report, query),
    habitFact(data.mistakes, query),
    giftFact(data.gifts, query),
    timeFact(data.time, data.mainTimeClass, query),
    tiltFact(data.tilt),
  ].filter((f): f is ScoutFact => f !== null);
}
