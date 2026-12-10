import type { RepertoireReport } from '@chess-prep/engine';
import type { OpeningGuide } from '../content/openings';

/** Свои партии в дебюте раздела: за его цвет, все контроли вместе. */
export interface GuideStats {
  games: number;
  /** Очки, 0..1. */
  score: number;
  /** Обычный результат тем же цветом — для сравнения; null — партий нет. */
  baseline: number | null;
  /** Партий именно в этом варианте (Evans, Smith-Morra…), если дебют — вариант семейства. */
  variationGames: number | null;
  /** Ошибок и зевков в дебюте за партию (по разобранным); null — разобранных мало. */
  errorsPerGame: number | null;
}

/** Партии игрока в семействе дебюта раздела: тем же цветом, по всем контролям. */
export function guideStats(report: RepertoireReport, guide: OpeningGuide): GuideStats {
  let games = 0;
  let points = 0;
  let allGames = 0;
  let allPoints = 0;
  let variationGames = 0;
  let analyzed = 0;
  let errors = 0;
  for (const s of report.sections) {
    if (s.color !== guide.side) continue;
    for (const o of s.openings) {
      const p = o.stats.wins + o.stats.draws / 2;
      allGames += o.stats.games;
      allPoints += p;
      if (o.name !== guide.family) continue;
      games += o.stats.games;
      points += p;
      analyzed += o.openingErrors.analyzedGames;
      errors += o.openingErrors.errors;
      if (guide.variation) {
        for (const v of o.variations)
          if (v.name.includes(guide.variation)) variationGames += v.games;
      }
    }
  }
  return {
    games,
    score: games > 0 ? points / games : 0,
    baseline: allGames > 0 ? allPoints / allGames : null,
    variationGames: guide.variation ? variationGames : null,
    errorsPerGame: analyzed >= 3 ? errors / analyzed : null,
  };
}
