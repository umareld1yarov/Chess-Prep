import { loadFont } from "@remotion/google-fonts/Inter";

export const { fontFamily } = loadFont("normal", {
  weights: ["500", "600", "700", "800"],
  subsets: ["latin", "cyrillic"],
});

// Графитовая тема Chess Prep: один акцент (зелёный), красный — только ошибки, латунь — подсказки.
export const C = {
  bg: "#121316",
  sheet: "#1b1c20",
  line: "#2c2d33",
  text: "#f2f1ee",
  muted: "#9b9a96",
  felt: "#4fae84",
  loss: "#e5534b",
  amber: "#e8c37a",
};

export const FPS = 30;
export const WIDTH = 1080;
export const HEIGHT = 1920;
export const DURATION = 405; // 13,5 с: озвучка 12,9 с + финальный кадр

export const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
