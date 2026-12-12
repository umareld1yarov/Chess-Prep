import { Easing, interpolate, useCurrentFrame } from "remotion";
import { C, FPS, clamp, fontFamily } from "./theme";
import { WORDS, type Word } from "./words";

// Субтитры по 2–4 слова: страница — кусок фразы, текущее слово зелёное.
const paginate = (words: Word[]): Word[][] => {
  const pages: Word[][] = [];
  let cur: Word[] = [];
  for (const w of words) {
    const prev = cur[cur.length - 1];
    const long = cur.map((x) => x.text).join(" ").length + w.text.length > 18;
    if (prev && (prev.phrase !== w.phrase || long || /[.,]$/.test(prev.text))) {
      pages.push(cur);
      cur = [];
    }
    cur.push(w);
  }
  pages.push(cur);
  return pages;
};
const PAGES_A = paginate(WORDS);
const cache = new WeakMap<Word[], Word[][]>();

export const Captions: React.FC<{ from: number; to: number; top: number; words?: Word[] }> = ({
  from,
  to,
  top,
  words,
}) => {
  const PAGES = words ? (cache.get(words) ?? cache.set(words, paginate(words)).get(words)!) : PAGES_A;
  const frame = useCurrentFrame();
  const t = frame / FPS;
  if (t < from || t >= to) return null;
  const page = PAGES.find((p, i) => {
    const next = PAGES[i + 1];
    return t >= p[0].start - 0.05 && (!next || t < next[0].start - 0.05);
  });
  if (!page) return null;
  const startF = (page[0].start - 0.05) * FPS;
  const pop = interpolate(frame, [startF, startF + 5], [0.85, 1], {
    ...clamp,
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });

  return (
    <div
      style={{
        position: "absolute",
        top,
        left: 80,
        right: 80,
        display: "flex",
        flexWrap: "wrap",
        justifyContent: "center",
        gap: "0 22px",
        fontFamily,
        fontWeight: 800,
        fontSize: 84,
        lineHeight: 1.12,
        textAlign: "center",
        scale: String(pop),
        textShadow: "0 4px 24px rgba(0,0,0,0.85)",
      }}
    >
      {page.map((w) => {
        const active = t >= w.start - 0.03;
        return (
          <span key={w.start} style={{ color: active ? (t < w.end + 0.08 ? C.felt : C.text) : "rgba(242,241,238,0.35)" }}>
            {w.text.replace(/,$/, "")}
          </span>
        );
      })}
    </div>
  );
};
