import { describe, expect, it } from 'vitest';
import type { Mistake } from '../mistakes/find-mistakes';
import type { MotifStat } from '../mistakes/motif-stats';
import type { MistakeReport, MistakeSection } from '../mistakes/report';
import type { RepertoireReport, RepertoireSection } from '../repertoire';
import { emptyStats, type OutcomeStats } from '../stats';
import type { TiltReport } from '../tilt';
import type { TimeReport, TimeSection } from '../time/time-trouble';
import type { OpeningWeakness } from '../weaknesses';
import { buildWeeklyPlan, MAX_PLAN_TASKS } from './plan';

const mistake = (gameId: string, phase: Mistake['phase']): Mistake => ({
  gameId,
  url: `https://lichess.org/${gameId}`,
  playedAt: 1,
  timeClass: 'blitz',
  ply: 40,
  moveNumber: 20,
  color: 'white',
  san: 'Kg2',
  kind: 'blunder',
  loss: 0.5,
  phase,
  fenBefore: '8/8/8/8/8/8/8/K6k w - - 0 1',
  evalBefore: { cp: 0 },
  evalAfter: { cp: -500 },
  motif: { type: 'other' },
});

function section(over: Partial<MistakeSection> = {}): MistakeSection {
  return {
    timeClass: 'blitz',
    analyzedGames: 30,
    insufficientData: false,
    perGame: { inaccuracy: 1, mistake: 0.5, blunder: 0.3 },
    phases: [
      { phase: 'opening', moves: 300, errors: 6, rate: 0.02 },
      { phase: 'middlegame', moves: 400, errors: 12, rate: 0.03 },
      { phase: 'endgame', moves: 100, errors: 12, rate: 0.12 },
    ],
    weakPhase: 'endgame',
    worst: [mistake('a', 'endgame'), mistake('a', 'endgame'), mistake('b', 'opening')],
    errors: 30,
    ignoredThreats: 0,
    motifs: [],
    ...over,
  };
}

const mistakes = (s: MistakeSection[]): MistakeReport => ({
  totalGames: 40,
  analyzedGames: s.reduce((n, x) => n + x.analyzedGames, 0),
  sections: s,
});

const stats = (games: number, score: number): OutcomeStats => ({ ...emptyStats(), games, score });

const weakness = (games: number, adjustedScore: number, name: string): OpeningWeakness => ({
  kind: 'line',
  byPlayer: true,
  moves: ['e4', 'c5', 'Nc3'],
  name,
  stats: stats(games, adjustedScore - 0.05),
  adjustedScore,
  baseline: 0.5,
});

function repertoire(weaknesses: OpeningWeakness[]): RepertoireReport {
  const s: RepertoireSection = {
    color: 'white',
    timeClass: 'blitz',
    games: 40,
    insufficientData: false,
    score: 0.5,
    openings: [],
    tree: [],
    weaknesses,
  };
  return { accounts: [], totalGames: 40, period: null, sections: [s] };
}

const tilt = (tilts: boolean): TiltReport => ({
  baseline: 0.5,
  afterWin: emptyStats(),
  afterLoss: stats(20, 0.3),
  afterLossAdjusted: 0.35,
  insufficientData: false,
  tilts,
});

const timeSection = (problems: TimeSection['problems']): TimeSection => ({
  timeClass: 'blitz',
  games: 40,
  insufficientData: false,
  troubleGames: 12,
  losses: 18,
  lostOnTime: 5,
  opening: { you: 0.12, opponents: 0.12 },
  errors: { calmMoves: 1000, calmErrors: 120, troubleMoves: 100, troubleErrors: 25 },
  examples: ['x', 'x', 'y'].map((gameId) => ({
    gameId,
    url: `https://lichess.org/${gameId}`,
    playedAt: 1,
    kind: 'blunder' as const,
    color: 'white' as const,
  })),
  problems,
});
const time = (sections: TimeSection[]): TimeReport => ({
  totalGames: 40,
  gamesWithClocks: 40,
  sections,
});

describe('buildWeeklyPlan', () => {
  it('цейтнот — сразу после ошибок, раньше дебюта и тильта', () => {
    const plan = buildWeeklyPlan(
      mistakes([section()]),
      repertoire([weakness(20, 0.3, 'A')]),
      tilt(true),
      time([timeSection(['flagging', 'trouble-errors'])]),
    );
    expect(plan.tasks.map((t) => t.kind)).toEqual(['phase', 'time', 'opening', 'daily']);
    expect(plan.tasks[1]).toMatchObject({
      kind: 'time',
      problem: 'flagging',
      lostOnTime: 5,
      examples: [{ id: 'x' }, { id: 'y' }],
    });
  });

  it('подарки соперника — после часов, раньше дебюта', () => {
    const gift = { kind: 'gift' as const, total: 40, punished: 20, games: 20, examples: [] };
    const plan = buildWeeklyPlan(
      mistakes([section()]),
      repertoire([weakness(20, 0.3, 'A')]),
      tilt(true),
      time([timeSection(['flagging'])]),
      gift,
    );
    expect(plan.tasks.map((t) => t.kind)).toEqual(['phase', 'time', 'gift', 'daily']);
  });

  it('без проблем со временем задачи про часы нет', () => {
    const plan = buildWeeklyPlan(
      mistakes([section()]),
      repertoire([]),
      tilt(false),
      time([timeSection([])]),
    );
    expect(plan.tasks.map((t) => t.kind)).toEqual(['phase', 'daily']);
  });

  it('слабая фаза, дебют, тильт и ежедневное повторение', () => {
    const plan = buildWeeklyPlan(
      mistakes([section()]),
      repertoire([weakness(6, 0.38, 'Мелкий'), weakness(20, 0.4, 'Частый')]),
      tilt(true),
    );
    expect(plan.tasks.map((t) => t.kind)).toEqual(['phase', 'opening', 'tilt', 'daily']);
    const phase = plan.tasks[0];
    expect(phase).toMatchObject({ phase: 'endgame', errors: 12, moves: 100, games: 30 });
    // 0,12 против 30/800 в среднем — в 3,2 раза чаще; примеры без повторов партий.
    expect(phase?.kind === 'phase' && phase.ratio).toBeCloseTo(3.2);
    expect(phase?.kind === 'phase' && phase.examples.map((e) => e.id)).toEqual(['a']);
    // Из двух провалов важнее тот, где партий больше.
    expect(plan.tasks[1]).toMatchObject({ kind: 'opening', name: 'Частый', color: 'white' });
  });

  it('без слабой фазы — зевки, если их много', () => {
    const plan = buildWeeklyPlan(
      mistakes([
        section({ weakPhase: null, perGame: { inaccuracy: 1, mistake: 1, blunder: 0.8 } }),
      ]),
      repertoire([]),
      tilt(false),
    );
    expect(plan.tasks.map((t) => t.kind)).toEqual(['blunders', 'daily']);
    expect(plan.tasks[0]).toMatchObject({ perGame: 0.8, examples: [{ id: 'a' }, { id: 'b' }] });
  });

  it('главная привычка — отдельная задача вместо общих зевков', () => {
    const hung = (gameId: string): Mistake => ({
      ...mistake(gameId, 'middlegame'),
      motif: { type: 'hanging' },
    });
    const motifs: MotifStat[] = [
      { type: 'hanging', count: 9, ignored: 2, share: 0.3, examples: [hung('h1'), hung('h2')] },
      {
        type: 'missed-capture',
        count: 3,
        ignored: 0,
        share: 0.1,
        examples: [hung('h2'), hung('h3')],
      },
      { type: 'fork', count: 4, ignored: 0, share: 0.13, examples: [] },
    ];
    const plan = buildWeeklyPlan(
      mistakes([
        section({ motifs, weakPhase: null, perGame: { inaccuracy: 1, mistake: 1, blunder: 0.8 } }),
      ]),
      repertoire([]),
      tilt(false),
    );
    expect(plan.tasks.map((t) => t.kind)).toEqual(['motif', 'daily']);
    // Своя фигура без защиты и незабранная чужая — одна тема.
    expect(plan.tasks[0]).toMatchObject({
      group: 'hanging',
      count: 12,
      errors: 30,
      examples: [{ id: 'h1' }, { id: 'h2' }, { id: 'h3' }],
    });
  });

  it('мало данных — задач по ошибкам нет; без разбора нет и повторения', () => {
    const plan = buildWeeklyPlan(
      mistakes([section({ insufficientData: true, analyzedGames: 0 })]),
      repertoire([]),
      tilt(false),
    );
    expect(plan.tasks).toEqual([]);
    expect(plan.analyzedGames).toBe(0);
  });

  it('не больше четырёх задач, повторение всегда остаётся', () => {
    const plan = buildWeeklyPlan(
      mistakes([section()]),
      repertoire([weakness(20, 0.3, 'A')]),
      tilt(true),
    );
    expect(plan.tasks).toHaveLength(MAX_PLAN_TASKS);
    expect(plan.tasks.at(-1)?.kind).toBe('daily');
  });
});
