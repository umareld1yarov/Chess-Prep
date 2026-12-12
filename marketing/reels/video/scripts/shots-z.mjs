import fs from "fs";
import { open, start, OUT } from "./shot-lib.mjs";
const N = "chesscom=UmarEld1yarov";
const { browser, page } = await start();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const grab = () => page.evaluate(() => {
  const pieces = [...document.querySelectorAll("[id*='-piece-']")].map((e) => e.id.split("-piece-")[1]);
  const card = [...document.querySelectorAll("body *")].find((e) => e.childElementCount === 0 && /^Ход \d+ ·/.test(e.textContent));
  const text = card?.parentElement?.parentElement?.innerText ?? "";
  return { pieces, text };
});
const clickText = (re) => page.evaluate((src) => {
  const b = [...document.querySelectorAll("button, a")].find((x) => new RegExp(src).test(x.textContent.trim()));
  if (b) b.click();
  return b?.textContent.trim() ?? null;
}, re);
await open(page, `/train?${N}&focus=gift`, "Показать ответ");
await sleep(2500);
const out = [];
for (let i = 0; i < 6; i++) {
  const g = await grab();
  await page.screenshot({ path: `${OUT}/z-gift-${i}.png` });
  await clickText("^Показать ответ$");
  await sleep(2500);
  await page.screenshot({ path: `${OUT}/z-gift-${i}-ans.png` });
  g.answer = (await grab()).text;
  out.push(g);
  console.log(i, JSON.stringify(g.text.slice(0, 160)), "|", JSON.stringify(g.answer.slice(0, 300)));
  if (!(await clickText("^Следующая позиция"))) break;
  await sleep(2500);
}
fs.writeFileSync("src/z/gifts.json", JSON.stringify(out));
await open(page, `/me/week?${N}`, "Наказали его ошибок");
await page.screenshot({ path: `${OUT}/z-week.png`, fullPage: true });
await browser.close();
