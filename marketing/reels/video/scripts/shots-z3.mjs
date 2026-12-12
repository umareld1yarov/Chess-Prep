// Снимки для ролика Ы «Перестроение маршрута»: свой дебют «Сицилианская белыми» и разбор Смит-Морры.
import { open, start, OUT } from "./shot-lib.mjs";

const { browser, page } = await start();
await open(page, "/openings/my?chesscom=UmarEld1yarov&color=white&family=Sicilian+Defense", "Ваша обычная линия");
await page.screenshot({ path: `${OUT}/z3-my.png`, fullPage: true });
await open(page, "/openings/smith-morra?chesscom=UmarEld1yarov", "Смит-Морра");
await new Promise((r) => setTimeout(r, 1500));
await page.screenshot({ path: `${OUT}/z3-guide.png`, fullPage: true });
await browser.close();
