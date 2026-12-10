/**
 * Ссылка на партию сразу на нужном ходу (после хода `ply`): Lichess — `#N`, Chess.com — `?move=N`
 * (N — сколько полуходов сыграно).
 */
export function moveUrl(m: { url: string; ply: number }): string {
  const n = m.ply + 1;
  if (m.url.startsWith('https://lichess.org/')) return `${m.url}#${n}`;
  if (/^https:\/\/(www\.)?chess\.com\//.test(m.url)) {
    return `${m.url}${m.url.includes('?') ? '&' : '?'}move=${n}`;
  }
  return m.url;
}
