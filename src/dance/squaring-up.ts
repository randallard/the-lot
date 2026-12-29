/**
 * 🧪 **Squaring up** (2026-12-28, exploratory, no ADR): dancers chatting in small groups round the edge of the floor, and
 * the walk each one takes to their place in a square. A few stay to watch. Pure: worked out once, played back by time.
 *
 * Everyone has a route round where people *will* be standing (a grid, one per dancer), and steers round whoever is on
 * the move. Dancers move one at a time and a step that would bring two bodies too close isn't taken, so nobody walks
 * through anybody.
 *
 * Once they're home, one in each square goes round the others a couple at a time, greeting both and chatting a little, and
 * comes back (Ryan, 2026-12-28: "it usually works out to just one person per square"). It's the same walk, with somebody at
 * the end of it, and the etiquette is in `greeting.ts`.
 */
import type { CharacterBodyShape } from "../services/body-shapes";
import { lateralClearance, rigidParts } from "../services/body-shapes";
import { rng } from "./body-sample";
import { coupleGets, handshake, hug, HUG, HUG_SKEW, SHAKE, styleOf, type Handshake, type Hug } from "./greeting";
import { own, WAVE } from "./idle";
import { spotAt, type Spot, type SquareSet } from "./square-set";

/** Seconds between two stored places. */
export const STEP = 0.1;
/** Nobody walks for longer than this; anyone still on the way is put in their place. */
const LONGEST = 90;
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
  /** When they're first home and facing in, in seconds; 0 for a watcher. */
  readonly home: number;
}
/** `a` has come over to greet `b`, from `from` seconds after "square up". Both are numbers in `walks`. */
export type Greeting = { readonly a: number; readonly b: number; readonly from: number; readonly lasts: number } & ({ readonly kind: "shake"; readonly pose: Handshake } | { readonly kind: "hug"; readonly pose: Hug });
/** Three people talking: the one going round, and a couple. */
export interface Talk { readonly who: readonly number[]; readonly from: number; readonly lasts: number }
export interface SquaringUp {
  /** Eight for each square, in the squares' order, then the watchers. */
  readonly walks: readonly Walk[];
  readonly watchers: readonly CharacterBodyShape[];
  readonly greetings: readonly Greeting[];
  readonly talks: readonly Talk[];
  /** When the last one is home. */
  readonly done: number;
  /** When the last one is back from saying hello. */
  readonly over: number;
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
function routes(me: number, goal: Spot, still: readonly Spot[], need: (i: number, j: number) => number, w: number, h: number) {
  const nx = Math.ceil((2 * w) / CELL) + 1;
  const nz = Math.ceil((2 * h) / CELL) + 1;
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

/** A stop on the way round: where to stand, who turns to face you and which way, and what happens there. */
interface Stop { readonly spot: Spot; readonly faces: readonly { readonly who: number; readonly yaw: number }[]; readonly greeting?: (from: number) => Greeting; readonly lasts: number }
/** One couple's stops, greeting each and then a chat. */
interface Call { readonly couple: readonly [number, number]; readonly stops: readonly Stop[] }

/** How long there is to go round, from the last one home (s). Some run out, but never between the two of a couple. */
const TIME = [14, 40] as const;

/** Who goes round each square, if anyone, and everything they do at each couple, next couple first. */
function rounds(shapes: readonly CharacterBodyShape[], homes: readonly Spot[], need: (i: number, j: number) => number, r: () => number): Map<number, Call[]> {
  const out = new Map<number, Call[]>();
  const likes = shapes.map(() => styleOf(r()));
  for (let q = 0; q < homes.length / 8; q++) {
    const me = 8 * q + Math.floor(r() * 8);
    const shaker = r() < 0.3;
    const way = r() < 0.5 ? 1 : 3;
    if (r() < 0.1) continue;
    const mine = Math.floor((me % 8) / 2);
    const goer = me % 2 === 0 ? "beau" : "belle";
    out.set(me, [1, 2, 3].map((k): Call => {
      const c = (mine + k * way) % 4;
      const beau = 8 * q + 2 * c;
      const couple = [beau, beau + 1] as const;
      const gets = coupleGets(goer, shaker, [likes[beau] ?? "none", likes[beau + 1] ?? "none"]);
      const greet = couple.map((who, i): Stop | undefined => {
        const kind = gets[i];
        const [a, b] = [nth(shapes, me), nth(shapes, who)];
        const room = need(me, who) + 0.01;
        if (kind === "shake") {
          const pose = handshake(a, b, room);
          const at = before(me, who, pose.apart, 0, homes, need);
          return at && { spot: at.spot, faces: [{ who, yaw: at.face }], greeting: (from) => ({ a: me, b: who, from, lasts: SHAKE, kind, pose }), lasts: SHAKE };
        }
        if (kind === "hug") {
          const pose = hug(a, b, room);
          const at = before(me, who, pose.apart, HUG_SKEW, homes, need);
          return at && { spot: at.spot, faces: [{ who, yaw: at.face }], greeting: (from) => ({ a: me, b: who, from, lasts: HUG, kind, pose }), lasts: HUG };
        }
        return undefined;
      }).filter((x) => x !== undefined);
      // The one they come to first: the belle going one way round, the beau going the other.
      if (way === 3) greet.reverse();
      // Both or neither: a couple there's only room to greet one of gets a chat.
      const talk = beside(me, couple, homes, need, 1.6 + 1.6 * r());
      return { couple, stops: [...(greet.length === 2 ? greet : []), ...(talk ? [talk] : [])] };
    }).filter(({ stops }) => stops.length > 0));
  }
  return out;
}

/** Where to stand to talk to a couple: in front of the middle of them, all three turned to each other. */
function beside(me: number, couple: readonly [number, number], homes: readonly Spot[], need: (i: number, j: number) => number, lasts: number): Stop | undefined {
  const [a, b] = couple.map((i) => nth(homes, i));
  if (a === undefined || b === undefined) return undefined;
  const mid = { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 };
  for (let out = 0.7; out < 1.6; out += 0.1) {
    const spot = { x: mid.x + Math.sin(a.yaw) * out, z: mid.z + Math.cos(a.yaw) * out, yaw: wrap(a.yaw + Math.PI) };
    if (!homes.every((p, j) => j === me || Math.hypot(p.x - spot.x, p.z - spot.z) > need(me, j) + (couple.includes(j) ? 0.3 : 0))) continue;
    return { spot, faces: couple.map((who) => { const h = nth(homes, who); return { who, yaw: Math.atan2(spot.x - h.x, spot.z - h.z) }; }), lasts };
  }
  return undefined;
}

/**
 * Where to stand to greet someone at home, and which way they turn: in front of them, or as near to that as leaves everyone
 * else room. `skew` is how far off to the side each has the other, which is the same for both.
 */
function before(me: number, them: number, apart: number, skew: number, homes: readonly Spot[], need: (i: number, j: number) => number): { spot: Spot; face: number } | undefined {
  const h = nth(homes, them);
  for (let k = 0; k <= 14; k++) {
    const face = h.yaw + 0.15 * Math.ceil(k / 2) * (k % 2 === 0 ? 1 : -1);
    const spot = { x: h.x + Math.sin(face + skew) * apart, z: h.z + Math.cos(face + skew) * apart, yaw: wrap(face + Math.PI) };
    if (homes.every((p, j) => j === me || j === them || Math.hypot(p.x - spot.x, p.z - spot.z) > need(me, j))) return { spot, face: wrap(face) };
  }
  return undefined;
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
  const route = (i: number, goal: Spot) => routes(i, goal, ends, need, half.x + EDGE + BEYOND, half.z + EDGE + BEYOND);
  const way = homes.map((h, i) => route(i, h));
  const hellos = rounds(shapes, homes, need, r);
  const greetings: Greeting[] = [];
  const talks: Talk[] = [];
  const time = floor.sets.map(() => TIME[0] + (TIME[1] - TIME[0]) * r());
  // Partners set off together: most straight away, some when they've finished what they were saying.
  const leaves = Array.from({ length: homes.length / 2 }, () => (r() < 0.65 ? r() * 1.5 : 2 + 3 * r()));
  /** What each is up to besides walking: where they're bound, whether they're there, and whom they're with. */
  const now = start.map((s, i) => ({
    goal: homes[i], way: way[i], there: i >= homes.length,
    /** Turned to someone who's coming over, instead of the way they'd face. */
    face: undefined as number | undefined, busy: false, calls: [...(hellos.get(i) ?? [])], call: undefined as Call | undefined, stop: 0, until: 0,
    ...s, vx: 0, vz: 0, gone: 0, held: 0, aside: 0, asideWay: 0, home: i < homes.length ? -1 : 0, leave: i < homes.length ? nth(leaves, Math.floor(i / 2)) + (i % 2) * 0.25 : Infinity, pace: 1.35 + 0.35 * r(),
  }));
  /** At a stop, or home: do what's done there, then go on to the next, or back. */
  const visit = (p: (typeof now)[number], i: number) => {
    const home = nth(homes, i);
    const head = (goal: Spot) => { Object.assign(p, { goal, way: goal === home ? way[i] : route(i, goal), there: false }); };
    const turn = (stop: Stop) => { for (const { who, yaw } of stop.faces) nth(now, who).face = yaw; };
    if (p.call !== undefined) {
      const { couple, stops } = p.call;
      const stop = nth(stops, p.stop);
      if (p.until === 0) {
        if (stop.faces.some(({ who, yaw }) => Math.abs(wrap(yaw - nth(now, who).yaw)) > 1e-6)) return;
        if (stop.greeting === undefined) talks.push({ who: [i, ...couple], from: t, lasts: stop.lasts });
        else greetings.push(stop.greeting(t));
        p.until = t + stop.lasts;
      }
      if (t < p.until) return;
      p.until = 0;
      p.stop += 1;
      const next = stops[p.stop];
      if (next !== undefined) { turn(next); head(next.spot); return; }
      for (const who of couple) { nth(now, who).face = undefined; nth(now, who).busy = false; }
      p.call = undefined;
      p.stop = 0;
    }
    const square = Math.floor(i / 8);
    const last = Math.max(...now.slice(8 * square, 8 * square + 8).map((q) => (q.home < 0 ? Infinity : q.home)));
    // Out of time: they finish with a couple they've started on, and don't start another.
    if (t > last + nth(time, square)) p.calls = [];
    const free = p.calls.findIndex(({ couple }) => couple.every((who) => nth(now, who).home >= 0));
    const call = p.calls[free];
    if (call !== undefined) {
      p.calls.splice(free, 1);
      p.call = call;
      for (const who of call.couple) nth(now, who).busy = true;
      const stop = nth(call.stops, 0);
      turn(stop);
      head(stop.spot);
      return;
    }
    // Nobody else is ready yet: wait where they are.
    if (p.calls.length === 0 && p.goal !== home) head(home);
  };
  const at = now.map((p) => [[p.x, p.z, p.yaw, 0] as [number, number, number, number]]);
  let t = 0;
  let done = 0;
  while (now.some((p, i) => p.home < 0 || !p.there || p.goal !== homes[i] || p.calls.length > 0 || p.call !== undefined || p.busy) && t < LONGEST) {
    t += STEP;
    now.forEach((p, i) => {
      const goal = p.goal;
      if (goal === undefined || p.way === undefined || t < p.leave) return;
      if (p.there) {
        const turn = wrap((p.face ?? goal.yaw) - p.yaw);
        p.yaw += Math.sign(turn) * Math.min(Math.abs(turn), TURN * STEP);
        if (!p.busy) visit(p, i);
        return;
      }
      const left = Math.hypot(goal.x - p.x, goal.z - p.z);
      if (left > 1e-6) {
        const to = p.way(p.x, p.z);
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
      p.there = there && Math.abs(wrap(goal.yaw - p.yaw)) < 1e-6;
      if (p.there && p.home < 0) { p.home = t; done = t; }
    });
    at.forEach((track, i) => { const p = nth(now, i); if (i < homes.length) track.push([p.x, p.z, p.yaw, p.gone]); });
  }
  const lost = now.map((p, i) => p.home < 0 || (i < homes.length && (!p.there || p.goal !== homes[i])));
  const stuck = lost.filter(Boolean).length;
  now.forEach((p, i) => { const h = homes[i]; if (nth(lost, i) && h !== undefined) { nth(at, i).push([h.x, h.z, h.yaw, p.gone]); if (p.home < 0) { p.home = t; done = t; } } });
  return { walks: now.map((p, i) => ({ at: nth(at, i), home: p.home })), watchers, greetings, talks, done, over: t, stuck };
}

/** Where someone is `t` seconds after "square up", how far they've walked, and how fast they're going (m/s). */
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

/**
 * Some couples wave to the couple opposite once all four are home, and get a wave back: when each dancer's starts, in
 * seconds after "square up", or undefined if they don't. `settled` is when the last walk, handshake and wave are over.
 */
export function wavesOf(up: SquaringUp, squares: number): { waves: readonly (number | undefined)[]; settled: number } {
  let settled = up.over;
  /** Whether they're shaking hands, or off somewhere, at any time between these. */
  const busy = (i: number, from: number, to: number) => up.greetings.some((g) => (g.a === i || g.b === i) && g.from < to && g.from + g.lasts > from)
    || up.talks.some((g) => g.who.includes(i) && g.from < to && g.from + g.lasts > from)
    || (walkAt(nth(up.walks, i), to).gone - walkAt(nth(up.walks, i), from).gone) > 0.01;
  const across = (i: number) => 8 * Math.floor(i / 8) + ((i + 4) % 8);
  const wanted = Array.from({ length: 8 * squares }, (_, i) => {
    const q = Math.floor(i / 8);
    const couple = Math.floor((i % 8) / 2);
    const facing = couple % 2;
    if (own(up.done * 100 + q * 4 + facing) < 0.35) return undefined;
    const home = Math.max(...[facing, facing + 2].flatMap((c) => [0, 1].map((w) => up.walks[8 * q + 2 * c + w]?.home ?? 0)));
    const at = home + 0.2 + (couple < 2 ? 0 : 0.7) + 0.35 * own(i);
    return at;
  });
  // A wave nobody's there to give, or to give back, isn't given.
  const waves = wanted.map((at, i) => {
    const back = wanted[across(i)];
    if (at === undefined || back === undefined || busy(i, at, at + WAVE) || busy(across(i), back, back + WAVE)) return undefined;
    settled = Math.max(settled, at + WAVE);
    return at;
  });
  return { waves, settled };
}
