import { TILT_MIN_GAMES, type OutcomeStats, type TiltReport } from '@chess-prep/engine';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { gamesLabel, percent } from '@/lib/format';
import type { Perspective } from '@/lib/perspective';
import { EvidenceLinks } from './evidence-links';
import { ResultBar } from './result-bar';

const VERDICT: Record<Perspective, { tilts: string; steady: string }> = {
  self: {
    tilts:
      'После поражения вы играете заметно хуже. Простое правило: проиграли — перерыв 10–15 минут ' +
      'или конец сессии.',
    steady: 'После поражений вы держите свой уровень — тильт не ваша проблема.',
  },
  opponent: {
    tilts:
      'После поражения соперник заметно проседает. Если он только что проиграл — играйте на давление ' +
      'и не соглашайтесь на раннюю ничью.',
    steady: 'Поражения соперника не выбивают: после них он играет на своём обычном уровне.',
  },
};

function Row({ label, stats }: { label: string; stats: OutcomeStats }) {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
      <span className="w-40 text-sm">{label}</span>
      {stats.games > 0 ? (
        <>
          <ResultBar stats={stats} />
          <span className="text-xs text-muted">{gamesLabel(stats.games)}</span>
          <EvidenceLinks examples={stats.examples} />
        </>
      ) : (
        <span className="text-xs text-muted">нет партий</span>
      )}
    </div>
  );
}

/** Психология: как игрок играет следующую партию после победы и после поражения. */
export function TiltCard({ tilt, perspective }: { tilt: TiltReport; perspective: Perspective }) {
  return (
    <Card className={tilt.tilts ? 'border-amber-300' : undefined}>
      <CardHeader>
        <CardTitle>После поражения</CardTitle>
        <CardDescription>
          Следующая партия в той же игровой сессии (перерыв не больше часа), все контроли вместе. В
          среднем — {percent(tilt.baseline)}.
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-3">
        <Row label="После поражения" stats={tilt.afterLoss} />
        <Row label="После победы" stats={tilt.afterWin} />
        <p className="text-sm">
          {tilt.insufficientData
            ? `Недостаточно данных: нужно хотя бы ${gamesLabel(TILT_MIN_GAMES)} сразу после поражения.`
            : tilt.tilts
              ? VERDICT[perspective].tilts
              : VERDICT[perspective].steady}
        </p>
      </CardContent>
    </Card>
  );
}
