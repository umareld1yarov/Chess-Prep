import fs from "fs";
import { open, start, OUT } from "./shot-lib.mjs";
const N = "chesscom=UmarEld1yarov";
const { browser, page } = await start();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const grab = () => page.evaluate(() => {
  const pieces = [...document.querySelectorAll("[id*='-piece-']")].map((e) => e.id.split("-piece-")[1]);
  const head = [...document.querySelectorAll("body *")].find((e) => e.childElementCount === 0 && /^Ход \d+ ·/.test(e.textContent))?.textContent ?? "";
  return { pieces, head };
});
const clickText = (re) => page.evaluate((src) => {
  const b = [...document.querySelectorAll("button, a")].find((x) => new RegExp(src).test(x.textContent.trim()));
  if (b) b.click();
  return b?.textContent.trim() ?? null;
}, re);
await open(page, `/train?${N}`, "Показать ответ");
await sleep(3000);
await page.screenshot({ path: `${OUT}/zh-train.png` });
const list = [];
for (let i = 0; i < 12; i++) {
  list.push(await grab());
  const a = await clickText("^Показать ответ$");
  await sleep(2500);
  if (i === 0) await page.screenshot({ path: `${OUT}/zh-answer.png` });
  const n = await clickText("^(Дальше|Следующая|Следующая позиция|Далее)");
  console.log(i, a, n, list[i].head);
  if (!n) break;
  await sleep(2500);
}
fs.writeFileSync("src/zh/positions.json", JSON.stringify(list));
await browser.close();
