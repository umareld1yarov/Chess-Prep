/** Местная дата «ГГГГ-ММ-ДД»: у игрока «сегодня» — по его часам, а не по UTC. */
export function localDay(date: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
