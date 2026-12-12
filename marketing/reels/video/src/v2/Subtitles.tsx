import { Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { C, fontFamily } from "../theme";
import type { W } from "./time";

// Субтитры только там, где сцена не говорит текстом сама. Страница — 2–4 слова по смыслу;
// слово появляется, когда сказано (без «серых» будущих слов), текущее — зелёное.
// Зона y 1230–1420: выше подписи и кнопок Reels/TikTok, ниже героя сцены.
const ease = Easing.bezier(0.16, 1, 0.3, 1);

export const Subtitles: React.FC<{ pages: W[][]; hold?: number }> = ({ pages, hold = 0.25 }) => {
  const t = useCurrentFrame() / useVideoConfig().fps;
  const page = pages.find((p, i) => {
    const next = pages[i + 1];
    const end = next ? next[0].start - 0.02 : p[p.length - 1].end + hold;
    return t >= p[0].start - 0.04 && t < end;
  });
  if (!page) return null;
  const last = pages[pages.length - 1] === page;
  const out = last ? interpolate(t, [page[page.length - 1].end + hold - 0.15, page[page.length - 1].end + hold], [1, 0]) : 1;

  return (
    <div
      style={{
        position: "absolute",
        left: 70,
        right: 70,
        top: 1250,
        minHeight: 170,
        display: "flex",
        flexWrap: "wrap",
        justifyContent: "center",
        alignContent: "center",
        gap: "4px 20px",
        fontFamily,
        fontWeight: 800,
        fontSize: 78,
        lineHeight: 1.1,
        letterSpacing: -1,
        opacity: Math.max(0, Math.min(1, out)),
        textShadow: "0 3px 0 rgba(0,0,0,0.55), 0 0 30px rgba(0,0,0,0.9)",
      }}
    >
      {page.map((w, i) => {
        const p = interpolate(t, [w.start - 0.04, w.start + 0.1], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: ease,
        });
        const current = t >= w.start - 0.04 && t < w.end;
        return (
          <span
            key={i}
            style={{
              opacity: p,
              scale: String(0.82 + 0.18 * p),
              translate: `0px ${(1 - p) * 18}px`,
              color: current ? C.felt : C.text,
            }}
          >
            {w.text}
          </span>
        );
      })}
    </div>
  );
};
