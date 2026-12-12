// Строка «С прошлого входа» для ролика Щ: прошлый заход ставим на PREV (только в этом безголовом браузере).
import { open, start, OUT } from "./shot-lib.mjs";

const PREV = process.argv[2] ?? "2026-12-11T00:00:00Z";
const { browser, page } = await start();
await open(page, "/me?chesscom=UmarEld1yarov", "Последняя партия");
await page.evaluate((prev) => {
  for (const k of Object.keys(localStorage)) if (k.startsWith("chess-prep:last-visit:")) localStorage.setItem(k, String(Date.parse(prev)));
  sessionStorage.clear();
}, PREV);
await open(page, "/me?chesscom=UmarEld1yarov", "Последняя партия", /UmarEld1yarov|ivanro19|Lostoyevsky|Serlaci|Cagnus69420Marlsen|n657918|Aksoumy/gi);
await new Promise((r) => setTimeout(r, 2500));
const line = await page.evaluate(() => {
  const el = [...document.querySelectorAll("body *")].find((e) => e.childElementCount === 0 && /С прошлого входа|новых партий|новые партии|новая партия/.test(e.textContent));
  return el ? (el.closest("div,section,p")?.parentElement?.innerText ?? el.textContent) : null;
});
console.log(line);
await page.screenshot({ path: `${OUT}/z2-me.png`, fullPage: true });
await browser.close();
