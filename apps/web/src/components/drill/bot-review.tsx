import type { BotStyle, PunishCheck } from '@chess-prep/engine';
import { botErrors, type GamePly } from '@/lib/bot/game';
import type { OpeningReview } from '@/lib/bot/opening-review';
import type { BotGameReview } from '@/lib/bot/review';
import { figurine, figurineText } from '@/lib/figurine';
import { gamesLabel, moveLabel, percent } from '@/lib/format';
import { MOTIF_HEADLINE, motifSentence } from '@/lib/motif-text';

/** Доля вида среди его ошибок, с которой это «его привычка». */
const HABIT_SHARE = 0.2;

export type ReviewState =
  { status: 'running' } | { status: 'failed' } | ({ status: 'done' } & BotGameReview);

const KIND = { mistake: 'ошибка', blunder: 'зевок', inaccuracy: 'неточность' } as const;

/** Местоимения разбора: про соперника или «против себя» (бот играл вами). */
const WHO = {
  his: {
    games: 'его партиям',
    left: 'его партий',
    thinks: 'он думал',
    vs: 'него',
    scored: 'он набирал',
  },
  yours: {
    games: 'вашим партиям',
    left: 'своих партий',
    thinks: 'бот думал',
    vs: 'вас',
    scored: 'вы набирали',
  },
};

function OpeningText({ review, self }: { review: OpeningReview; self: boolean }) {
  const w = self ? WHO.yours : WHO.his;
  if (review.kind === 'whole') return <>Весь дебют прошёл по {w.games}.</>;
  const move = Math.ceil((review.ply + 1) / 2);
  if (review.kind === 'he-left') {
    return (
      <>
        До {move}-го хода всё шло по {w.games}, дальше в этой позиции {w.thinks} сам.
      </>
    );
  }
  return (
    <>
      Вы ушли из {w.left} ходом {figurine(moveLabel(review.ply + 1, review.san))}.{' '}
      {review.better
        ? `Против ${w.vs} выгоднее ${figurine(review.better.san)}: ${w.scored} ${percent(review.better.score)} в ${gamesLabel(review.better.games)}.`
        : review.usual &&
          `Чаще всего здесь против ${w.vs} играли ${figurine(review.usual.san)} (${gamesLabel(review.usual.games)}, ${w.scored} ${percent(review.usual.score)}).`}
    </>
  );
}

function PunishText({ check, running }: { check?: PunishCheck; running: boolean }) {
  if (!check) return running ? <span className="text-muted">проверяем ответ…</span> : null;
  if (check.punished) {
    return <span className="text-win">вы наказали: {figurine(check.replySan)}</span>;
  }
  return (
    <span className="text-loss">
      упустили: {figurine(check.replySan)}
      {check.bestSan && `, надо было ${figurine(check.bestSan)}`}
    </span>
  );
}

/** Разбор после партии: дебют против его партий, его ошибки и ваши ответы, ваши ошибки. */
export function BotReview({
  history,
  like,
  opening,
  state,
  firstPly = 0,
  self = false,
}: {
  history: GamePly[];
  like: BotStyle;
  /** Дебют против его партий; нет — игра началась с середины партии. */
  opening?: OpeningReview;
  state: ReviewState;
  /** С какого полухода партии начал бот (переигрываем с момента партии). */
  firstPly?: number;
  /** «Сыграть против себя»: ошибки бота — ваши привычки. */
  self?: boolean;
}) {
  const errors = botErrors(history);
  const review = state.status === 'done' ? state : null;
  const running = state.status === 'running';
  const punished = review?.punish.filter((p) => p.punished).length ?? 0;
  return (
    <div className="grid gap-4 border-t border-stone-200 pt-4 text-sm">
      {opening && (
        <section className="grid gap-1">
          <h3 className="font-semibold">Дебют</h3>
          <p className="text-muted">
            <OpeningText review={opening} self={self} />
          </p>
        </section>
      )}

      <section className="grid gap-1.5">
        <h3 className="font-semibold">
          {self ? 'Ошибки бота' : 'Его ошибки'}
          {review && review.punish.length > 0 && (
            <span className="font-normal text-muted">
              {' '}
              — наказано {punished} из {review.punish.length}
            </span>
          )}
        </h3>
        {errors.length === 0 ? (
          <p className="text-muted">Всерьёз {self ? 'бот' : 'он'} в этой партии не ошибся.</p>
        ) : (
          <ul className="grid gap-2">
            {errors.map(({ ply, index }) => {
              const named = ply.motif && ply.motif !== 'other' ? ply.motif : null;
              const habit = named && (like.motifs?.[named] ?? 0) >= HABIT_SHARE;
              return (
                <li key={index} className="grid gap-0.5">
                  <span>
                    <span className="font-semibold">
                      {figurine(moveLabel(firstPly + index + 1, ply.san))}
                    </span>{' '}
                    <span className="text-muted">
                      {ply.intent === 'blunder' ? 'зевок' : 'ошибка'}
                      {named && `: ${MOTIF_HEADLINE[named].toLowerCase()}`}
                      {habit && (self ? ' — ваша привычка' : ' — его привычка')}
                      {ply.inTrouble && ', в цейтноте'}
                    </span>
                  </span>
                  <PunishText
                    check={review?.punish.find((p) => p.ply === firstPly + index)}
                    running={running}
                  />
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="grid gap-1.5">
        <h3 className="font-semibold">Ваши ошибки</h3>
        {running && <p className="text-muted">Stockfish разбирает партию…</p>}
        {state.status === 'failed' && (
          <p className="text-muted">Разобрать партию не удалось — посмотрите её на доске.</p>
        )}
        {review && review.myMistakes.length === 0 && (
          <p className="text-muted">Ошибок и зевков нет.</p>
        )}
        {review && review.myMistakes.length > 0 && (
          <ul className="grid gap-2">
            {review.myMistakes.map((m) => {
              const sentence = motifSentence(m.motif, m.san);
              return (
                <li key={m.ply} className="grid gap-0.5">
                  <span>
                    <span className="font-semibold">{figurine(moveLabel(m.ply + 1, m.san))}</span>{' '}
                    <span className={m.kind === 'blunder' ? 'text-loss' : 'text-amber-700'}>
                      {KIND[m.kind]}
                    </span>
                    {m.bestSan && <span className="text-muted">, лучше {figurine(m.bestSan)}</span>}
                  </span>
                  {sentence && <span className="text-muted">{figurineText(sentence)}</span>}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
