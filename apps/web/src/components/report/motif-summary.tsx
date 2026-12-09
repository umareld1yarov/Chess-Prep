import { mainMotif, type MistakeSection } from '@chess-prep/engine';
import { MOTIF_HABIT, MOTIF_LABEL } from '@/lib/motif-text';
import type { Perspective } from '@/lib/perspective';
import { IgnoredThreats } from './ignored-threats';
import { MistakeList } from './mistake-list';

const SUBJECT: Record<Perspective, string> = { self: 'вы', opponent: 'соперник' };

/** «Чаще всего вы оставляете фигуры без защиты — 9 из 31» + примеры и остальные типы. */
export function MotifSummary({
  section: s,
  perspective,
}: {
  section: MistakeSection;
  perspective: Perspective;
}) {
  const top = s.motifs[0];
  if (!top) return null;
  const errors = Math.round(top.count / top.share);
  const main = s.insufficientData ? null : mainMotif(s.motifs);
  return (
    <div className="grid gap-1.5">
      {main && (
        <>
          <p className="text-sm font-medium text-amber-800">
            Чаще всего {SUBJECT[perspective]} {MOTIF_HABIT[perspective][main.type]} — {main.count}{' '}
            из {errors} ошибок и зевков. Примеры:
          </p>
          <MistakeList mistakes={main.examples} />
        </>
      )}
      <p className="text-xs text-muted">
        Что случалось в ошибках и зевках:{' '}
        {s.motifs.map((m) => `${MOTIF_LABEL[m.type]} — ${m.count}`).join(' · ')}.
      </p>
      <IgnoredThreats section={s} perspective={perspective} />
    </div>
  );
}
