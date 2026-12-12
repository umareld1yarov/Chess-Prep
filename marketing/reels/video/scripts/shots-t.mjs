// Снимок «Переиграть с этого момента» (партия 12 дек., 37…♗g7) для ролика У.
import { open, start, OUT } from "./shot-lib.mjs";

const NICKS = /UmarEld1yarov|ivanro19/gi;
const { browser, page } = await start();
await open(page, "/me/replay?chesscom=UmarEld1yarov&game=4ede1f71-f598-11f1-a85f-ced2b201000f&ply=73", "Сдаться", NICKS);
await new Promise((r) => setTimeout(r, 2000));
await page.screenshot({ path: `${OUT}/t-replay.png`, fullPage: true });
await browser.close();
