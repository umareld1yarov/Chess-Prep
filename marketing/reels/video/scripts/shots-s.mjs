// Снимок «Что хочет соперник?» для ролика Т: угроза показана.
import { open, start, OUT } from "./shot-lib.mjs";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const { browser, page } = await start();
await open(page, "/train?chesscom=UmarEld1yarov&focus=idea", "Что он угрожает");
await sleep(2000);
await page.evaluate(() => [...document.querySelectorAll("button")].find((b) => /Не вижу/.test(b.textContent))?.click());
await sleep(2000);
await page.screenshot({ path: `${OUT}/s-idea.png`, fullPage: true });
await browser.close();
