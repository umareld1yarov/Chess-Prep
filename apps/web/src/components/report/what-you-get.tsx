import type { Perspective } from '@/lib/perspective';

/** Что будет после ника — три пункта вместо пустого экрана. Без цифр: их ещё нет. */
type Kind = Perspective | 'matchup';

const ITEMS: Record<Kind, { title: string; text: string }[]> = {
  self: [
    {
      title: 'Где уходят очки',
      text: 'Зевки, фигуры без защиты, цейтнот — со ссылками на партии, где это было.',
    },
    {
      title: 'Позиции из ваших ошибок',
      text: 'Найдите ход лучше. Нерешённые вернутся, пока не запомнятся.',
    },
    {
      title: 'План на неделю',
      text: '3–4 задачи по слабостям, а через неделю — стало ли лучше.',
    },
  ],
  opponent: [
    {
      title: 'Куда вести партию',
      text: 'Дебюты и линии, где он набирает меньше обычного.',
    },
    {
      title: 'Его привычные ошибки',
      text: 'Что он оставляет без защиты, как играет в цейтноте и после поражений.',
    },
    {
      title: 'Сыграть с его двойником',
      text: 'Бот играет его дебюты и ошибается так же часто, как он.',
    },
  ],
  matchup: [
    {
      title: 'Где вы встретитесь',
      text: 'Линии, которые играете оба, и кто в них набирает больше обычного.',
    },
    {
      title: 'План на партию',
      text: 'Куда вести партию вашим цветом и чего ждать от него.',
    },
    {
      title: 'Прогон дебюта',
      text: 'Он отвечает так же часто, как в своих партиях, — до конца его линий.',
    },
  ],
};

export function WhatYouGet({ perspective }: { perspective: Kind }) {
  return (
    <div className="grid gap-3">
      <ol className="grid gap-3 sm:grid-cols-3">
        {ITEMS[perspective].map((item, i) => (
          <li
            key={item.title}
            className="grid content-start gap-1.5 rounded-lg border border-stone-200 p-4"
          >
            <span className="flex items-center gap-2 font-medium">
              <span
                aria-hidden
                className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-felt/10 text-xs font-semibold text-felt"
              >
                {i + 1}
              </span>
              {item.title}
            </span>
            <span className="text-sm text-muted">{item.text}</span>
          </li>
        ))}
      </ol>
      <p className="text-xs text-muted">
        Без регистрации и пароля: партии берём с площадки по нику, разбор — Stockfish.
      </p>
    </div>
  );
}
