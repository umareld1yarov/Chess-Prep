// Снимки для ролика Ц «Подсказка в две ступени»: задача «Фигуры без защиты» до и после подсказок.
import { open, shotEl, start } from "./shot-lib.mjs";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const click = (page, re) => page.evaluate((s) => [...document.querySelectorAll("button")].find((b) => new RegExp(s).test(b.textContent.trim()))?.click(), re);
const { browser, page } = await start();
await open(page, "/train?chesscom=UmarEld1yarov&focus=hanging", "Позиция 1 из");
await sleep(2000);
await shotEl(page, "w-0", "Позиция 1 из");
await click(page, "^Подсказка$");
await sleep(1200);
await shotEl(page, "w-1", "Позиция 1 из");
await click(page, "Какой фигурой");
await sleep(1200);
await shotEl(page, "w-2", "Позиция 1 из");
await browser.close();
