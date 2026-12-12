// Снимает экраны Chess Prep для ролика: тёмная тема, ширина телефона, плотность ×3.
// Запуск: node scripts/shots.mjs (нужен запущенный web на :3000)
import puppeteer from "puppeteer-core";
import fs from "fs";

const BASE = "http://localhost:3000";
const NICK = "chesscom=UmarEld1yarov";
const OUT = "public/shots";
fs.mkdirSync(OUT, { recursive: true });

const browser = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe",
  headless: true,
});
const page = await browser.newPage();
await page.setViewport({ width: 400, height: 860, deviceScaleFactor: 4 });
await page.setCookie({ name: "theme", value: "dark", url: BASE });

// Ники соперников и свой ник в кадре не показываем.
const hideNicks = () =>
  page.evaluate(() => {
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const nick = /UmarEld1yarov|Doctor_Doom_2003|Muramis|dundee98|mhamza1|kapibaraCS|toinou-le-magicien/g;
    while (walker.nextNode()) {
      const n = walker.currentNode;
      if (nick.test(n.textContent)) n.textContent = n.textContent.replace(nick, "соперник");
    }
  });

async function open(path, waitText) {
  await page.goto(`${BASE}${path}`, { waitUntil: "networkidle0", timeout: 120000 });
  await page.waitForFunction((t) => document.body.innerText.includes(t), { timeout: 180000 }, waitText);
  await new Promise((r) => setTimeout(r, 1500));
  await hideNicks();
  await page.addStyleTag({ content: "nextjs-portal{display:none!important}" });
}

// Самая большая квадратная доска внутри карточки с текстом `text`.
async function shotBoard(name, text) {
  const box = await page.evaluate((t) => {
    const leaf = [...document.querySelectorAll("body *")].find(
      (e) => e.childElementCount === 0 && e.textContent.includes(t),
    );
    const root = leaf?.closest("section") ?? document.body;
    let best = null;
    for (const e of root.querySelectorAll("*")) {
      const r = e.getBoundingClientRect();
      if (r.width < 200 || Math.abs(r.width - r.height) > 4) continue;
      if (!best || r.width > best.width) best = { x: r.x, y: r.y, width: r.width, height: r.height };
    }
    if (best) best.y += window.scrollY;
    return best;
  }, text);
  if (!box) return console.log(`нет доски: ${name}`);
  await page.screenshot({ path: `${OUT}/${name}.png`, clip: box, captureBeyondViewport: true });
  console.log(`ok: ${name} ${Math.round(box.width)}`);
}

async function shotSection(name, text, selector = "section") {
  const handle = await page.evaluateHandle(
    (t, sel) => {
      const leaf = [...document.querySelectorAll("body *")].find(
        (e) => e.childElementCount === 0 && e.textContent.includes(t),
      );
      return leaf?.closest(sel) ?? null;
    },
    text,
    selector,
  );
  const el = handle.asElement();
  if (!el) return console.log(`нет: ${name}`);
  await el.scrollIntoView();
  await el.screenshot({ path: `${OUT}/${name}.png` });
  console.log(`ok: ${name}`);
}

await open(`/me?${NICK}`, "Партию решила");
await shotSection("last-game", "Партию решила");
await shotBoard("last-game-board", "Партию решила");
await page.screenshot({ path: `${OUT}/me-top.png` });

await open(`/me?${NICK}&view=mistakes`, "Чаще всего вы");
await shotSection("habit", "Чаще всего вы", "section, li, div.grid");
await page.screenshot({ path: `${OUT}/mistakes-full.png`, fullPage: true });

await open(`/train?${NICK}&focus=hanging`, "Найдите ход");
await shotSection("train-task", "Найдите ход");
await shotBoard("train-board", "Найдите ход");
const answer = await page.$$("button");
for (const b of answer) {
  if ((await b.evaluate((e) => e.textContent)) === "Показать ответ") {
    await b.click();
    break;
  }
}
await new Promise((r) => setTimeout(r, 2500));
await shotSection("train-answer", "Ход 25");
await shotBoard("train-answer-board", "Ход 25");

await open(`/train?${NICK}`, "Тренировка");
await page.screenshot({ path: `${OUT}/train-full.png`, fullPage: true });

await browser.close();
