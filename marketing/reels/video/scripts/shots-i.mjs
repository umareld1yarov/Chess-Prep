// Снимки «Как вас будут готовить соперники» для ролика И.
import { open, start, OUT } from "./shot-lib.mjs";

const { browser, page } = await start();
await open(page, "/me/scout?chesscom=UmarEld1yarov", "Куда поведут");
await page.screenshot({ path: `${OUT}/i-scout.png`, fullPage: true });
const items = await page.$$("main li");
let i = 0;
for (const el of items.slice(0, 3)) await el.screenshot({ path: `${OUT}/i-fact-${i++}.png` });
console.log("facts", i);
await browser.close();
