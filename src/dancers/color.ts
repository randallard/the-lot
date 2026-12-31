/** 🧪 What dancers' colours look like next to each other (2026-12-31). */
const parts = (c: string): readonly [number, number, number] => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
/** Pale enough for dark numbers on a checker. */
export function isPale(c: string): boolean {
  const [r, g, b] = parts(c).map((v) => { const u = v / 255; return u <= 0.04045 ? u / 12.92 : ((u + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * (r ?? 0) + 0.7152 * (g ?? 0) + 0.0722 * (b ?? 0) > 0.21;
}
/** Near enough that two checkers would be hard to tell apart. */
export function alike(a: string, b: string): boolean {
  const [x, y] = [parts(a), parts(b)];
  return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]) < 48;
}
