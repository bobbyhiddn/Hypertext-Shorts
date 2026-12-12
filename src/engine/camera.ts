/**
 * The camera. One continuous move per short, written as keyframes in seconds.
 * World units are CSS pixels; +y is down, the camera looks toward -z.
 * HTML type lives in a CSS 3D world (see Stage.tsx); stars, floor and sun are drawn
 * in SVG with project() below, using the same math, so everything shares one camera.
 */
import { Easing } from "remotion";

export type Cam = { x: number; y: number; z: number; rx: number; ry: number; rz: number };
export type EaseName = "inOut" | "in" | "out" | "linear" | "expoIn" | "expoOut" | "backOut" | "soft";
export type Key = { t: number; ease?: EaseName } & Partial<Cam>;

export const W = 1080, H = 1920;
export const P = 1100;          // focal length (CSS perspective)
export const OY = 1000;         // screen y of the optical axis: the horizon when the camera is level
export const OX = W / 2;

const EASE: Record<EaseName, (x: number) => number> = {
  inOut: Easing.inOut(Easing.cubic),
  in: Easing.in(Easing.cubic),
  out: Easing.out(Easing.cubic),
  linear: (x) => x,
  expoIn: Easing.in(Easing.exp),
  expoOut: Easing.out(Easing.exp),
  backOut: Easing.out(Easing.back(1.4)),
  soft: Easing.inOut(Easing.sin),
};

const FIELDS: (keyof Cam)[] = ["x", "y", "z", "rx", "ry", "rz"];

/** Fill every key's missing fields from the key before it, and sort by time. */
export function resolveKeys(keys: Key[]): (Cam & { t: number; ease: EaseName })[] {
  const sorted = [...keys].sort((a, b) => a.t - b.t);
  let prev: Cam = { x: 0, y: 0, z: P, rx: 0, ry: 0, rz: 0 };
  return sorted.map((k) => {
    const c = { ...prev };
    for (const f of FIELDS) if (k[f] !== undefined) c[f] = k[f] as number;
    prev = c;
    return { ...c, t: k.t, ease: k.ease ?? "inOut" };
  });
}

/** Camera at time t: each field eases from one key to the next with the later key's easing. */
export function camAt(keys: ReturnType<typeof resolveKeys>, t: number): Cam {
  if (t <= keys[0].t) return keys[0];
  for (let i = 1; i < keys.length; i++) {
    const a = keys[i - 1], b = keys[i];
    if (t <= b.t) {
      const u = EASE[b.ease]((t - a.t) / Math.max(1e-6, b.t - a.t));
      const c = {} as Cam;
      for (const f of FIELDS) c[f] = a[f] + (b[f] - a[f]) * u;
      return c;
    }
  }
  return keys[keys.length - 1];
}

const RAD = Math.PI / 180;

/** World point → camera space, matching the CSS transform in Stage.tsx. Returns z as distance in front of the eye. */
export function toView(c: Cam, X: number, Y: number, Z: number) {
  let x = X - c.x, y = Y - c.y, z = Z - c.z;
  // rotateY(-ry)
  let a = -c.ry * RAD;
  [x, z] = [x * Math.cos(a) + z * Math.sin(a), -x * Math.sin(a) + z * Math.cos(a)];
  // rotateX(-rx)
  a = -c.rx * RAD;
  [y, z] = [y * Math.cos(a) - z * Math.sin(a), y * Math.sin(a) + z * Math.cos(a)];
  // rotateZ(-rz)
  a = -c.rz * RAD;
  [x, y] = [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
  return { x, y, d: -z }; // d > 0: in front of the camera
}

/** Screen position and scale of a world point; null when behind the near plane. */
export function project(c: Cam, X: number, Y: number, Z: number, near = 20) {
  const v = toView(c, X, Y, Z);
  if (v.d < near) return null;
  const s = P / v.d;
  return { sx: OX + v.x * s, sy: OY + v.y * s, s, d: v.d };
}

/** Fog: 1 near the camera, fading to 0 at `far`. */
export const fog = (d: number, far = 14000, near = 80) =>
  Math.max(0, Math.min(1, (d - near) / 160)) * Math.max(0, Math.min(1, 1 - (d - far * 0.55) / (far * 0.45)));

/** Camera space (x right, y down, d ahead) → world point: the inverse of toView. */
export function fromView(c: Cam, vx: number, vy: number, d: number) {
  let x = vx, y = vy, z = -d;
  let a = c.rz * RAD; // undo rotateZ(-rz)
  [x, y] = [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
  a = c.rx * RAD; // undo rotateX(-rx)
  [y, z] = [y * Math.cos(a) - z * Math.sin(a), y * Math.sin(a) + z * Math.cos(a)];
  a = c.ry * RAD; // undo rotateY(-ry)
  [x, z] = [x * Math.cos(a) + z * Math.sin(a), -x * Math.sin(a) + z * Math.cos(a)];
  return { x: x + c.x, y: y + c.y, z: z + c.z };
}

/** World point that lands at screen (sx, sy) at distance d from the eye. */
export const fromScreen = (c: Cam, sx: number, sy: number, d: number) => fromView(c, ((sx - OX) * d) / P, ((sy - OY) * d) / P, d);
