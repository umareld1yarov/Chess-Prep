import { interpolate, spring, useCurrentFrame } from "remotion";
import { C, fontFamily } from "../theme";
import { STATION } from "./camera";
import { KLine, KWord } from "./Kinetic";
import { FPS2, VOICE_END, at, atWord, phrase } from "./time";
import { Obj } from "./World";

// Станция 5. «Chess Prep. Цель — 1500.» Логотип из четырёх клеток собирается вращением,
// название — по буквам на слове. Полоса цели заполняется от 1312 к 1500; 1500 бьёт на слове.
const Z = STATION[4];
const LOGO = at(7) - 0.1;
const GOAL = at(8);
const TARGET = atWord(9, 0);
const CTA = VOICE_END - 0.2;
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const CELLS = [C.felt, "#e9dcc0", "#b58c62", C.amber];

export const S5Goal: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / FPS2;
  const fill = interpolate(t, [GOAL + 0.1, TARGET + 0.25], [0, 1], { ...clamp, easing: (x) => 1 - (1 - x) ** 3 });
  const hit = spring({ frame: frame - TARGET * FPS2, fps: FPS2, config: { damping: 9, stiffness: 190 } });
  const cta = spring({ frame: frame - CTA * FPS2, fps: FPS2, config: { damping: 14, stiffness: 160 } });

  return (
    <>
      <Obj z={Z} y={-470} fog={false}>
        <div style={{ display: "flex", alignItems: "center", gap: 34 }}>
          <div style={{ display: "grid", gridTemplateColumns: "72px 72px", gap: 0 }}>
            {CELLS.map((c, i) => {
              const p = spring({ frame: frame - (LOGO + i * 0.06) * FPS2, fps: FPS2, config: { damping: 12, stiffness: 170 } });
              return (
                <div
                  key={c}
                  style={{
                    width: 72,
                    height: 72,
                    backgroundColor: c,
                    borderRadius: [`22px 0 0 0`, `0 22px 0 0`, `0 0 0 22px`, `0 0 22px 0`][i],
                    translate: `${(i % 2 ? 1 : -1) * (1 - p) * 300}px ${(i < 2 ? -1 : 1) * (1 - p) * 300}px`,
                    rotate: `${(1 - p) * 180}deg`,
                    opacity: t >= LOGO + i * 0.06 ? 1 : 0,
                  }}
                />
              );
            })}
          </div>
          <KLine words={phrase(7)} size={116} gap={0.22} />
        </div>
      </Obj>

      <Obj z={Z} y={-150} fog={false}>
        <div style={{ width: 860 }}>
          <KLine words={phrase(8)} size={70} color={() => C.muted} />
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginTop: 24 }}>
            <span style={{ fontFamily, fontSize: 72, fontWeight: 800, color: C.muted, opacity: interpolate(t, [GOAL, GOAL + 0.2], [0, 1], clamp) }}>1312</span>
            <span style={{ display: "inline-block", scale: String(1 + (1 - hit) * 0.25), transformOrigin: "right bottom" }}>
              <KWord w={phrase(9)[0]} size={210} color={C.felt} />
            </span>
          </div>
          <div style={{ marginTop: 26, height: 30, borderRadius: 15, backgroundColor: C.line, overflow: "hidden", opacity: interpolate(t, [GOAL, GOAL + 0.2], [0, 1], clamp) }}>
            <div style={{ width: `${fill * 100}%`, height: "100%", borderRadius: 15, backgroundColor: C.felt, boxShadow: `0 0 30px ${C.felt}` }} />
          </div>
        </div>
      </Obj>

      <Obj z={Z} y={330} fog={false}>
        <div
          style={{
            padding: "30px 64px",
            borderRadius: 999,
            backgroundColor: C.felt,
            color: "#0e1a14",
            fontFamily,
            fontSize: 60,
            fontWeight: 800,
            opacity: t >= CTA ? 1 : 0,
            scale: String(0.6 + 0.4 * cta),
          }}
        >
          Ссылка в профиле
        </div>
      </Obj>
    </>
  );
};
