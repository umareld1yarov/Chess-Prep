// Камера летит по одному коридору над тёмной доской: станции сцен стоят на z = 0, −2400, … .
// Положение — кривая Эрмита через ключи с касательными по соседям: скорость непрерывна,
// без остановок в ноль на каждом ключе; быстрые участки между станциями — «проезды».
export const STATION = [0, -2400, -4800, -7200, -9600];

export type Cam = { x: number; y: number; z: number; rx: number; ry: number; rz: number };
export type Key = [t: number, x: number, y: number, z: number, rx: number, ry: number, rz: number];

const K: Key[] = [
  [0.0, -90, -40, 420, 0, 6, 0],
  [1.6, 10, 0, 130, 0, -1, 0],
  [2.35, 0, 8, 50, 0, 0, 0],
  [2.72, 0, 0, 0, 0, 0, 0],
  [3.05, 30, -30, -1260, -3, -3, 0],
  [3.45, 0, -10, -1380, 0, 0, 0],
  [3.95, 60, -50, STATION[1] + 300, -5, -4, 0],
  [5.4, -40, -30, STATION[1] + 90, -3, 4, 0],
  [5.86, 0, 0, STATION[1] - 40, 0, 0, 0],
  [6.4, -80, 20, STATION[2] + 380, 0, 6, -3],
  [7.95, 30, 0, STATION[2] + 110, 0, -3, 0],
  [8.46, 0, 0, STATION[2] - 40, 0, 0, 0],
  [9.0, 0, -140, STATION[3] + 430, 10, 0, 0],
  [10.5, 40, -120, STATION[3] + 260, 9, -3, 0],
  [12.3, -20, -50, STATION[3] + 120, 3, 2, 0],
  [12.78, 0, 0, STATION[3] - 40, 0, 0, 0],
  [13.35, 0, -40, STATION[4] + 380, 0, -5, 0],
  [15.1, 0, 0, STATION[4] + 130, 0, 0, 0],
  [16.2, 0, 0, STATION[4] + 120, 0, 0, 0],
];

/** Камера по ключам: кривая Эрмита, скорость непрерывна. */
export function track(K: Key[]) {
  const tangent = (i: number, c: number) => {
    if (i === 0 || i === K.length - 1) return 0;
    const a = K[i - 1];
    const b = K[i + 1];
    return (b[c] - a[c]) / (b[0] - a[0]);
  };
  return (t: number): Cam => {
    let i = K.findIndex((k, j) => j === K.length - 1 || (t >= k[0] && t < K[j + 1][0]));
    if (t < K[0][0]) i = 0;
    if (i === K.length - 1) i = K.length - 2;
    const a = K[i];
    const b = K[i + 1];
    const h = b[0] - a[0];
    const s = Math.min(1, Math.max(0, (t - a[0]) / h));
    const h00 = 2 * s ** 3 - 3 * s ** 2 + 1;
    const h10 = s ** 3 - 2 * s ** 2 + s;
    const h01 = -2 * s ** 3 + 3 * s ** 2;
    const h11 = s ** 3 - s ** 2;
    const ch = (c: number) => h00 * a[c] + h10 * h * tangent(i, c) + h01 * b[c] + h11 * h * tangent(i + 1, c);
    return { x: ch(1), y: ch(2), z: ch(3), rx: ch(4), ry: ch(5), rz: ch(6) };
  };
}

/** Скорость камеры по z, пикселей мира в секунду — для смаза движения. */
export const speedOf = (cam: (t: number) => Cam) => (t: number) => Math.abs(cam(t + 1 / 120).z - cam(t - 1 / 120).z) * 60;

export const camAt = track(K);
export const camSpeed = speedOf(camAt);
