import { interpolate, spring, useCurrentFrame } from "remotion";
import { C, fontFamily } from "../theme";
import { KLine, KWord } from "../v2/Kinetic";
import { FPS2 } from "../v2/time";
import { Obj } from "../v2/World";
import { ST } from "./camera";
import { King } from "./Intro";
import { VOICE_END_G, ph, wAt } from "./time";

// Станция 5 «Сыграй с его двойником — заранее.»: его король раздваивается, зелёный двойник выходит вперёд;
// три метки — что двойник берёт из его партий. Станция 6 «Chess Prep. Обыграй друга.»: логотип,
// белый король остаётся, чёрный падает; «Ссылка в профиле».
export const SPLIT = wAt(4, 3);
export const EARLY = wAt(5);
export const LOGO = wAt(6) - 0.1;
export const BEAT = wAt(7, 1);
export const CTA = VOICE_END_G + 0.05;
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const CELLS = [C.felt, "#e9dcc0", "#b58c62", C.amber];
const TAGS = ["его дебюты", "его время", "его ошибки"];

export const Twin: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / FPS2;
  const split = spring({ frame: frame - SPLIT * FPS2, fps: FPS2, config: { damping: 14, stiffness: 120 } });
  const early = spring({ frame: frame - (EARLY - 0.08) * FPS2, fps: FPS2, config: { damping: 9, stiffness: 200 } });
  const fall = interpolate(t, [BEAT, BEAT + 0.45], [0, 1], { ...clamp, easing: (x) => x * x });
  const bounce = t > BEAT + 0.45 ? Math.exp(-(t - BEAT - 0.45) * 8) * Math.sin((t - BEAT - 0.45) * 30) * 4 : 0;
  const cta = spring({ frame: frame - CTA * FPS2, fps: FPS2, config: { damping: 14, stiffness: 160 } });
  const p4 = ph(4);

  return (
    <>
      <Obj z={ST[4]} y={-590} fog={false}>
        <KLine words={p4.slice(0, 3)} size={104} />
      </Obj>
      <Obj z={ST[4]} y={-465} fog={false}>
        <KLine words={p4.slice(3)} size={104} color={() => C.felt} />
      </Obj>
      <Obj z={ST[4]} x={-split * 230} y={40} fog={false}>
        <King color="b" size={440} style={{ opacity: 1 - split * 0.55 }} />
      </Obj>
      <Obj z={ST[4] + split * 120} x={split * 200} y={40} fog={false}>
        <King
          color="b"
          size={440}
          style={{
            opacity: t >= SPLIT ? 0.95 : 0,
            filter: `drop-shadow(0 0 40px rgba(79,174,132,0.9)) drop-shadow(0 0 4px ${C.felt})`,
          }}
        />
      </Obj>
      <Obj z={ST[4]} y={340} fog={false}>
        <div style={{ display: "flex", gap: 18 }}>
          {TAGS.map((tag, i) => {
            const at = SPLIT + 0.3 + i * 0.13;
            const p = interpolate(t, [at, at + 0.18], [0, 1], clamp);
            return (
              <div key={tag} style={{ fontFamily, fontSize: 44, fontWeight: 700, color: C.felt, padding: "14px 28px", borderRadius: 999, border: `2px solid ${C.felt}`, backgroundColor: "rgba(79,174,132,0.12)", opacity: p, translate: `0px ${(1 - p) * 26}px` }}>
                {tag}
              </div>
            );
          })}
        </div>
      </Obj>
      <Obj z={ST[4] + 200 + (1 - early) * 700} y={520} fog={false} dof={0}>
        <div style={{ opacity: t >= EARLY - 0.08 ? 1 : 0 }}>
          <KWord w={ph(5)[0]} size={150} color={C.amber} lead={0.1} />
        </div>
      </Obj>

      <Obj z={ST[5]} y={-560} fog={false}>
        <div style={{ display: "flex", alignItems: "center", gap: 30 }}>
          <div style={{ display: "grid", gridTemplateColumns: "64px 64px" }}>
            {CELLS.map((c, i) => {
              const p = spring({ frame: frame - (LOGO + i * 0.06) * FPS2, fps: FPS2, config: { damping: 12, stiffness: 170 } });
              return (
                <div
                  key={c}
                  style={{
                    width: 64,
                    height: 64,
                    backgroundColor: c,
                    borderRadius: ["20px 0 0 0", "0 20px 0 0", "0 0 0 20px", "0 0 20px 0"][i],
                    translate: `${(i % 2 ? 1 : -1) * (1 - p) * 280}px ${(i < 2 ? -1 : 1) * (1 - p) * 280}px`,
                    rotate: `${(1 - p) * 180}deg`,
                    opacity: t >= LOGO + i * 0.06 ? 1 : 0,
                  }}
                />
              );
            })}
          </div>
          <KLine words={ph(6)} size={104} gap={0.22} />
        </div>
      </Obj>
      <Obj z={ST[5]} y={-270} fog={false}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
          <KWord w={ph(7)[0]} size={170} />
          <KWord w={ph(7)[1]} size={170} color={C.felt} />
        </div>
      </Obj>
      <Obj z={ST[5]} x={-150} y={290} fog={false}>
        <King color="w" size={300} />
      </Obj>
      <Obj z={ST[5]} x={150} y={290} fog={false}>
        <King color="b" size={300} style={{ transformOrigin: "75% 92%", rotate: `${fall * 82 + bounce}deg`, opacity: t >= LOGO ? 1 : 0 }} />
      </Obj>
      <Obj z={ST[5]} y={560} fog={false}>
        <div style={{ padding: "28px 60px", borderRadius: 999, backgroundColor: C.felt, color: "#0e1a14", fontFamily, fontSize: 58, fontWeight: 800, opacity: t >= CTA ? 1 : 0, scale: String(0.6 + 0.4 * cta) }}>
          Ссылка в профиле
        </div>
      </Obj>
    </>
  );
};
