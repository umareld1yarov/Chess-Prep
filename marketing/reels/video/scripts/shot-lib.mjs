// Общие функции съёмки экранов Chess Prep: тёмная тема, телефон 400×860 ×4, ники скрыты.
import puppeteer from "puppeteer-core";
import fs from "fs";

export const BASE = "http://localhost:3000";
export const OUT = "public/shots";
fs.mkdirSync(OUT, { recursive: true });

export async function start() {
  const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true });
  const page = await browser.newPage();
  await page.setViewport({ width: 400, height: 860, deviceScaleFactor: 4 });
  await page.setCookie({ name: "theme", value: "dark", url: BASE });
  return { browser, page };
}

export async function open(page, path, waitText, nicks = /UmarEld1yarov|choro_24|jaaklees|kapibaraCS/gi) {
  await page.goto(`${BASE}${path}`, { waitUntil: "networkidle0", timeout: 180000 });
  await page.waitForFunction((t) => document.body.innerText.includes(t), { timeout: 240000 }, waitText);
  await new Promise((r) => setTimeout(r, 2000));
  await page.evaluate((src, flags) => {
    const re = new RegExp(src, flags);
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (w.nextNode()) if (re.test(w.currentNode.textContent)) w.currentNode.textContent = w.currentNode.textContent.replace(re, "соперник");
  }, nicks.source, nicks.flags);
  await page.addStyleTag({ content: "nextjs-portal{display:none!important}" });
  // Липкие и фиксированные панели не должны перекрывать снимки элементов.
  await page.evaluate(() => {
    for (const e of document.querySelectorAll("body *")) {
      const p = getComputedStyle(e).position;
      if (p === "sticky" || p === "fixed") e.style.position = "static";
    }
  });
}

/** Снимки элементов sel внутри блока с текстом text: name-0.png, name-1.png… */
export async function shotAll(page, name, text, sel, max = 8) {
  const handles = await page.evaluateHandle((t, s) => {
    const leaf = [...document.querySelectorAll("body *")].find((e) => e.childElementCount === 0 && e.textContent.includes(t));
    const root = leaf?.closest("section") ?? document.body;
    return [...root.querySelectorAll(s)];
  }, text, sel);
  const props = await handles.getProperties();
  let i = 0;
  for (const p of props.values()) {
    const el = p.asElement();
    if (!el || i >= max) continue;
    await el.scrollIntoView();
    await el.screenshot({ path: `${OUT}/${name}-${i}.png` });
    i++;
  }
  console.log(`ok: ${name} ×${i}`);
}

/** Снимок ближайшего предка `sel` у листа с текстом `text`. */
export async function shotEl(page, name, text, sel = "section") {
  const h = await page.evaluateHandle((t, s) => {
    const leaf = [...document.querySelectorAll("body *")].find((e) => e.childElementCount === 0 && e.textContent.includes(t));
    return leaf?.closest(s) ?? null;
  }, text, sel);
  const el = h.asElement();
  if (!el) return console.log(`нет: ${name}`);
  await el.scrollIntoView();
  await el.screenshot({ path: `${OUT}/${name}.png` });
  console.log(`ok: ${name}`);
}
