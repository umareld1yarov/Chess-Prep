import type { PickMode } from '@chess-prep/engine';
import type { DrillEnd } from './drill-line';

/** Тексты прогона дебюта: про соперника («он») или «против себя» («вы»). */
export interface DrillVoice {
  modes: { value: PickMode; label: string; hint: string }[];
  endTitle: Record<DrillEnd['kind'], string>;
  endText: Record<DrillEnd['kind'], string>;
  /** «он набрал» / «вы набрали». */
  scored: string;
  /** «Он сыграл ♘f3» / «Бот сыграл ваш ход ♘f3». */
  played: string;
  /** «: редкий для него ход». */
  rare: string;
  /** Над вариантами вашего хода. */
  optionsTitle: string;
  /** В позиции, где против него ещё не играли. */
  neverHere: (name: string) => string;
}

const HIS: DrillVoice = {
  modes: [
    { value: 'usual', label: 'Его обычные ходы', hint: 'Частые ходы — чаще, как в его партиях.' },
    {
      value: 'surprise',
      label: 'Его редкие ходы',
      hint: 'Чаще редкие ответы: чтобы они не застали врасплох.',
    },
  ],
  endTitle: {
    depth: 'Дебют пройден',
    'new-move': 'Так против него ещё не играли',
    'no-games': 'Дальше его партий нет',
    'game-over': 'Партия закончилась',
  },
  endText: {
    depth: 'Дальше начинается миттельшпиль — здесь он будет думать сам.',
    'new-move': 'Своим ходом вы вывели его из знакомых партий: дальше ему придётся думать самому.',
    'no-games': 'В этой позиции его партии заканчиваются: дальше — своя игра.',
    'game-over': 'Мат или ничья прямо в дебюте.',
  },
  scored: 'он набрал',
  played: 'Он сыграл',
  rare: 'редкий для него ход',
  optionsTitle: 'Как против него играли здесь',
  neverHere: (name) =>
    `Против ${name} здесь ещё не играли: любой ход выведет его из знакомых партий.`,
};

const YOURS: DrillVoice = {
  modes: [
    {
      value: 'usual',
      label: 'Ваши обычные ходы',
      hint: 'Частые ходы — чаще, как в ваших партиях.',
    },
    {
      value: 'surprise',
      label: 'Ваши редкие ходы',
      hint: 'Чаще редкие ходы: там, где вы сами не уверены.',
    },
  ],
  endTitle: {
    depth: 'Дебют пройден',
    'new-move': 'Так против вас ещё не играли',
    'no-games': 'Дальше ваших партий нет',
    'game-over': 'Партия закончилась',
  },
  endText: {
    depth: 'Дальше начинается миттельшпиль — здесь вы будете думать сами.',
    'new-move': 'Такого хода в ваших партиях не было: подготовьте ответ заранее.',
    'no-games': 'В этой позиции ваши партии заканчиваются: дальше — своя игра.',
    'game-over': 'Мат или ничья прямо в дебюте.',
  },
  scored: 'вы набрали',
  played: 'Бот сыграл ваш ход',
  rare: 'редкий для вас ход',
  optionsTitle: 'Как против вас играли здесь',
  neverHere: () => 'Против вас здесь ещё не играли: любой ход выведет из ваших партий.',
};

export const drillVoice = (self: boolean): DrillVoice => (self ? YOURS : HIS);
