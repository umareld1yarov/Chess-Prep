import { AbsoluteFill } from "remotion";

// Один раз рендерит размытую фигуру для фона (public/blur/p*.png): дальше фон — картинки, без CSS blur в каждом кадре.
export const PIECES = ["♞", "♜", "♝", "♛", "♚"].map((p) => p + "︎");
export const Sprite: React.FC<{ i: number }> = ({ i }) => (
  <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
    <span style={{ fontSize: 500, lineHeight: 1, color: "#202127", filter: "blur(14px)" }}>{PIECES[i]}</span>
  </AbsoluteFill>
);
