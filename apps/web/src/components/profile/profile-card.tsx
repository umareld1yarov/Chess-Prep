import type { PlayerProfile, RatingStat } from '@chess-prep/game-sources';
import { TIME_CLASS_LABEL, gamesLabel, plural } from '@/lib/format';

const PLATFORM: Record<PlayerProfile['platform'], string> = {
  lichess: 'Lichess',
  chesscom: 'Chess.com',
};

const regions = new Intl.DisplayNames('ru', { type: 'region' });

/** «Киргизия · на площадке с 2026 года». */
function about(p: PlayerProfile): string {
  const parts = [PLATFORM[p.platform]];
  if (p.country) parts.push(regions.of(p.country) ?? p.country);
  if (p.joinedAt) parts.push(`с ${new Date(p.joinedAt).getFullYear()} года`);
  return parts.join(', ');
}

const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '±0');

function Rating({ r }: { r: RatingStat }) {
  return (
    <div className="grid gap-0.5 rounded-lg bg-stone-50 px-3 py-2.5">
      <span className="text-xs text-muted">{TIME_CLASS_LABEL[r.timeClass]}</span>
      <span className="flex items-baseline gap-2">
        <span className="text-2xl font-semibold tabular-nums">{r.rating}</span>
        {r.progress !== undefined && r.progress !== 0 && (
          <span className={`text-xs font-medium ${r.progress > 0 ? 'text-win' : 'text-loss'}`}>
            {signed(r.progress)}
          </span>
        )}
      </span>
      <span className="text-xs text-muted">
        {gamesLabel(r.games)}
        {r.best !== undefined && `, лучший ${r.best}`}
        {r.provisional && ', рейтинг ещё не устоялся'}
      </span>
      {r.record && r.games > 0 && (
        <span className="text-xs text-muted">
          {r.record.win} {plural(r.record.win, ['победа', 'победы', 'побед'])}, {r.record.loss}{' '}
          {plural(r.record.loss, ['поражение', 'поражения', 'поражений'])}, {r.record.draw}{' '}
          {plural(r.record.draw, ['ничья', 'ничьи', 'ничьих'])}
        </span>
      )}
    </div>
  );
}

/** Профиль на площадке: кто, откуда и рейтинги по контролям. */
export function ProfileCard({ profile: p }: { profile: PlayerProfile }) {
  return (
    <section className="grid gap-4 rounded-xl border border-stone-200 bg-sheet p-5">
      <header className="flex flex-wrap items-center gap-3">
        {p.avatar ? (
          <img src={p.avatar} alt="" width={48} height={48} className="h-12 w-12 rounded-lg" />
        ) : (
          <span className="grid h-12 w-12 place-items-center rounded-lg bg-felt-soft text-lg font-semibold text-felt-dark">
            {p.username.charAt(0).toUpperCase()}
          </span>
        )}
        <div className="grid min-w-0 gap-0.5">
          <h2 className="flex items-center gap-2 text-lg font-semibold">
            {p.title && (
              <span className="rounded bg-amber-100 px-1.5 py-0.5 text-xs font-semibold text-amber-800">
                {p.title}
              </span>
            )}
            <span className="truncate">{p.username}</span>
          </h2>
          <span className="text-sm text-muted">{about(p)}</span>
        </div>
        <a
          href={p.url}
          target="_blank"
          rel="noreferrer"
          className="text-sm text-felt hover:text-felt-dark sm:ml-auto"
        >
          Открыть на {PLATFORM[p.platform]}
        </a>
      </header>
      {p.ratings.length === 0 ? (
        <p className="text-sm text-muted">Рейтинговых партий пока нет.</p>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {p.ratings.map((r) => (
            <Rating key={r.timeClass} r={r} />
          ))}
          {p.puzzles !== undefined && (
            <div className="grid content-start gap-0.5 rounded-lg bg-stone-50 px-3 py-2.5">
              <span className="text-xs text-muted">
                {p.platform === 'lichess' ? 'Задачи' : 'Тактика, лучший'}
              </span>
              <span className="text-2xl font-semibold tabular-nums">{p.puzzles}</span>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
