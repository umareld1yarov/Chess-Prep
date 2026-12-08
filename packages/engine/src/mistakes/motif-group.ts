import type { MotifType } from './motif';

/**
 * Темы для тренировки и плана: близкие типы ошибок тренируют один и тот же навык.
 * hanging — видеть незащищённые фигуры (свои и чужие), tactics — двойные удары и связки,
 * mate — смотреть на шахи и угрозы мата.
 */
export type MotifGroup = 'hanging' | 'tactics' | 'mate';

export const MOTIF_GROUPS: readonly MotifGroup[] = ['hanging', 'tactics', 'mate'];

const GROUP: Record<MotifType, MotifGroup | null> = {
  hanging: 'hanging',
  'missed-capture': 'hanging',
  fork: 'tactics',
  pin: 'tactics',
  'missed-fork': 'tactics',
  'allowed-mate': 'mate',
  'missed-mate': 'mate',
  'bad-trade': null,
  other: null,
};

/** Тема типа ошибки; null — у типа нет отдельной тренировки. */
export function motifGroup(type: MotifType): MotifGroup | null {
  return GROUP[type];
}
