import {
  analyzeMistakes,
  analyzeTime,
  buildOpponentBook,
  harderStyle,
  opponentStyle,
  timeHabits,
  usualTimeControl,
  type PlayerAccount,
} from '@chess-prep/engine';
import {
  DEFAULT_RATING,
  drillSections,
  opponentRating,
  pickSection,
  type DrillQuery,
  type parseDrillParams,
} from '@/lib/drill';
import { timeControlOptions } from '@/lib/bot/clock';
import { myUsualTimeControl } from '@/lib/bot/usual-control';
import { COLOR_LABEL, gamesLabel, TIME_CLASS_LABEL } from '@/lib/format';
import { loadGames } from '@/lib/games';
import { BotGame } from './bot-game';
import { DrillModeTabs, DrillPicker } from './drill-picker';
import { OpeningDrill } from './opening-drill';

const OPPOSITE = { white: 'black', black: 'white' } as const;

/** Партии соперника → выбор контроля и цвета, режим и сама доска. */
export async function DrillContent({
  accounts,
  query,
  wanted,
}: {
  accounts: PlayerAccount[];
  query: DrillQuery;
  wanted: ReturnType<typeof parseDrillParams>;
}) {
  const { games, errors } = await loadGames(accounts, AbortSignal.timeout(55_000));
  const sections = drillSections(games, accounts);
  const section = pickSection(sections, wanted);
  const self = query.self === '1';
  const name = accounts.map((a) => a.username).join(' + ');
  if (!section) {
    return (
      <p className="rounded-xl border border-stone-200 bg-sheet p-5 text-sm text-muted">
        {errors[0]?.message ??
          'У соперника мало партий: ни в одном контроле нет хотя бы трёх партий одним цветом.'}
      </p>
    );
  }
  const now = Date.now();
  const opponentColor = OPPOSITE[section.myColor];
  const book = buildOpponentBook(games, accounts, {
    color: opponentColor,
    timeClass: section.timeClass,
    now,
  });
  const where = `${TIME_CLASS_LABEL[section.timeClass].toLowerCase()}, ${gamesLabel(book.games)}`;
  const key = `${section.timeClass}-${section.myColor}`;

  let board;
  let about: string;
  if (wanted.mode === 'game') {
    const rating = opponentRating(games, accounts, section.timeClass);
    const mistakes = analyzeMistakes(games, accounts, now).sections.find(
      (s) => s.timeClass === section.timeClass,
    );
    const like = opponentStyle(rating ?? DEFAULT_RATING, mistakes);
    const habits = timeHabits(
      analyzeTime(games, accounts).sections.find((s) => s.timeClass === section.timeClass),
    );
    // В «против себя» партии — ваши; иначе ваш контроль — из ваших партий в кеше (если вошли).
    const mine = self
      ? usualTimeControl(games, section.timeClass)
      : await myUsualTimeControl(section.timeClass);
    const clock = mine
      ? timeControlOptions(section.timeClass, mine)
      : timeControlOptions(
          section.timeClass,
          usualTimeControl(games, section.timeClass),
          'как он играет',
        );
    board = (
      <BotGame
        key={key}
        book={book}
        myColor={section.myColor}
        opponentName={name}
        self={self}
        like={like}
        harder={harderStyle(like.rating)}
        habits={habits}
        clock={clock}
      />
    );
    about = self
      ? `Начало бот играет вашими ходами из ваших партий (${where}), дальше — бот вашей силы` +
        `${rating ? ` (рейтинг ${rating})` : ''}, который ошибается так же часто, как вы. ` +
        'Найдите, как наказать собственные привычки, — так будет готовиться соперник.'
      : `Начало партии ${name} играет своими ходами из партий (${where}), дальше — бот его силы` +
        `${rating ? ` (рейтинг ${rating})` : ' (рейтинг неизвестен, берём 1500)'}. ` +
        'Часы — по вашему выбору; время бот тратит как он, а в цейтноте ошибается так же чаще.';
  } else {
    board = (
      <OpeningDrill
        key={key}
        book={book}
        myColor={section.myColor}
        opponentName={name}
        self={self}
      />
    );
    about = self
      ? `Бот играет ${COLOR_LABEL[opponentColor].toLowerCase()} вашими ходами из ваших партий ` +
        `(${where}): частые — чаще, редкие — реже. Так вас увидит соперник, который готовился. ` +
        'Линия заканчивается там, где кончаются ваши партии.'
      : `${name} играет ${COLOR_LABEL[opponentColor].toLowerCase()} так же, как в своих партиях ` +
        `(${where}): частые ходы — чаще, редкие — реже. Линия заканчивается там, где кончаются ` +
        'его партии: дальше он будет думать сам.';
  }

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <DrillModeTabs query={query} section={section} mode={wanted.mode} />
        <DrillPicker sections={sections} current={section} query={query} mode={wanted.mode} />
      </div>
      <p className="max-w-3xl text-sm text-muted">{about}</p>
      {board}
    </div>
  );
}
