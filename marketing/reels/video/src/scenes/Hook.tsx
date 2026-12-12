import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { C, FPS, clamp, fontFamily } from "../theme";
import { wordsOf } from "../words";

// 0–2,4 с: «Ты проигрываешь не из-за дебютов.» — крупно, слово за словом, на фоне размытой доски.
export const Hook: React.FC = () => {
  const frame = useCurrentFrame();
  const words = wordsOf([0]);
  const lines = [words.slice(0, 2), words.slice(2, 4), words.slice(4)];

  return (
    <AbsoluteFill style={{ backgroundColor: C.bg, overflow: "hidden" }}>
      <Img
        src={staticFile("shots/last-game-board.png")}
        style={{
          position: "absolute",
          width: 1500,
          left: -210,
          top: 210,
          filter: "blur(18px) brightness(0.32)",
          scale: String(interpolate(frame, [0, 72], [1.15, 1.3], clamp)),
          rotate: "-6deg",
        }}
      />
      <AbsoluteFill
        style={{
          justifyContent: "center",
          padding: "0 90px",
          fontFamily,
          fontWeight: 800,
          color: C.text,
          gap: 8,
        }}
      >
        {lines.map((line, i) => (
          <div
            key={i}
            style={{ position: "relative", display: "flex", gap: 28, fontSize: i === 2 ? 150 : 96, lineHeight: 1.05 }}
          >
            {i === 2 ? (
              <div
                style={{
                  position: "absolute",
                  left: -10,
                  top: "52%",
                  height: 16,
                  borderRadius: 8,
                  backgroundColor: C.loss,
                  width: interpolate(frame, [50, 55], [0, 660], {
                    ...clamp,
                    easing: Easing.bezier(0.16, 1, 0.3, 1),
                  }),
                }}
              />
            ) : null}
            {line.map((w) => {
              const f = w.start * FPS - 2;
              return (
                <span
                  key={w.text}
                  style={{
                    color: i === 2 ? C.amber : C.text,
                    opacity: interpolate(frame, [f, f + 4], [0, 1], clamp),
                    translate: interpolate(frame, [f, f + 5], ["0px 40px", "0px 0px"], {
                      ...clamp,
                      easing: Easing.bezier(0.16, 1, 0.3, 1),
                    }),
                  }}
                >
                  {w.text}
                </span>
              );
            })}
          </div>
        ))}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
