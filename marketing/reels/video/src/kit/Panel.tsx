import { Img, staticFile } from "remotion";
import { C } from "../theme";

/** Экран приложения (снимок) карточкой: обрезка сверху `top`, скругление, тень. */
export const Panel: React.FC<{ src: string; w: number; h: number; top?: number; style?: React.CSSProperties; children?: React.ReactNode }> = ({ src, w, h, top = 0, style, children }) => (
  <div style={{ position: "relative", width: w, height: h, overflow: "hidden", borderRadius: 36, border: `2px solid ${C.line}`, boxShadow: "0 60px 120px rgba(0,0,0,0.75)", background: C.bg, ...style }}>
    <Img src={staticFile(src)} style={{ width: w, marginTop: -top, display: "block" }} />
    {children}
  </div>
);

export const Logo: React.FC<{ size?: number }> = ({ size = 48 }) => {
  const cells = [C.felt, "#e9dcc0", "#b58c62", C.amber];
  const r = size * 0.3;
  return (
    <div style={{ display: "grid", gridTemplateColumns: `${size}px ${size}px` }}>
      {cells.map((c, i) => (
        <div key={c} style={{ width: size, height: size, background: c, borderRadius: [`${r}px 0 0 0`, `0 ${r}px 0 0`, `0 0 0 ${r}px`, `0 0 ${r}px 0`][i] }} />
      ))}
    </div>
  );
};
