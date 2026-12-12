import { createContext, useContext } from "react";
import { AbsoluteFill, Img, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { C } from "../theme";
import { type Cam, camAt, STATION } from "./camera";

// 3D-сцена на CSS: сцена с перспективой, мир двигается обратно камере.
// Obj ставит слой в точку мира; глубина резкости и «туман» считаются по расстоянию до камеры.
export const FLOOR_Y = 700;
const CamCtx = createContext<Cam>(camAt(0));
export const useCam = () => useContext(CamCtx);

export const Stage: React.FC<{ children: React.ReactNode; camera?: (t: number) => Cam }> = ({ children, camera = camAt }) => {
  const t = useCurrentFrame() / useVideoConfig().fps;
  const cam = camera(t);
  return (
    <AbsoluteFill style={{ backgroundColor: C.bg, perspective: 1100, perspectiveOrigin: "50% 46%", overflow: "hidden" }}>
      <CamCtx.Provider value={cam}>
        <div
          style={{
            position: "absolute",
            inset: 0,
            transformStyle: "preserve-3d",
            transform: `rotateX(${cam.rx}deg) rotateY(${cam.ry}deg) rotateZ(${cam.rz}deg) translate3d(${-cam.x}px, ${-cam.y}px, ${-cam.z}px)`,
          }}
        >
          {children}
        </div>
      </CamCtx.Provider>
    </AbsoluteFill>
  );
};

/** Слой в мире. dof — сила размытия вне фокуса (0 — всегда резкий). */
export const Obj: React.FC<{
  x?: number;
  y?: number;
  z: number;
  rx?: number;
  ry?: number;
  rz?: number;
  dof?: number;
  fog?: boolean;
  children: React.ReactNode;
  style?: React.CSSProperties;
}> = ({ x = 0, y = 0, z, rx = 0, ry = 0, rz = 0, dof = 1, fog = true, children, style }) => {
  const cam = useCam();
  const ahead = cam.z - z; // > 0 — объект впереди камеры
  // Фокус — на расстоянии, где камера стоит у станции (~150): ближе и дальше — размытие.
  const blur = Math.min(16, (Math.max(0, Math.abs(ahead - 150) - 60) / 220) * dof);
  const far = fog ? Math.max(0, Math.min(1, (3000 - ahead) / 1200)) : Math.max(0, Math.min(1, (1900 - ahead) / 400));
  const fade = far * Math.max(0, Math.min(1, (ahead + 700) / 400));
  if (fade <= 0) return null;
  return (
    <div
      style={{
        position: "absolute",
        left: "50%",
        top: "50%",
        transform: `translate3d(${x}px, ${y}px, ${z}px) rotateX(${rx}deg) rotateY(${ry}deg) rotateZ(${rz}deg) translate(-50%, -50%)`,
        whiteSpace: "nowrap",
        filter: blur > 0.4 ? `blur(${blur.toFixed(1)}px)` : undefined,
        opacity: fade,
        ...style,
      }}
    >
      {children}
    </div>
  );
};

/** Пол-доска вдоль всего коридора, тает вдали. */
export const Floor: React.FC = () => {
  const cam = useCam();
  const near = cam.z + 900;
  const len = 4200;
  return (
    <div
      style={{
        position: "absolute",
        left: "50%",
        top: "50%",
        width: 5200,
        height: len,
        transformOrigin: "50% 0%",
        transform: `translate3d(-50%, ${FLOOR_Y}px, ${near}px) rotateX(-90deg)`,
        background: `repeating-conic-gradient(#1d1e23 0 25%, #141518 0 50%) ${-cam.x}px ${-near}px / 400px 400px`,
        WebkitMaskImage: "linear-gradient(to bottom, rgba(0,0,0,0.9) 0%, rgba(0,0,0,0.55) 45%, transparent 100%)",
      }}
    />
  );
};

const PIECES = ["♞", "♜", "♝", "♛", "♚"].map((p) => p + "\uFE0E");
const rand = (i: number) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/** Фигуры по сторонам коридора: задний план для параллакса, всегда вне фокуса. */
export const Backdrop: React.FC<{ count?: number; from?: number }> = ({ count = 26, from = STATION[0] + 600 }) => (
  <>
    {Array.from({ length: count }, (_, i) => {
      const side = i % 2 ? 1 : -1;
      const z = from - i * 420 - rand(i) * 200;
      return (
        <Obj key={i} x={side * (650 + rand(i + 9) * 700)} y={-650 + rand(i + 3) * 1150} z={z} dof={2.4}>
          <span style={{ fontSize: 480 + rand(i + 5) * 420, color: "#202127", lineHeight: 1 }}>
            {PIECES[Math.floor(rand(i + 1) * PIECES.length)]}
          </span>
        </Obj>
      );
    })}
  </>
);

/** Тот же фон из заранее размытых картинок (public/blur): дешевле, чем CSS blur в каждом кадре. */
export const BackdropSprites: React.FC<{ count?: number; from?: number }> = ({ count = 30, from = 600 }) => (
  <>
    {Array.from({ length: count }, (_, i) => {
      const side = i % 2 ? 1 : -1;
      const z = from - i * 420 - rand(i) * 200;
      const size = 560 + rand(i + 5) * 480;
      return (
        <Obj key={i} x={side * (650 + rand(i + 9) * 700)} y={-650 + rand(i + 3) * 1150} z={z} dof={0}>
          <Img src={staticFile(`blur/p${Math.floor(rand(i + 1) * 5)}.png`)} style={{ width: size, height: size }} />
        </Obj>
      );
    })}
  </>
);
