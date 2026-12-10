import type { Attempt, GiftTrend, ProgressSection } from '@chess-prep/engine';
import { EffectList } from '@/components/training/effect-list';
import { TIME_CLASS_LABEL } from '@/lib/format';
import { Panel } from './panel';

/** Доказательство пользы: по темам ошибок — точность в тренировке и та же ошибка в партиях. */
export function EffectPanel({
  titleHidden = false,
  section,
  attempts,
  trainHref,
  gifts,
}: {
  /** На подробной странице заголовок уже есть. */
  titleHidden?: boolean;
  section: ProgressSection | undefined;
  attempts: Attempt[] | null;
  trainHref: string;
  gifts?: GiftTrend;
}) {
  return (
    <Panel
      titleHidden={titleHidden}
      icon="trend"
      title="Тренировка работает?"
      aside={section && <span>{TIME_CLASS_LABEL[section.timeClass].toLowerCase()}</span>}
      more={{ href: trainHref, label: 'Тренировать' }}
    >
      <EffectList section={section} server={attempts} {...(gifts && { gifts })} />
      <p className="text-xs leading-relaxed text-muted">
        «Работает» — только если в партиях ошибка стала реже и это не похоже на случайность.
        Точность в тренировке растёт и оттого, что позиции повторяются, поэтому главное — партии.
      </p>
    </Panel>
  );
}
