export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (x: number) => {
  const t = clamp01(x);
  return t * t * (3 - 2 * t);
};
/** 0 below a, 1 above b, smooth between. */
export const ramp = (x: number, a: number, b: number) => smooth((x - a) / (b - a));
/** Frame-rate independent approach to a target. */
export const approach = (from: number, to: number, speed: number, dt: number) =>
  lerp(from, to, 1 - Math.exp(-speed * dt));
