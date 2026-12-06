/**
 * Нормализует название дебюта из разных источников.
 * Chess.com отдаёт слаг из ECOUrl ("Sicilian-Defense-Najdorf-Variation-6.Be3"),
 * Lichess — читаемое имя ("Sicilian Defense: Najdorf Variation").
 */
export function normalizeOpeningName(raw: string): string {
  let name = raw.trim();
  const slug = name.match(/chess\.com\/openings\/([^?#]+)/i);
  if (slug?.[1]) name = slug[1];
  if (!name.includes(' ') && name.includes('-')) {
    // Слаг: отрезаем хвост с ходами ("...-6.Be3", "...-3...Nf6") и заменяем дефисы.
    name = name.replace(/-\d+\..*$/, '').replace(/-/g, ' ');
  }
  return name.replace(/\s+/g, ' ').trim();
}

const FAMILY_END = /^(.*?\b(?:Defense|Defence|Game|Opening|Gambit|Attack|System))\b/;

/**
 * Семейство дебюта: "Sicilian Defense: Najdorf Variation" → "Sicilian Defense".
 * У имён без двоеточия (слаги Chess.com) семейство заканчивается на Defense / Game / Opening / ….
 */
export function openingFamily(name: string): string {
  const normalized = normalizeOpeningName(name);
  const [beforeColon = normalized] = normalized.split(':');
  if (normalized.includes(':')) return beforeColon.trim();
  return normalized.match(FAMILY_END)?.[1] ?? normalized;
}

/**
 * Ключ для сравнения семейств между платформами: без регистра, апострофов, дефисов
 * и хвостовых "Opening" / "Game" ("Queen's Pawn Game" и "Queens Pawn Opening" совпадут).
 */
export function openingFamilyKey(family: string): string {
  return family
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/-/g, ' ')
    .replace(/\s+(opening|game)$/, '')
    .replace(/\s+/g, ' ')
    .trim();
}
