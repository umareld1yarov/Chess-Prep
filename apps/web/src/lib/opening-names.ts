/**
 * Русские названия дебютов. База дебютов (lichess-org/chess-openings) на английском;
 * семейства переводим словарём, редкие и варианты — правилами; частых шахматистов — в родительном
 * падеже («вариант Найдорфа»), остальные имена собственные остаются.
 */
import { PERSON_GENITIVE } from './opening-people';

const FAMILY: Record<string, string> = {
  'Alekhine Defense': 'Защита Алехина',
  'Benko Gambit': 'Гамбит Волги',
  'Benko Gambit Accepted': 'Гамбит Волги (принятый)',
  'Benko Gambit Declined': 'Гамбит Волги (отказанный)',
  'Benoni Defense': 'Защита Бенони',
  'Bird Opening': 'Дебют Берда',
  "Bishop's Opening": 'Дебют слона',
  'Blackmar-Diemer Gambit': 'Гамбит Блекмара — Димера',
  'Bogo-Indian Defense': 'Защита Боголюбова',
  'Bongcloud Attack': 'Атака Бонгклауд',
  'Caro-Kann Defense': 'Защита Каро — Канн',
  'Catalan Opening': 'Каталонское начало',
  'Center Game': 'Центральный дебют',
  'Colle System': 'Система Колле',
  'Danish Gambit': 'Датский гамбит',
  'Dutch Defense': 'Голландская защита',
  'Elephant Gambit': 'Гамбит слона',
  'English Defense': 'Английская защита',
  'English Opening': 'Английское начало',
  'Englund Gambit': 'Гамбит Энглунда',
  'Four Knights Game': 'Дебют четырёх коней',
  'French Defense': 'Французская защита',
  'Grob Opening': 'Дебют Гроба',
  'Grünfeld Defense': 'Защита Грюнфельда',
  'Hippopotamus Defense': 'Защита «Гиппопотам»',
  'Hungarian Opening': 'Венгерское начало',
  'Indian Defense': 'Индийская защита',
  'Italian Game': 'Итальянская партия',
  "King's Gambit": 'Королевский гамбит',
  "King's Gambit Accepted": 'Королевский гамбит (принятый)',
  "King's Gambit Declined": 'Королевский гамбит (отказанный)',
  "King's Indian Attack": 'Староиндийская атака',
  "King's Indian Defense": 'Староиндийская защита',
  "King's Knight Opening": 'Дебют королевского коня',
  "King's Pawn Game": 'Дебют королевской пешки (1. e4 e5)',
  "King's Pawn Opening": 'Дебют королевской пешки (1. e4)',
  'Latvian Gambit': 'Латышский гамбит',
  'London System': 'Лондонская система',
  'Modern Defense': 'Современная защита',
  'Nimzo-Indian Defense': 'Защита Нимцовича',
  'Nimzo-Larsen Attack': 'Начало Нимцовича — Ларсена',
  'Nimzowitsch Defense': 'Защита Нимцовича (1. e4 Nc6)',
  'Old Indian Defense': 'Староиндийская защита (старая)',
  'Owen Defense': 'Защита Оуэна',
  "Petrov's Defense": 'Русская партия',
  'Philidor Defense': 'Защита Филидора',
  'Pirc Defense': 'Защита Пирца — Уфимцева',
  'Polish Opening': 'Польское начало',
  'Ponziani Opening': 'Дебют Понциани',
  "Queen's Gambit": 'Ферзевый гамбит',
  "Queen's Gambit Accepted": 'Принятый ферзевый гамбит',
  "Queen's Gambit Declined": 'Отказанный ферзевый гамбит',
  "Queen's Indian Defense": 'Новоиндийская защита',
  "Queen's Pawn Game": 'Дебют ферзевой пешки',
  'Richter-Veresov Attack': 'Атака Рихтера — Вересова',
  'Ruy Lopez': 'Испанская партия',
  'Réti Opening': 'Дебют Рети',
  'Scandinavian Defense': 'Скандинавская защита',
  'Scotch Game': 'Шотландская партия',
  'Semi-Slav Defense': 'Полуславянская защита',
  'Sicilian Defense': 'Сицилианская защита',
  'Slav Defense': 'Славянская защита',
  'Tarrasch Defense': 'Защита Тарраша',
  'Three Knights Opening': 'Дебют трёх коней',
  'Torre Attack': 'Атака Торре',
  'Trompowsky Attack': 'Атака Тромповского',
  'Van Geet Opening': 'Дебют ван Гета',
  'Vienna Game': 'Венская партия',
  'Zukertort Opening': 'Дебют Цукерторта',
};

/** Устойчивые названия вариантов целиком. */
const PHRASE: Record<string, string> = {
  'Exchange Variation': 'разменный вариант',
  'Classical Variation': 'классический вариант',
  'Modern Variation': 'современный вариант',
  'Closed Variation': 'закрытый вариант',
  'Open Variation': 'открытый вариант',
  'Main Line': 'главная линия',
  'Normal Variation': 'обычный вариант',
  Normal: 'обычный',
  'Two Knights Defense': 'защита двух коней',
  'Knight Attack': 'атака конём',
  'Giuoco Pianissimo': 'джуоко пьяниссимо',
  'Giuoco Piano': 'джуоко пиано',
  'Fried Liver Attack': 'атака «жареная печень»',
  'Evans Gambit': 'гамбит Эванса',
  'Stafford Gambit': 'гамбит Стаффорда',
  'Berlin Defense': 'берлинская защита',
  'Scotch Gambit': 'шотландский гамбит',
  'Accelerated Dragon': 'ускоренный дракон',
  'Hyperaccelerated Dragon': 'сверхускоренный дракон',
  'Dragon Variation': 'вариант дракона',
  // Частые у 1000–1800 названия-прозвища: по-русски их так и называют.
  'Anti-Fried Liver Defense': 'защита от «жареной печени»',
  'London System': 'лондонская система',
  'Accelerated London System': 'ускоренная лондонская система',
  'Wayward Queen Attack': 'атака «блуждающего ферзя»',
  'Reversed Spanish': 'испанская наоборот',
  'Baltic Defense': 'балтийская защита',
  'Fianchetto Variation': 'вариант с фианкетто',
  'Kingside Fianchetto': 'фианкетто на королевском фланге',
  'Queenside Fianchetto': 'фианкетто на ферзевом фланге',
  // Названия по стране — прилагательным, это не имена собственные.
  'Italian Variation': 'итальянский вариант',
  'Spanish Variation': 'испанский вариант',
  'Scotch Variation': 'шотландский вариант',
  'English Variation': 'английский вариант',
  'French Variation': 'французский вариант',
  'Russian Variation': 'русский вариант',
  'Dutch Variation': 'голландский вариант',
  'Hungarian Variation': 'венгерский вариант',
  'Vienna Variation': 'венский вариант',
  'Polish Variation': 'польский вариант',
  'Danish Variation': 'датский вариант',
  'Indian Variation': 'индийский вариант',
  'Swiss Variation': 'швейцарский вариант',
  'Belgrade Variation': 'белградский вариант',
};

/** «X Variation» → «вариант X» и т. п.; порядок важен: длинные окончания первыми. */
const SUFFIX: [RegExp, string][] = [
  [/^(.+) Countergambit$/, 'контргамбит $1'],
  [/^(.+) Gambit Accepted$/, 'гамбит $1 (принятый)'],
  [/^(.+) Gambit Declined$/, 'гамбит $1 (отказанный)'],
  [/^(.+) Variation$/, 'вариант $1'],
  [/^(.+) Defense$/, 'защита $1'],
  [/^(.+) Gambit$/, 'гамбит $1'],
  [/^(.+) Attack$/, 'атака $1'],
  [/^(.+) System$/, 'система $1'],
  [/^(.+) Opening$/, 'дебют $1'],
  [/^(.+) Game$/, 'партия $1'],
  [/^(.+) Line$/, 'линия $1'],
];

const WORDS: [RegExp, string][] = [
  [/\bMain Line\b/g, 'главная линия'],
  [/\bExchange\b/g, 'разменный'],
  [/\bAccepted\b/g, 'принятый'],
  [/\bDeclined\b/g, 'отказанный'],
  [/\bAdvance\b/g, 'с продвижением'],
  [/\bClassical\b/g, 'классический'],
  [/\bModern\b/g, 'современный'],
  [/\bClosed\b/g, 'закрытый'],
  [/\bOpen\b/g, 'открытый'],
  [/\bwith\b/g, 'с'],
];

function translatePart(part: string, capital: boolean): string {
  let text = part.trim();
  const phrase = PHRASE[text];
  if (phrase) return capital ? phrase.charAt(0).toUpperCase() + phrase.slice(1) : phrase;
  for (const [re, to] of SUFFIX) {
    if (re.test(text)) {
      text = text.replace(re, (_, name: string) => to.replace('$1', PERSON_GENITIVE[name] ?? name));
      break;
    }
  }
  for (const [re, to] of WORDS) text = text.replace(re, to);
  return capital ? text.charAt(0).toUpperCase() + text.slice(1) : text;
}

/**
 * «Sicilian Defense: Najdorf Variation» → «Сицилианская защита: вариант Najdorf».
 * Без двоеточия — семейство или вариант сам по себе («Two Knights Defense, Knight Attack»).
 */
export function openingNameRu(name: string): string {
  const index = name.indexOf(':');
  if (index === -1) {
    const [first = '', ...rest] = name.split(',');
    const head = FAMILY[first.trim()] ?? translatePart(first, true);
    return [head, ...rest.map((v) => translatePart(v, false))].join(', ');
  }
  const family = name.slice(0, index).trim();
  const familyRu = FAMILY[family] ?? translatePart(family, true);
  const variations = name
    .slice(index + 1)
    .split(',')
    .map((v) => translatePart(v, false));
  return `${familyRu}: ${variations.join(', ')}`;
}
