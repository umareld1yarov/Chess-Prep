// Снимки «Подготовка к партии» для ролика Н (ники скрыты shot-lib).
import { open, shotEl, start, OUT } from "./shot-lib.mjs";

const Q = "chesscom=choro_24&me_chesscom=UmarEld1yarov";
const { browser, page } = await start();
await open(page, `/vs?${Q}`, "План на партию");
await shotEl(page, "n-plan", "1. План на партию", "section");
await shotEl(page, "n-train", "2. Потренируйтесь против него", "section");
await open(page, `/vs/punish?${Q}`, "Показать ответ");
await new Promise((r) => setTimeout(r, 3000));
await page.screenshot({ path: `${OUT}/n-punish.png` });
await browser.close();
