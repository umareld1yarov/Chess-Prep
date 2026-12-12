// Снимки для ролика Ф: «Последняя партия» с выводом «Проиграли выигранную…» и тренировка этой партии.
import { open, shotEl, start, OUT } from "./shot-lib.mjs";

const NICKS = /UmarEld1yarov|Lostoyevsky/gi;
const G = "d556ac79-f572-11f1-a5d8-29eaa301000f";
const { browser, page } = await start();
await open(page, `/me?chesscom=UmarEld1yarov&game=${G}#last-game`, "Проиграли выигранную", NICKS);
await shotEl(page, "u-last", "Проиграли выигранную");
await open(page, `/train?chesscom=UmarEld1yarov&game=${G}`, "Ход ", NICKS);
await new Promise((r) => setTimeout(r, 2500));
await page.screenshot({ path: `${OUT}/u-train.png`, fullPage: true });
await browser.close();
