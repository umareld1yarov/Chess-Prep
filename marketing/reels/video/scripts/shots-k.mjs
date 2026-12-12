// Снимки «Прогресс подробно» для ролика К.
import { open, shotEl, start, OUT } from "./shot-lib.mjs";

const { browser, page } = await start();
await page.setViewport({ width: 560, height: 900, deviceScaleFactor: 3 });
await open(page, "/me?chesscom=UmarEld1yarov&view=progress", "Прогресс: стало ли лучше");
await page.screenshot({ path: `${OUT}/k-progress.png`, fullPage: true });
await shotEl(page, "k-rapid", "Зевков на 100 ходов", "table");
await browser.close();
