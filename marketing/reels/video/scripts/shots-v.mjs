// Снимки для ролика Х «Тильт на весах»: карточка «После поражения» и «Упущенные победы».
import { open, start, OUT } from "./shot-lib.mjs";

const { browser, page } = await start();
await open(page, "/me?chesscom=UmarEld1yarov&view=tilt", "тильт не ваша проблема");
await page.screenshot({ path: `${OUT}/v-tilt.png`, fullPage: true });
await open(page, "/me?chesscom=UmarEld1yarov&view=wins", "Упущенные победы");
await new Promise((r) => setTimeout(r, 1500));
await page.screenshot({ path: `${OUT}/v-wins.png`, fullPage: true });
await browser.close();
