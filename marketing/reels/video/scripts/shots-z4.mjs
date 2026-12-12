// Карточка «Спешка» из «Итогов недели» для ролика Э.
import { open, start, shotEl } from "./shot-lib.mjs";

const { browser, page } = await start();
await open(page, "/me/week?chesscom=UmarEld1yarov", "Спешка", /UmarEld1yarov|JaakLees|ivanro19|skrudg70/gi);
await new Promise((r) => setTimeout(r, 1500));
await shotEl(page, "z4-rush", "Спешка — не ваша проблема");
await browser.close();
