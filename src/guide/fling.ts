/**
 * 🧪 **How NPC Ryan's thrown about** (2026-12-30, exploratory). He swings from the finger that holds him, flies when it lets go, bounces off the
 * edges and walks himself back. Nothing's drawn in here.
 */
export interface Spot { readonly x: number; readonly y: number }
export interface Body extends Spot {
  readonly vx: number;
  readonly vy: number;
  /** Degrees, and degrees a second. */
  readonly tilt: number;
  readonly spin: number;
  /** How squashed he is, from a bump: 0 is not at all. */
  readonly squash: number;
}
/** Half his size is `r`, or null while he may leave the room. */
export interface Room { readonly w: number; readonly h: number; readonly r: number | null }
const BOUNCE = 0.62;
const DRAG = 1.5;
const FASTEST = 2600;
export const still = (b: Body, home: Spot): boolean => Math.hypot(b.vx, b.vy) < 8 && Math.abs(b.tilt) < 0.6 && Math.abs(b.spin) < 4 && Math.hypot(b.x - home.x, b.y - home.y) < 1;
/** Let go: `home` is where he's drawn back to once he's slowed down. */
export function fly(b: Body, dt: number, room: Room, home: Spot): Body {
  let { x, y, vx, vy, tilt, spin, squash } = b;
  const speed = Math.hypot(vx, vy);
  // Fast, he's free; slow, he walks himself back.
  const pull = speed > 500 ? 0 : 26 * (1 - speed / 500);
  const damp = DRAG + (speed > 500 ? 0 : 7);
  vx += ((home.x - x) * pull - vx * damp) * dt; vy += ((home.y - y) * pull - vy * damp) * dt;
  const over = Math.hypot(vx, vy) / FASTEST; if (over > 1) { vx /= over; vy /= over; }
  x += vx * dt; y += vy * dt;
  const hit = (at: number, v: number, to: number): [number, number] => {
    const { r } = room;
    const past = r === null ? null : at < r ? r : at > to - r ? to - r : null;
    if (past === null || (past === r ? v >= 0 : v <= 0)) return [past ?? at, v];
    squash = Math.min(0.32, Math.abs(v) / 4500); spin += v * 0.35;
    return [past, -v * BOUNCE];
  };
  [x, vx] = hit(x, vx, room.w); [y, vy] = hit(y, vy, room.h);
  spin += (vx * 0.9 - (((tilt + 180) % 360 + 360) % 360 - 180) * 60 - spin * 6) * dt; tilt += spin * dt;
  squash *= Math.exp(-9 * dt);
  return { x, y, vx, vy, tilt, spin, squash };
}
/** Held: he hangs from the finger and swings behind it. */
export function hang(b: Body, dt: number, vx: number): Body {
  const spin = b.spin + ((Math.max(-60, Math.min(60, -vx * 0.05)) - b.tilt) * 110 - b.spin * 7) * dt;
  return { ...b, spin, tilt: b.tilt + spin * dt, squash: b.squash * Math.exp(-9 * dt) };
}
