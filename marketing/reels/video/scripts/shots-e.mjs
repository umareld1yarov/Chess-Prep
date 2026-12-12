import { open, shotEl, start, OUT } from "./shot-lib.mjs";
const N = "chesscom=UmarEld1yarov";
const { browser, page } = await start();
await open(page, `/openings?${N}`, "Главная привычка");
await page.screenshot({ path: `${OUT}/e-openings.png` });
await open(page, `/train?${N}&habits=1`, "Ход");
await new Promise((r) => setTimeout(r, 6000));
await page.screenshot({ path: `${OUT}/e-train.png` });
await browser.close();
