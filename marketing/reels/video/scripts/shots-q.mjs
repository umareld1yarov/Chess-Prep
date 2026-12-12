// Снимок «Сыграть против себя» (партия целиком, рапид, вы белыми) для ролика Р.
import { open, start, OUT } from "./shot-lib.mjs";

const { browser, page } = await start();
await open(page, "/vs/drill?chesscom=UmarEld1yarov&self=1&tc=rapid&color=white&mode=game", "Ваш ход");
await new Promise((r) => setTimeout(r, 2000));
await page.screenshot({ path: `${OUT}/q-game.png`, fullPage: true });
await browser.close();
