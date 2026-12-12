// Снимки для ролика Ч «Введи ник»: пустая «Моя игра» с полем ника и «Все ошибки».
import { open, start, OUT } from "./shot-lib.mjs";

const { browser, page } = await start();
await open(page, "/me?chesscom=UmarEld1yarov&view=mistakes", "Чаще всего вы");
await page.screenshot({ path: `${OUT}/x-mistakes.png`, fullPage: true });
await open(page, "/me", "Chess.com");
await new Promise((r) => setTimeout(r, 1000));
await page.screenshot({ path: `${OUT}/x-empty.png`, fullPage: true });
await browser.close();
