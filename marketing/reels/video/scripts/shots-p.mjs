// Снимки «Блестящие ходы» для ролика П: вся карточка и каждая строка (жертва + 8 упущенных).
import { open, shotAll, shotEl, start } from "./shot-lib.mjs";

const { browser, page } = await start();
await open(page, "/me?chesscom=UmarEld1yarov&view=brilliant", "Ваши жертвы");
await shotEl(page, "p-card", "Ваши жертвы", "section");
await shotAll(page, "p-item", "Ваши жертвы", "li", 9);
await browser.close();
