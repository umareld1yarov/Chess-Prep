/**
 * Чей это отчёт. Движок считает одинаково, меняются формулировки и то,
 * какие слабости показываем: у соперника — куда его направить, у себя — ещё и свои ошибки.
 */
export type Perspective = 'self' | 'opponent';

export interface PerspectiveText {
  /** Адрес страницы с формой. */
  path: string;
  navLabel: string;
  title: string;
  intro: string;
  submit: string;
  loading: string;
  /** «Соперник набирает» / «Ты набираешь». */
  scores: string;
  resultColumn: string;
  treeHint: string;
  weaknessesTitle: string;
  weaknessesHint: string;
}

export const PERSPECTIVE_TEXT: Record<Perspective, PerspectiveText> = {
  opponent: {
    path: '/',
    navLabel: 'Соперник',
    title: 'Подготовка к сопернику',
    intro: 'Ник соперника на Lichess и/или Chess.com — и план на партию по его реальным партиям.',
    submit: 'Подготовиться',
    loading: 'Скачиваем партии соперника и считаем репертуар…',
    scores: 'Соперник набирает',
    resultColumn: 'Результат соперника',
    treeHint: 'Жирным — ходы соперника.',
    weaknessesTitle: 'Слабые места в дебюте',
    weaknessesHint:
      'Линии, куда вы можете направить партию и где соперник набирает заметно меньше обычного.',
  },
  self: {
    path: '/me',
    navLabel: 'Моя игра',
    title: 'Моя игра',
    intro:
      'Свои ники на Lichess и/или Chess.com — и разбор ваших партий: где уходят очки и что тренировать.',
    submit: 'Разобрать мою игру',
    loading: 'Скачиваем ваши партии и ищем, где теряются очки…',
    scores: 'Вы набираете',
    resultColumn: 'Ваш результат',
    treeHint: 'Жирным — ваши ходы.',
    weaknessesTitle: 'Где вы теряете очки',
    weaknessesHint:
      'Линии, где вы набираете заметно меньше обычного: и ваши собственные неудачные ходы, ' +
      'и линии, куда вас ведут соперники.',
  },
};
