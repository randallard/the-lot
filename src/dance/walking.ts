/**
 * 🧪 Walking across a floor with other people on it (2026-12-28). Pure.
 *
 * Everyone has a route round where people *will* be standing (a grid, one per walker), and steers round whoever is on the
 * move. Walkers move one at a time and a step that would bring two bodies too close isn't taken, so nobody walks through
 * anybody.
 */
import type { Spot } from "./square-set";

/** Seconds between two stored places. */
export const STEP = 0.1;
const CELL = 0.25;
/** How fast someone turns (radians a second). */
export const TURN = 5;
/** Held up this long (s), someone steps aside, any way they can, and tries again: two people waiting for each other never move. */
const PATIENCE = 1;

export interface Walk {
  /** x, z, yaw and distance walked, every {@link STEP}. */
  readonly at: readonly (readonly [number, number, number, number])[];
  /** When they're first home and facing in, in seconds; 0 for a watcher. */
  readonly home: number;
}
/** Someone on the floor. */
export interface Walker { x: number; z: number; yaw: number; vx: number; vz: number; gone: number; held: number; aside: number; asideWay: number; there: boolean; readonly pace: number; /** Not here yet. */ absent?: boolean }
export type Way = (x: number, z: number) => { x: number; z: number };

export const nth = <T>(a: readonly T[], i: number): T => {
  const x = a[i];
  if (x === undefined) throw new RangeError(`walking: index ${String(i)} outside ${String(a.length)}`);
  return x;
};
export const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** How far it is to walk home from everywhere on the floor, round everyone's final place. */
export function routes(me: number, goal: Spot, still: readonly Spot[], need: (i: number, j: number) => number, w: number, h: number, talking: readonly { readonly x: number; readonly z: number; readonly r: number; readonly cost?: number }[] = []): Way {
  const nx = Math.ceil((2 * w) / CELL) + 1;
  const nz = Math.ceil((2 * h) / CELL) + 1;
  const far = new Float32Array(nx * nz).fill(Infinity);
  const shut = new Uint8Array(nx * nz);
  /** Through the middle of people talking counts as ten times as far: it's a way out for someone in there, and no way through. */
  const dear = new Uint8Array(nx * nz).fill(1);
  for (const { x, z, r, cost = 10 } of talking) for (let a = Math.max(0, Math.ceil((x - r + w) / CELL)); a <= Math.min(nx - 1, (x + r + w) / CELL); a++) for (let b = Math.max(0, Math.ceil((z - r + h) / CELL)); b <= Math.min(nz - 1, (z + r + h) / CELL); b++) {
    if (Math.hypot(a * CELL - w - x, b * CELL - h - z) < r) dear[b * nx + a] = cost;
  }
  still.forEach((p, j) => {
    if (j === me) return;
    const full = need(me, j);
    const reach = Math.ceil(full / CELL);
    const ci = Math.round((p.x + w) / CELL);
    const cj = Math.round((p.z + h) / CELL);
    for (let a = Math.max(0, ci - reach); a <= Math.min(nx - 1, ci + reach); a++) for (let b = Math.max(0, cj - reach); b <= Math.min(nz - 1, cj + reach); b++) {
      const x = a * CELL - w;
      const z = b * CELL - h;
      // By their own spot the grid is too coarse to stand beside a partner, so it's let in closer.
      const near = Math.hypot(x - goal.x, z - goal.z) < 0.7;
      if (Math.hypot(x - p.x, z - p.z) < full - (near ? CELL : 0)) shut[b * nx + a] = 1;
    }
  });
  const cell = (x: number, z: number) => Math.min(nz - 1, Math.max(0, Math.round((z + h) / CELL))) * nx + Math.min(nx - 1, Math.max(0, Math.round((x + w) / CELL)));
  const from = cell(goal.x, goal.z);
  far[from] = 0;
  const queue = [from];
  for (let q = 0; q < queue.length; q++) {
    const c = nth(queue, q);
    const cx = c % nx;
    const cz = Math.floor(c / nx);
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
      const a = cx + dx;
      const b = cz + dz;
      if (a < 0 || b < 0 || a >= nx || b >= nz) continue;
      const n = b * nx + a;
      const d = (far[c] ?? Infinity) + Math.hypot(dx, dz) * CELL * (dear[n] ?? 1);
      if (shut[n] === 1 || d >= (far[n] ?? Infinity) - 1e-4) continue;
      far[n] = d;
      queue.push(n);
    }
  }
  /** Where to head for from here: about a metre on along the shortest way. */
  return (x: number, z: number): { x: number; z: number } => {
    if (Math.hypot(goal.x - x, goal.z - z) < 0.6) return goal;
    let c = cell(x, z);
    for (let k = 0; k < 4; k++) {
      let best = c;
      const cx = c % nx;
      const cz = Math.floor(c / nx);
      for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
        const a = cx + dx;
        const b = cz + dz;
        if (a >= 0 && b >= 0 && a < nx && b < nz && (far[b * nx + a] ?? Infinity) < (far[best] ?? Infinity)) best = b * nx + a;
      }
      if (best === c) break;
      c = best;
    }
    return c === from || far[c] === Infinity ? goal : { x: (c % nx) * CELL - w, z: Math.floor(c / nx) * CELL - h };
  };
}

/** One {@link STEP} of the way to `goal`, along `way` and round whoever is about. True once they're there. */
export function step(p: Walker, i: number, goal: Spot, way: Way, now: readonly Walker[], need: (i: number, j: number) => number, t: number, r: () => number): boolean {
  const left = Math.hypot(goal.x - p.x, goal.z - p.z);
  if (left > 1e-6) {
    const to = way(p.x, p.z);
    const d = Math.max(1e-6, Math.hypot(to.x - p.x, to.z - p.z));
    const speed = Math.min(p.pace, left / STEP, 0.35 + left * 1.6);
    const aside = t < p.aside;
    const wx = aside ? Math.sin(p.asideWay) * 0.8 : ((to.x - p.x) / d) * speed;
    const wz = aside ? Math.cos(p.asideWay) * 0.8 : ((to.z - p.z) / d) * speed;
    const near = now.flatMap((q, j) => (j !== i && q.absent !== true && Math.hypot(q.x - p.x, q.z - p.z) < 3.2 ? [{ q, room: need(i, j) }] : []));
    let best = { cost: Infinity, x: 0, z: 0 };
    const consider = (vx: number, vz: number) => {
      let cost = Math.hypot(vx - wx, vz - wz) + 0.25 * Math.hypot(vx - p.vx, vz - p.vz) + (vx * wz - vz * wx < 0 ? 0.03 : 0);
      for (const { q, room } of near) {
        const x = q.x - p.x;
        const z = q.z - p.z;
        const after = Math.hypot(x - vx * STEP, z - vz * STEP);
        if (after < room && after < Math.hypot(x, z)) return;
        // Seconds until these two would touch, going on like this.
        const ux = vx - q.vx;
        const uz = vz - q.vz;
        const a = ux * ux + uz * uz;
        const b = x * ux + z * uz;
        const c = x * x + z * z - room * room;
        const disc = b * b - a * c;
        if (a < 1e-6 || b <= 0 || disc <= 0) continue;
        const soon = Math.max(0.05, (b - Math.sqrt(disc)) / a);
        if (soon < 1.6 && soon * Math.hypot(vx, vz) < left) cost += 0.5 * (1 / soon - 1 / 1.6);
      }
      if (cost < best.cost) best = { cost, x: vx, z: vz };
    };
    consider(wx, wz);
    consider(0, 0);
    for (let k = 0; k < 20; k++) for (const s of [1, 0.5]) {
      const a = (k * Math.PI) / 10;
      consider(Math.sin(a) * p.pace * s, Math.cos(a) * p.pace * s);
    }
    p.vx = best.x;
    p.vz = best.z;
    p.x += best.x * STEP;
    p.z += best.z * STEP;
    p.gone += Math.hypot(best.x, best.z) * STEP;
    p.held = Math.hypot(best.x, best.z) < 0.3 * speed ? p.held + STEP : Math.max(0, p.held - STEP / 2);
    if (p.held > PATIENCE) { p.held = 0; p.aside = t + 0.5 + r(); p.asideWay = r() * 2 * Math.PI; }
    if (Math.hypot(goal.x - p.x, goal.z - p.z) < 0.01) { p.x = goal.x; p.z = goal.z; p.vx = 0; p.vz = 0; }
  }
  const there = p.x === goal.x && p.z === goal.z;
  const want = there || left < 0.35 ? goal.yaw : Math.hypot(p.vx, p.vz) > 0.25 ? Math.atan2(p.vx, p.vz) : p.yaw;
  const turn = wrap(want - p.yaw);
  p.yaw += Math.sign(turn) * Math.min(Math.abs(turn), TURN * STEP);
  p.there = there && Math.abs(wrap(goal.yaw - p.yaw)) < 1e-6;
  return p.there;
}

/** Where someone is `t` seconds into a walk, how far they've walked, and how fast they're going (m/s). */
export function walkAt({ at }: Walk, t: number): Spot & { gone: number; speed: number } {
  const u = Math.min(at.length - 1, Math.max(0, t / STEP));
  const i = Math.floor(u);
  const a = nth(at, i);
  const b = nth(at, Math.min(at.length - 1, i + 1));
  const f = u - i;
  const mix = (k: 0 | 1 | 3) => a[k] + (b[k] - a[k]) * f;
  // Over a little while either side, so nobody goes from standing to a full stride in one step.
  const gone = (k: number) => { const v = Math.min(at.length - 1, Math.max(0, u + k)); const j = Math.floor(v); const p = nth(at, j)[3]; return p + (nth(at, Math.min(at.length - 1, j + 1))[3] - p) * (v - j); };
  return { x: mix(0), z: mix(1), yaw: a[2] + wrap(b[2] - a[2]) * f, gone: mix(3), speed: (gone(3) - gone(-3)) / (6 * STEP) };
}
