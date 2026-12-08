import type { MistakeMotif, MotifType } from '@chess-prep/engine';
import type { Perspective } from './perspective';

type Piece = 'p' | 'n' | 'b' | 'r' | 'q' | 'k';

/** Фигуры по-русски: кто (им.), кого (вин.), с кем (твор.) и род — для «остался/осталась». */
const PIECE: Record<Piece, { nom: string; acc: string; ins: string; fem: boolean }> = {
  p: { nom: 'пешка', acc: 'пешку', ins: 'пешкой', fem: true },
  n: { nom: 'конь', acc: 'коня', ins: 'конём', fem: false },
  b: { nom: 'слон', acc: 'слона', ins: 'слоном', fem: false },
  r: { nom: 'ладья', acc: 'ладью', ins: 'ладьёй', fem: true },
  q: { nom: 'ферзь', acc: 'ферзя', ins: 'ферзём', fem: false },
  k: { nom: 'король', acc: 'короля', ins: 'королём', fem: false },
};

/** Короткое название типа — для списка «что случалось». */
export const MOTIF_LABEL: Record<MotifType, string> = {
  hanging: 'фигуры без защиты',
  fork: 'вилки',
  pin: 'связки',
  'allowed-mate': 'ход под мат',
  'bad-trade': 'невыгодные размены',
  'missed-capture': 'не забрана чужая фигура',
  'missed-fork': 'не замечена своя вилка',
  'missed-mate': 'не поставлен мат',
  other: 'другое',
};

/** Заголовок главной ошибки: «Фигура без защиты: 33 раза за 48 партий». */
export const MOTIF_HEADLINE: Record<MotifType, string> = {
  hanging: 'Фигура без защиты',
  fork: 'Пропущенная вилка',
  pin: 'Пропущенная связка',
  'allowed-mate': 'Ход под мат',
  'bad-trade': 'Невыгодный размен',
  'missed-capture': 'Не забрана чужая фигура',
  'missed-fork': 'Не замечена своя вилка',
  'missed-mate': 'Не поставлен мат',
  other: 'Ход ухудшил позицию',
};

/** Привычка простыми словами: «Чаще всего вы …». */
export const MOTIF_HABIT: Record<Perspective, Record<MotifType, string>> = {
  self: {
    hanging: 'оставляете фигуры без защиты',
    fork: 'пропускаете вилки',
    pin: 'не замечаете связки',
    'allowed-mate': 'делаете ходы, после которых соперник ставит мат',
    'bad-trade': 'невыгодно размениваетесь',
    'missed-capture': 'не забираете фигуры, которые соперник оставил без защиты',
    'missed-fork': 'не видите свои вилки',
    'missed-mate': 'не ставите мат, когда он есть',
    other: 'ухудшаете позицию',
  },
  opponent: {
    hanging: 'оставляет фигуры без защиты',
    fork: 'пропускает вилки',
    pin: 'не замечает связки',
    'allowed-mate': 'делает ходы, после которых ему ставят мат',
    'bad-trade': 'невыгодно разменивается',
    'missed-capture': 'не забирает фигуры, оставленные без защиты',
    'missed-fork': 'не видит свои вилки',
    'missed-mate': 'не ставит мат, когда он есть',
    other: 'ухудшает позицию',
  },
};

const piece = (p: string | undefined) => PIECE[(p ?? 'p') as Piece];
const movesLabel = (n: number) => `${n} ${n < 5 ? 'хода' : 'ходов'}`;
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const join = (xs: string[]) =>
  xs.length <= 1 ? (xs[0] ?? '') : `${xs.slice(0, -1).join(', ')} и ${xs.at(-1)}`;

/**
 * Что случилось в одной ошибке, одной фразой; null — объяснить простыми словами не можем.
 * `played` — сыгранный ход: без него «угрозу мата» ищут в позиции, где её ещё нет.
 */
export function motifSentence(m: MistakeMotif, played?: string): string | null {
  const p = piece(m.piece);
  const at = m.square ? ` на ${m.square}` : '';
  const by = m.move ? ` — ${m.move}` : '';
  const targets = (m.targets ?? []).map((t) => piece(t.piece));
  switch (m.type) {
    case 'hanging':
      return m.justMoved
        ? `${cap(p.nom)}${at} ${p.fem ? 'поставлена' : 'поставлен'} под бой${by}.`
        : `${cap(p.nom)}${at} ${p.fem ? 'осталась' : 'остался'} ${m.undefended ? 'без защиты' : 'под ударом'}${by}.`;
    case 'fork':
      return `Вилка ${m.move ?? ''}: под ударом ${join(targets.map((t) => t.nom))}.`;
    case 'pin': {
      const behind = targets[0];
      return `Связка ${m.move ?? ''}: ${p.nom}${at} ${p.fem ? 'связана' : 'связан'}${behind ? ` с ${behind.ins}` : ''}.`;
    }
    case 'allowed-mate': {
      const after = played ? `После хода ${played}` : 'После этого хода';
      return m.mateIn && m.mateIn > 1
        ? `${after} соперник ставит мат в ${movesLabel(m.mateIn)}${m.move ? `, начиная с ${m.move}` : ''}.`
        : `${after} соперник ставит мат${by}.`;
    }
    case 'bad-trade': {
      const took = targets[0];
      return `Невыгодный размен: ${p.nom} ${p.fem ? 'отдана' : 'отдан'}${took ? ` за ${took.acc}` : ''}${by}.`;
    }
    case 'missed-capture':
      return `Можно было забрать ${p.acc}${at}: ${m.move ?? ''}.`;
    case 'missed-fork':
      return `Была своя вилка ${m.move ?? ''}: под ударом ${join(targets.map((t) => t.nom))}.`;
    case 'missed-mate':
      if (!m.mateIn || m.mateIn === 1)
        return m.move ? `Был мат в один ход: ${m.move}.` : 'Был мат.';
      return `Был мат в ${movesLabel(m.mateIn)}${m.move ? `, первый ход — ${m.move}` : ''}.`;
    default:
      return null;
  }
}
