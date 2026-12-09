import type { PlayerProfile } from '@chess-prep/game-sources';
import { TIME_CLASS_LABEL } from '@/lib/format';
import type { RatingTrack } from '@/lib/rating-goal';
import { countryName, PLATFORM_NAME } from './labels';

/** Кто игрок: аватар, ник, страна — и главный рейтинг крупно. */
export function ProfileHeader({
  profile: p,
  main,
}: {
  profile: PlayerProfile;
  main: RatingTrack | undefined;
}) {
  const best = main && p.ratings.find((r) => r.timeClass === main.timeClass)?.best;
  const about = [
    p.country && countryName(p.country),
    p.joinedAt && `на ${PLATFORM_NAME[p.platform]} с ${new Date(p.joinedAt).getFullYear()} года`,
  ].filter(Boolean);

  return (
    <header className="flex flex-wrap items-center gap-x-6 gap-y-4">
      <div className="flex min-w-0 items-center gap-4">
        {p.avatar ? (
          // Аватар с площадки: внешний адрес, размер известен — оптимизация Next не нужна.
          <img src={p.avatar} alt="" width={72} height={72} className="h-18 w-18 rounded-xl" />
        ) : (
          <span className="grid h-18 w-18 place-items-center rounded-xl bg-felt-soft text-3xl font-semibold text-felt-dark">
            {p.username.charAt(0).toUpperCase()}
          </span>
        )}
        <div className="grid min-w-0 gap-1">
          <h1 className="flex items-center gap-2 text-3xl font-semibold tracking-tight">
            {p.title && (
              <span className="rounded bg-amber-100 px-1.5 py-0.5 text-sm font-semibold text-amber-800">
                {p.title}
              </span>
            )}
            <span className="truncate">{p.username}</span>
          </h1>
          {about.length > 0 && <p className="text-muted">{about.join(', ')}</p>}
        </div>
      </div>
      {main && (
        <div className="grid gap-0.5 sm:ml-auto sm:text-right">
          <span className="text-sm text-muted">
            {TIME_CLASS_LABEL[main.timeClass]} на {PLATFORM_NAME[main.platform]}
          </span>
          <span className="text-5xl font-semibold tracking-tight tabular-nums">{main.rating}</span>
          {best !== undefined && best > main.rating && (
            <span className="text-sm text-muted">лучший {best}</span>
          )}
        </div>
      )}
    </header>
  );
}
