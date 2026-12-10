import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { ReportQuery } from '@/lib/load-report';
import { PERSPECTIVE_TEXT, type Perspective } from '@/lib/perspective';

/**
 * Обычная GET-форма: ник попадает в адрес, отчётом можно поделиться ссылкой.
 * `action` и `submit` — для других разделов с теми же никами (тренировка).
 */
export function SearchForm({
  query,
  perspective,
  action,
  submit,
}: {
  query?: ReportQuery;
  perspective: Perspective;
  action?: string;
  submit?: string;
}) {
  const text = PERSPECTIVE_TEXT[perspective];
  return (
    <form
      action={action ?? text.path}
      className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
    >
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
      <Button type="submit">{submit ?? text.submit}</Button>
    </form>
  );
}
