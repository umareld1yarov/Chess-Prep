import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { ReportQuery } from '@/lib/load-report';

/** Обычная GET-форма: ник попадает в адрес, отчётом можно поделиться ссылкой. */
export function SearchForm({ query }: { query?: ReportQuery }) {
  return (
    <form action="/" className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
      <label className="grid gap-1.5 text-sm font-medium">
        Lichess
        <Input
          name="lichess"
          placeholder="ник на lichess.org"
          defaultValue={query?.lichess}
          autoComplete="off"
        />
      </label>
      <label className="grid gap-1.5 text-sm font-medium">
        Chess.com
        <Input
          name="chesscom"
          placeholder="ник на chess.com"
          defaultValue={query?.chesscom}
          autoComplete="off"
        />
      </label>
      <Button type="submit">Подготовиться</Button>
    </form>
  );
}
