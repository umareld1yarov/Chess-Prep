// Снимки «Итоги недели» для ролика С: шапка недели и план.
import { open, shotEl, start } from "./shot-lib.mjs";

const { browser, page } = await start();
await open(page, "/me/week?chesscom=UmarEld1yarov", "Самые дорогие ошибки недели");
await shotEl(page, "r-plan", "Не оставлять фигуры без защиты", "section");
await shotEl(page, "r-best", "Лучшее и упущенное", "section");
await browser.close();
