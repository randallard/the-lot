/**
 * 🧪 **Squaring up** (2026-12-28, exploratory, no ADR): dancers chatting in small groups round the edge of the floor, and
 * the walk each one takes to their place in a square. A few stay to watch. Pure: worked out once, played back by time.
 *
 * Everyone has a route round where people *will* be standing (a grid, one per dancer), and steers round whoever is on
 * the move. Dancers move one at a time and a step that would bring two bodies too close isn't taken, so nobody walks
 * through anybody.
 */
import type { CharacterBodyShape } from "../services/body-shapes";
import { lateralClearance, rigidParts } from "../services/body-shapes";
import { rng } from "./body-sample";
import { own, WAVE } from "./idle";
import { spotAt, type Spot, type SquareSet } from "./square-set";

/** Seconds between two stored places. */
export const STEP = 0.1;
/** Nobody walks for longer than this; anyone still on the way is put in their place. */
const LONGEST = 60;
const CELL = 0.25;
/** Room kept between two bodies passing on the way (m). */
const ROOM = 0.06;
/** How far outside the squares the groups stand, and the floor beyond them. */
export const EDGE = 1.7;
const BEYOND = 1.6;
const TURN = 5;
/** Held up this long (s), someone steps aside, any way they can, and tries again: two people waiting for each other never move. */
const PATIENCE = 1;

export interface Walk {
  /** x, z, yaw and distance walked, every {@link STEP}. */
  readonly at: readonly (readonly [number, number, number, number])[];
  /** When they're home and facing in, in seconds; 0 for a watcher. */
  readonly home: number;
}
export interface SquaringUp {
  /** Eight for each square, in the squares' order, then the watchers. */
  readonly walks: readonly Walk[];
  readonly watchers: readonly CharacterBodyShape[];
  /** When the last one is home. */
  readonly done: number;
  /** How many never made it by themselves. */
  readonly stuck: number;
}
export interface Floor { readonly sets: readonly SquareSet[]; readonly places: readonly { readonly x: number; readonly z: number }[]; readonly apart: number }

const nth = <T>(a: readonly T[], i: number): T => {
  const x = a[i];
  if (x === undefined) throw new RangeError(`squaring-up: index ${String(i)} outside ${String(a.length)}`);
  return x;
};
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** Half the floor the squares take up. */
export function halfFloor({ places, apart }: Pick<Floor, "places" | "apart">): { x: number; z: number } {
  return { x: Math.max(...places.map((p) => Math.abs(p.x))) + apart / 2, z: Math.max(...places.map((p) => Math.abs(p.z))) + apart / 2 };
}

/** The point `d` metres round a rectangle, from its front left corner. */
function round(x: number, z: number, d: number): { x: number; z: number } {
  let left = ((d % (4 * (x + z))) + 4 * (x + z)) % (4 * (x + z));
  if (left < 2 * x) return { x: left - x, z };
  left -= 2 * x;
  if (left < 2 * z) return { x, z: z - left };
  left -= 2 * z;
  if (left < 2 * x) return { x: x - left, z: -z };
  return { x: -x, z: left - 2 * x - z };
}

/** Watchers in twos and threes. Now and then one is on their own (Ryan, 2026-12-28: "only rarely"). */
export function watcherGroups(count: number, r: () => number): number[] {
  const out: number[] = [];
  let left = count;
  if (left === 1 || (left > 2 && r() < 0.1)) { out.push(1); left -= 1; }
  while (left > 0) {
    const n = left === 2 || left === 4 ? 2 : left === 3 || r() < 0.5 ? 3 : 2;
    out.push(n);
    left -= n;
  }
  return out;
}

/** Everyone's place in a chatting group at the edge: couples together, two couples to some, watchers in twos and threes. */
function gather(floor: Floor, shapes: readonly CharacterBodyShape[], need: (i: number, j: number) => number, homes: readonly Spot[], r: () => number): Spot[] {
  const couples = homes.length / 2;
  const groups: number[][] = [];
  const order = Array.from({ length: couples }, (_, c) => c).map((c) => ({ c, k: Math.floor(c / 4) + r() })).sort((a, b) => a.k - b.k);
  for (let i = 0; i < order.length;) {
    const two = i + 1 < order.length && r() < 0.45;
    groups.push(order.slice(i, i + (two ? 2 : 1)).flatMap(({ c }) => [2 * c, 2 * c + 1]));
    i += two ? 2 : 1;
  }
  // Watchers stand with each other, so nobody is left alone when a couple goes to dance; a couple may be chatting with them.
  let w = homes.length;
  for (const n of watcherGroups(shapes.length - homes.length, r)) {
    const mine = Array.from({ length: n }, () => w++);
    const couple = r() < 0.4 ? groups.findIndex((g) => g.length === 2 && nth(g, 0) < homes.length) : -1;
    if (couple >= 0) nth(groups, couple).push(...mine);
    else groups.push(mine);
  }
  const rings = groups.map((g) => {
    if (g.length === 1) return 0;
    const widest = Math.max(...g.flatMap((i) => g.map((j) => (i === j ? 0 : need(i, j)))));
    return (widest + 0.15) / (2 * Math.sin(Math.PI / g.length));
  });
  const sizes = groups.map((g, i) => 2 * (nth(rings, i) + Math.max(...g.map((k) => need(k, k) / 2))) + 0.2);
  const half = halfFloor(floor);
  const x = half.x + EDGE;
  const z = half.z + EDGE;
  const around = 4 * (x + z);
  const spare = Math.max(0, around - sizes.reduce((a, b) => a + b, 0));
  // Round the edge by where each group's square is, so nobody crosses the whole floor.
  const bearing = (g: readonly number[]) => {
    const mine = g.filter((i) => i < homes.length).map((i) => nth(homes, i));
    if (mine.length === 0) return r() * around;
    const a = Math.atan2(mine.reduce((s, h) => s + h.z / z, 0), mine.reduce((s, h) => s + h.x / x, 0)) + (r() - 0.5);
    return (((Math.PI * 0.75 - a) / (2 * Math.PI) + 1) % 1) * around;
  };
  const ring = groups.map((g, i) => ({ g, i, b: bearing(g) })).sort((a, b) => a.b - b.b);
  const out: Spot[] = [];
  let d = 0;
  for (const { g, i } of ring) {
    const gap = spare / groups.length;
    const mid = round(x, z, d + gap * (0.25 + 0.5 * r()) + nth(sizes, i) / 2);
    d += gap + nth(sizes, i);
    const start = r() * 2 * Math.PI;
    g.forEach((who, k) => {
      const a = start + (k * 2 * Math.PI) / g.length;
      const R = nth(rings, i);
      out[who] = g.length === 1
        ? { ...mid, yaw: Math.atan2(-mid.x, -mid.z) }
        : { x: mid.x + R * Math.sin(a), z: mid.z + R * Math.cos(a), yaw: wrap(a + Math.PI) };
    });
  }
  return out;
}

/** How far it is to walk home from everywhere on the floor, round everyone's final place. */
function routes(me: number, homes: readonly Spot[], still: readonly Spot[], need: (i: number, j: number) => number, w: number, h: number) {
  const nx = Math.ceil((2 * w) / CELL) + 1;
  const nz = Math.ceil((2 * h) / CELL) + 1;
  const goal = nth(homes, me);
  const far = new Float32Array(nx * nz).fill(Infinity);
  const shut = new Uint8Array(nx * nz);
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
      const d = (far[c] ?? Infinity) + Math.hypot(dx, dz) * CELL;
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

/** The whole of squaring up, from the edge of the floor to the last dancer home. The same `seed` gives the same walk. */
export function squaringUp(floor: Floor, watchers: readonly CharacterBodyShape[], seed: number): SquaringUp {
  const r = rng(seed);
  const homes = floor.sets.flatMap((s, k) => s.shapes.map((_, i): Spot => { const p = spotAt(s, i, 0); const at = nth(floor.places, k); return { x: p.x + at.x, z: p.z + at.z, yaw: p.yaw }; }));
  const shapes = [...floor.sets.flatMap((s) => s.shapes), ...watchers];
  const parts = shapes.map((s) => rigidParts(s));
  const table = parts.map((a, i) => parts.map((b, j) => {
    const room = lateralClearance(a, b) + ROOM;
    const p = homes[i];
    const q = homes[j];
    return i !== j && p !== undefined && q !== undefined ? Math.min(room, Math.hypot(p.x - q.x, p.z - q.z) - 1e-4) : room;
  }));
  const need = (i: number, j: number) => nth(nth(table, i), j);
  const start = gather(floor, shapes, need, homes, r);
  const half = halfFloor(floor);
  const ends = start.map((s, i) => homes[i] ?? s);
  const way = homes.map((_, i) => routes(i, homes, ends, need, half.x + EDGE + BEYOND, half.z + EDGE + BEYOND));
  // Partners set off together: most straight away, some when they've finished what they were saying.
  const leaves = Array.from({ length: homes.length / 2 }, () => (r() < 0.65 ? r() * 1.5 : 2 + 3 * r()));
  const now = start.map((s, i) => ({ ...s, vx: 0, vz: 0, gone: 0, held: 0, aside: 0, asideWay: 0, home: i < homes.length ? -1 : 0, leave: i < homes.length ? nth(leaves, Math.floor(i / 2)) + (i % 2) * 0.25 : Infinity, pace: 1.35 + 0.35 * r() }));
  const at = now.map((p) => [[p.x, p.z, p.yaw, 0] as [number, number, number, number]]);
  let t = 0;
  while (now.some((p) => p.home < 0) && t < LONGEST) {
    t += STEP;
    now.forEach((p, i) => {
      const goal = homes[i];
      if (goal === undefined || p.home >= 0 || t < p.leave) return;
      const left = Math.hypot(goal.x - p.x, goal.z - p.z);
      if (left > 1e-6) {
        const to = nth(way, i)(p.x, p.z);
        const d = Math.max(1e-6, Math.hypot(to.x - p.x, to.z - p.z));
        const speed = Math.min(p.pace, left / STEP, 0.35 + left * 1.6);
        const aside = t < p.aside;
        const wx = aside ? Math.sin(p.asideWay) * 0.8 : ((to.x - p.x) / d) * speed;
        const wz = aside ? Math.cos(p.asideWay) * 0.8 : ((to.z - p.z) / d) * speed;
        const near = now.flatMap((q, j) => (j !== i && Math.hypot(q.x - p.x, q.z - p.z) < 3.2 ? [{ q, room: need(i, j) }] : []));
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
      if (there && Math.abs(wrap(goal.yaw - p.yaw)) < 1e-6) p.home = t;
    });
    at.forEach((track, i) => { const p = nth(now, i); if (i < homes.length) track.push([p.x, p.z, p.yaw, p.gone]); });
  }
  const stuck = now.filter((p) => p.home < 0).length;
  now.forEach((p, i) => { const h = homes[i]; if (p.home < 0 && h !== undefined) { nth(at, i).push([h.x, h.z, h.yaw, p.gone]); p.home = t; } });
  return { walks: now.map((p, i) => ({ at: nth(at, i), home: p.home })), watchers, done: t, stuck };
}

/** Where someone is `t` seconds after "square up", how far they've walked, and how fast they're going (m/s). */
export function walkAt({ at }: Walk, t: number): Spot & { gone: number; speed: number } {
  const u = Math.min(at.length - 1, Math.max(0, t / STEP));
  const i = Math.floor(u);
  const a = nth(at, i);
  const b = nth(at, Math.min(at.length - 1, i + 1));
  const f = u - i;
  const mix = (k: 0 | 1 | 3) => a[k] + (b[k] - a[k]) * f;
  return { x: mix(0), z: mix(1), yaw: a[2] + wrap(b[2] - a[2]) * f, gone: mix(3), speed: (b[3] - a[3]) / STEP };
}

/**
 * Some couples wave to the couple opposite once all four are home, and get a wave back: when each dancer's starts, in
 * seconds after "square up", or undefined if they don't. `settled` is when the last walk and the last wave are over.
 */
export function wavesOf(up: SquaringUp, squares: number): { waves: readonly (number | undefined)[]; settled: number } {
  let settled = up.done;
  const waves = Array.from({ length: 8 * squares }, (_, i) => {
    const q = Math.floor(i / 8);
    const couple = Math.floor((i % 8) / 2);
    const facing = couple % 2;
    if (own(up.done * 100 + q * 4 + facing) < 0.35) return undefined;
    const home = Math.max(...[facing, facing + 2].flatMap((c) => [0, 1].map((w) => up.walks[8 * q + 2 * c + w]?.home ?? 0)));
    const at = home + 0.2 + (couple < 2 ? 0 : 0.7) + 0.35 * own(i);
    settled = Math.max(settled, at + WAVE);
    return at;
  });
  return { waves, settled };
}
