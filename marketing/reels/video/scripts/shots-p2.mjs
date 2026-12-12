// Снимок тренировки «Жертвы» для ролика П.
import { open, start, OUT } from "./shot-lib.mjs";

const { browser, page } = await start();
await open(page, "/train?chesscom=UmarEld1yarov&focus=sacrifice", "Показать ответ");
await new Promise((r) => setTimeout(r, 2500));
await page.screenshot({ path: `${OUT}/p-train.png` });
await browser.close();
