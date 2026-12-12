// Снимки разбора «Итальянская партия» и списка дебютов для ролика Л.
import { open, shotEl, start, OUT } from "./shot-lib.mjs";

const { browser, page } = await start();
await open(page, "/openings/italian?chesscom=UmarEld1yarov", "Главные идеи");
await page.screenshot({ path: `${OUT}/l-italian.png`, fullPage: true });
await shotEl(page, "l-trap", "Не берите пешку e5 после", "article, li, section > div");
await open(page, "/openings?chesscom=UmarEld1yarov", "Изучить новый дебют");
await page.screenshot({ path: `${OUT}/l-openings.png`, fullPage: true });
await browser.close();
