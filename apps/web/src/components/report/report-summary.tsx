import type { RepertoireReport } from '@chess-prep/engine';
import type { AccountError } from '@chess-prep/game-sources';
import { formatDate, gamesLabel } from '@/lib/format';

const PLATFORM_LABEL = { lichess: 'Lichess', chesscom: 'Chess.com' } as const;

export function ReportSummary({
  report,
  errors,
}: {
  report: RepertoireReport;
  errors: AccountError[];
}) {
  return (
    <div className="grid gap-3">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight">
          {report.accounts.map((a) => `${a.username} (${PLATFORM_LABEL[a.platform]})`).join(' + ')}
        </h2>
        <p className="text-sm text-muted">
          {gamesLabel(report.totalGames)}
          {report.period &&
            ` · ${formatDate(report.period.from)} — ${formatDate(report.period.to)}`}
        </p>
      </div>
      {errors.map((e) => (
        <p
          key={e.account.platform}
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900"
        >
          {PLATFORM_LABEL[e.account.platform]}: {e.message}
        </p>
      ))}
    </div>
  );
}
