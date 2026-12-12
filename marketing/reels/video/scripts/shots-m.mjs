// Снимки «Игра со временем» и тренировки «Цейтнот» для ролика М.
import { open, shotEl, start, OUT } from "./shot-lib.mjs";

const { browser, page } = await start();
await open(page, "/me?chesscom=UmarEld1yarov&view=time", "Игра со временем");
await page.screenshot({ path: `${OUT}/m-time.png`, fullPage: true });
await shotEl(page, "m-rapid", "В цейтнот попадали в 10 из 66", "section");
await open(page, "/train?chesscom=UmarEld1yarov&focus=time", "Показать ответ");
await new Promise((r) => setTimeout(r, 3000));
await page.screenshot({ path: `${OUT}/m-train.png` });
await browser.close();
