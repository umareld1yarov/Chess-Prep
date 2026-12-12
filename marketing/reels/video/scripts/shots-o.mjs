// Снимки «Проверка перед ходом» для ролика О: шаг угрозы и памятка после ответа.
import { open, start, OUT } from "./shot-lib.mjs";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const { browser, page } = await start();
await open(page, "/train?chesscom=UmarEld1yarov&focus=check", "Чем ответит соперник");
await sleep(2500);
await page.screenshot({ path: `${OUT}/o-check.png`, fullPage: true });
await page.evaluate(() => [...document.querySelectorAll("button")].find((b) => /Не вижу/.test(b.textContent))?.click());
await sleep(2000);
await page.screenshot({ path: `${OUT}/o-fork.png`, fullPage: true });
await browser.close();
