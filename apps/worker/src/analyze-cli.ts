/**
 * Ручная проверка конвейера «скачать → проанализировать» без веб-интерфейса:
 *   pnpm --filter @chess-prep/worker analyze lichess:<ник> chesscom:<ник>
 * Очередь задач (pg-boss / Supabase Queues) подключим на следующем шаге.
 */
import { analyzeRepertoire, type Platform, type PlayerAccount } from '@chess-prep/engine';
import { fetchPlayerGames } from '@chess-prep/game-sources';

function parseAccount(arg: string): PlayerAccount {
  const [platform, username] = arg.split(':');
  if ((platform !== 'lichess' && platform !== 'chesscom') || !username) {
    throw new Error(`Ожидается lichess:<ник> или chesscom:<ник>, получено «${arg}»`);
  }
  return { platform: platform satisfies Platform, username };
}

async function main() {
  const accounts = process.argv.slice(2).map(parseAccount);
  if (accounts.length === 0) throw new Error('Укажите хотя бы один аккаунт');

  const { games, errors } = await fetchPlayerGames(accounts, {
    max: 100,
    ...(process.env.CHESSCOM_USER_AGENT && { userAgent: process.env.CHESSCOM_USER_AGENT }),
  });
  for (const e of errors)
    console.error(`⚠ ${e.account.platform}:${e.account.username} — ${e.message}`);

  const report = analyzeRepertoire(games, accounts, { now: Date.now() });
  console.log(`Партий в анализе: ${report.totalGames}`);
  for (const s of report.sections) {
    const flag = s.insufficientData ? ' (недостаточно данных)' : '';
    console.log(
      `\n${s.timeClass} · ${s.color === 'white' ? 'белые' : 'чёрные'} · ${s.games} партий${flag}`,
    );
    for (const o of s.openings.slice(0, 5)) {
      const pct = Math.round(o.share * 100);
      const score = Math.round(o.stats.score * 100);
      console.log(
        `  ${pct}%  ${o.name} [${o.ecoCodes.join(', ')}] — ${o.stats.games} партий, очки ${score}%`,
      );
    }
  }
}

main().catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
