import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ME_PREFIX, type MatchupQuery } from '@/lib/load-matchup';
import type { ReportQuery } from '@/lib/load-report';

function PlayerFields({
  title,
  prefix,
  query,
}: {
  title: string;
  prefix: string;
  query?: ReportQuery;
}) {
  return (
    <fieldset className="grid content-start gap-3">
      <legend className="mb-3 text-sm font-semibold">{title}</legend>
      <label className="grid gap-1.5 text-sm font-medium">
        Lichess
        <Input
          name={`${prefix}lichess`}
          placeholder="ник на lichess.org"
          defaultValue={query?.lichess}
          autoComplete="off"
        />
      </label>
      <label className="grid gap-1.5 text-sm font-medium">
        Chess.com
        <Input
          name={`${prefix}chesscom`}
          placeholder="ник на chess.com"
          defaultValue={query?.chesscom}
          autoComplete="off"
        />
      </label>
    </fieldset>
  );
}

/** GET-форма: оба игрока попадают в адрес, разбором можно поделиться ссылкой. */
export function MatchupForm({ query }: { query?: MatchupQuery }) {
  return (
    <form action="/vs" className="grid gap-5">
      <div className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
        <PlayerFields title="Вы" prefix={ME_PREFIX} query={query?.me} />
        <PlayerFields title="Соперник" prefix="" query={query?.opponent} />
      </div>
      <Button type="submit" className="sm:justify-self-start">
        Сравнить и составить план
      </Button>
    </form>
  );
}
