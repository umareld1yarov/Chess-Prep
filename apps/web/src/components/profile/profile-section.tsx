import { getMyRatingGoal, type RatingGoal } from '@chess-prep/db';
import type { Platform, PlayerAccount } from '@chess-prep/engine';
import { loadProfiles } from '@/lib/profiles';
import { currentRating, goalProgress, ratingTracks } from '@/lib/rating-goal';
import { createUserClient } from '@/lib/supabase/server';
import { ConnectPlatform } from './connect-platform';
import { GoalCard } from './goal-card';
import { ProfileCard } from './profile-card';
import { ProfileHeader } from './profile-header';

const PLATFORMS: readonly Platform[] = ['chesscom', 'lichess'];

/** Цель вошедшего пользователя; гостю и при ошибке — null. */
async function loadGoal(): Promise<RatingGoal | null> {
  const db = await createUserClient();
  if (!db) return null;
  try {
    return await getMyRatingGoal(db);
  } catch (err) {
    console.error(err);
    return null;
  }
}

/**
 * Шапка с главным рейтингом, цель (только после входа), рейтинги по площадкам.
 * Рейтинги грузятся с площадок, поэтому секция стоит под Suspense и не держит страницу.
 */
export async function ProfileSection({
  accounts,
  signedIn,
}: {
  accounts: PlayerAccount[];
  signedIn: boolean;
}) {
  const [results, goal] = await Promise.all([
    loadProfiles(accounts),
    signedIn ? loadGoal() : Promise.resolve(null),
  ]);
  const profiles = results.flatMap((r) => ('profile' in r ? [r.profile] : []));
  const tracks = ratingTracks(profiles);
  const main = tracks[0];
  const identity = profiles.find((p) => p.platform === main?.platform) ?? profiles[0];
  const current = goal && currentRating(profiles, goal.platform, goal.timeClass);
  const missing = PLATFORMS.find((p) => !accounts.some((a) => a.platform === p));

  return (
    <div className="grid gap-6">
      {identity && <ProfileHeader profile={identity} main={main} />}
      {signedIn && (
        <GoalCard
          goal={goal}
          progress={goal && current != null ? goalProgress(goal, current) : null}
          tracks={tracks}
        />
      )}
      <div className="grid gap-4">
        {results.map((r) =>
          'profile' in r ? (
            <ProfileCard
              key={r.account.platform}
              profile={r.profile}
              {...(main?.platform === r.account.platform && { mainTimeClass: main.timeClass })}
            />
          ) : (
            <p
              key={r.account.platform}
              className="rounded-xl border border-stone-200 bg-sheet p-5 text-sm text-loss"
            >
              {r.error}
            </p>
          ),
        )}
        {signedIn && missing && <ConnectPlatform platform={missing} accounts={accounts} />}
      </div>
    </div>
  );
}
