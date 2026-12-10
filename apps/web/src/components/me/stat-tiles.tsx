import Link from 'next/link';
import { Icon, type IconName } from '@/components/icons';
import type { Tile, TileKey, TileTone } from '@/lib/me-tiles';
import { cn } from '@/lib/utils';

const TILE: Record<TileKey, { title: string; icon: IconName }> = {
  progress: { title: 'Прогресс', icon: 'bars' },
  mistakes: { title: 'Где ошибаетесь', icon: 'alert' },
  effect: { title: 'Тренировка работает?', icon: 'trend' },
  week: { title: 'Итоги недели', icon: 'calendar' },
  time: { title: 'Время', icon: 'clock' },
  tilt: { title: 'После поражения', icon: 'mood' },
  openings: { title: 'Дебюты', icon: 'book' },
  wins: { title: 'Упущенные победы', icon: 'trophy' },
  brilliant: { title: 'Блестящие ходы', icon: 'spark' },
  scout: { title: 'Глазами соперника', icon: 'versus' },
};

const TONE: Record<TileTone, string> = {
  good: 'text-win',
  bad: 'text-loss',
  neutral: 'text-ink',
};

/**
 * «Ваша игра в цифрах»: по плитке на раздел — одна цифра и что она значит. Подробности —
 * по нажатию, чтобы «Моя игра» помещалась в два экрана.
 */
export function StatTiles({ tiles, href }: { tiles: Tile[]; href: (key: TileKey) => string }) {
  return (
    <section className="grid gap-3" aria-labelledby="stat-tiles">
      <h2 id="stat-tiles" className="text-base font-semibold">
        Ваша игра в цифрах
      </h2>
      <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
        {tiles.map((t) => {
          const { title, icon } = TILE[t.key];
          return (
            <li key={t.key}>
              <Link
                href={href(t.key)}
                className="group flex h-full flex-col gap-2 rounded-xl border border-stone-200 bg-sheet p-4 transition-colors hover:border-felt/50"
              >
                <span className="flex items-center gap-2 text-sm text-muted">
                  <Icon name={icon} className="h-4 w-4 shrink-0" />
                  <span>{title}</span>
                </span>
                {t.value !== null && (
                  <span className={cn('text-2xl font-semibold tabular-nums', TONE[t.tone])}>
                    {t.value}
                  </span>
                )}
                <span
                  className={cn(
                    'text-sm leading-snug',
                    t.value === null ? 'text-stone-700' : 'text-muted',
                  )}
                >
                  {t.note}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
