// Снимок «Тренировка работает?» для ролика Ш.
import { open, start, OUT } from "./shot-lib.mjs";

const { browser, page } = await start();
await open(page, "/me?chesscom=UmarEld1yarov&view=effect", "Пока не ясно");
await page.screenshot({ path: `${OUT}/y-effect.png`, fullPage: true });
await browser.close();
