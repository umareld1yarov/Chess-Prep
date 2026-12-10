import { cn } from '@/lib/utils';

/** Что показывают график и доска: ключевые моменты, все ваши ошибки или все подарки соперника. */
export type MomentMode = 'key' | 'mine' | 'gifts';

/** Факт о партии без действия — обычный текст, не плашка. */
export interface GameFact {
  text: string;
  warn?: boolean;
}

/**
 * Плашки над графиком: «У вас: …» и «Наказали его ошибки: 3 из 8» — нажимаемые (показать все
 * такие ходы), остальное — факты текстом.
 */
export function MomentFilters({
  mode,
  onMode,
  mine,
  gifts,
  facts,
}: {
  mode: MomentMode;
  onMode: (mode: MomentMode) => void;
  mine: { label: string; count: number };
  gifts: { label: string; count: number; missed: boolean } | null;
  facts: readonly GameFact[];
}) {
  const toggle = (m: Exclude<MomentMode, 'key'>) => onMode(mode === m ? 'key' : m);
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm">
      <Toggle active={mode === 'mine'} disabled={mine.count === 0} onClick={() => toggle('mine')}>
        {mine.label}
      </Toggle>
      {gifts && (
        <Toggle
          active={mode === 'gifts'}
          disabled={gifts.count === 0}
          warn={gifts.missed}
          onClick={() => toggle('gifts')}
        >
          {gifts.label}
        </Toggle>
      )}
      {facts.map((f) => (
        <span key={f.text} className={f.warn ? 'text-amber-800' : 'text-muted'}>
          {f.text}
        </span>
      ))}
    </div>
  );
}

function Toggle({
  active,
  disabled,
  warn,
  onClick,
  children,
}: {
  active: boolean;
  disabled: boolean;
  warn?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={active}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 transition-colors',
        active
          ? 'border-ink bg-stone-50 font-medium text-ink'
          : warn
            ? 'border-amber-300 bg-amber-50 text-amber-800 hover:border-amber-500'
            : 'border-stone-200 bg-stone-50 hover:border-stone-400',
        disabled && 'pointer-events-none',
      )}
    >
      {children}
      {!disabled && (
        <span aria-hidden className="text-xs opacity-60">
          {active ? '✕' : '▾'}
        </span>
      )}
    </button>
  );
}
