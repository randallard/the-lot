/**
 * 🧪 **Squaring up** (2026-12-28, exploratory, no ADR): dancers chatting in small groups by the wall, and
 * the walk each one takes to their place in a square. A few stay to watch. Pure: worked out once, played back by time.
 *
 * The walk itself is `walking.ts`.
 *
 * Once they're home, one in each square goes round the others a couple at a time, greeting both and chatting a little, and
 * comes back (Ryan, 2026-12-28: "it usually works out to just one person per square"). It's the same walk, with somebody at
 * the end of it, and the etiquette is in `greeting.ts`.
 */
import type { CharacterBodyShape } from "../services/body-shapes";
import { lateralClearance, rigidParts } from "../services/body-shapes";
import { rng } from "./body-sample";
import { seenAt } from "./floor-camera";
import { coupleGets, handshake, hug, HUG, HUG_SKEW, SHAKE, styleOf, type Handshake, type Hug } from "./greeting";
import { own, WAVE } from "./idle";
import { homeOf, type Spot, type SquareSet } from "./square-set";
import { nth, routes, step, STEP, TURN, walkAt, wrap, type Walk } from "./walking";

/** Nobody walks for longer than this; anyone still on the way is put in their place. */
const LONGEST = 90;
/** Room kept between two bodies passing on the way (m). */
const ROOM = 0.06;
/** How far outside the squares the groups stand, and the floor beyond them. */
export const EDGE = 1.7;
const BEYOND = 1.6;
/** From the edge the groups stand on to the back wall (m). */
export const BACK = 3.4;
/** The wall they gather along, this far past the middle of the nearest groups (m). */
export const SIDE = 2;
/** How far out from the right-hand wall people gather (m): two or three groups deep. The share that stand somewhere else. */
const DEEP = 5;
const ELSEWHERE = 0.18;

/** `a` has come over to greet `b`, from `from` seconds after "square up". Both are numbers in `walks`. */
export type Greeting = { readonly a: number; readonly b: number; readonly from: number; readonly lasts: number } & ({ readonly kind: "shake"; readonly pose: Handshake } | { readonly kind: "hug"; readonly pose: Hug });
/** Three people talking: the one going round, and a couple. */
export interface Talk { readonly who: readonly number[]; readonly from: number; readonly lasts: number }
export interface SquaringUp {
  /** Eight for each square, in the squares' order, then the watchers. */
  readonly walks: readonly Walk[];
  readonly watchers: readonly CharacterBodyShape[];
  /** The nearest any two of them get, middle to middle (m). */
  readonly room: readonly (readonly number[])[];
  readonly greetings: readonly Greeting[];
  readonly talks: readonly Talk[];
  /** When the last one is home. */
  readonly done: number;
  /** When the last one is back from saying hello. */
  readonly over: number;
  /** How many never made it by themselves. */
  readonly stuck: number;
}
export interface Floor { readonly sets: readonly SquareSet[]; readonly places: readonly { readonly x: number; readonly z: number }[]; /** As {@link sizeOf}. */ readonly size: number }
/** Everyone chatting: where they stand, dancers first, eight a square, then the watchers; and who with. */
export interface Crowd { readonly spots: readonly Spot[]; readonly groups: readonly (readonly number[])[] }

/** Half the floor the squares take up, with a little room round the outside. The room between squares is only between them. */
export function halfFloor({ places, size }: Pick<Floor, "places" | "size">): { x: number; z: number } {
  const out = size + 0.4;
  return { x: Math.max(...places.map((p) => Math.abs(p.x))) + out, z: Math.max(...places.map((p) => Math.abs(p.z))) + out };
}

/** The middle of a square to the outside of its widest dancer, for the biggest of them (m). */
export const sizeOf = (sets: readonly SquareSet[]): number => Math.max(...sets.map((s) => s.home + Math.max(...s.shapes.map((b) => b.body.radius))));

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

/**
 * Everyone's place in a chatting group: couples together, two couples to some, watchers in twos and threes. Most gather along
 * the wall on the right as you look from the stage to the door, a few groups deep, and nobody by the stage (Ryan, 2026-12-28).
 */
export function gathering(floor: Floor, watchers: readonly CharacterBodyShape[], seed: number, before?: { readonly spots: readonly (Spot | undefined)[]; readonly groups: readonly (readonly number[])[] }): Crowd {
  const r = rng(seed + 31);
  const homes = homesOf(floor);
  const shapes = [...floor.sets.flatMap((s) => s.shapes), ...watchers];
  const table = roomBetween(shapes);
  const need = (i: number, j: number) => nth(nth(table, i), j);
  const half = halfFloor(floor);
  const [x, z] = [half.x + EDGE, half.z + EDGE];
  /** Watchers are there all night, so they stand clear of the squares and are placed first, nearest the wall. */
  const stays = (g: readonly number[]) => g.some((i) => i >= homes.length);
  /** The ends of a tidal wave, eight in one line through the middle of a square, come out further than anything else they dance. */
  const reach = Math.max(...floor.sets.map((s) => 7 * s.near + 0.1 + Math.max(...s.shapes.map((b) => Math.max(b.body.radius, b.head.radius)))));
  const inLine = (at: { x: number; z: number }, size: number) => floor.places.some((p) => { const [a, b] = [Math.abs(at.x - p.x) - size, Math.abs(at.z - p.z) - size]; return Math.min(a, b) < 0.55 && Math.max(a, b) < reach; });
  const inTheWay = (at: { x: number; z: number }, size: number) => Math.abs(at.x) - size < half.x - 0.5 && Math.abs(at.z) - size < half.z - 0.5;

  // Groups that were there already stay as they are, unless the floor has changed under them.
  const kept: { g: number[]; mid: { x: number; z: number; r: number } }[] = [];
  for (const was of before?.groups ?? []) {
    const g = was.filter((i) => before?.spots[i] !== undefined);
    const at = g.flatMap((i) => before?.spots[i] ?? []);
    if (g.length === 0) continue;
    const mid = { x: at.reduce((s, p) => s + p.x, 0) / g.length, z: at.reduce((s, p) => s + p.z, 0) / g.length };
    const ring = Math.max(...at.map((p) => Math.hypot(p.x - mid.x, p.z - mid.z)));
    const size = ring + Math.max(...g.map((k) => need(k, k) / 2));
    if (Math.abs(mid.x) > x + 0.4 || mid.z < -z - 0.4 || mid.z > half.z * 0.8 || Math.abs(mid.x) + ring > seenAt(half, mid.z) + 1.1 || (stays(g) && inTheWay(mid, size))) continue;
    kept.push({ g, mid: { ...mid, r: size } });
  }
  const placed = new Set(kept.flatMap(({ g }) => g));
  const groups: number[][] = [];
  const order = Array.from({ length: homes.length / 2 }, (_, c) => c).filter((c) => !placed.has(2 * c) || !placed.has(2 * c + 1)).map((c) => ({ c, k: Math.floor(c / 4) + r() })).sort((a, b) => a.k - b.k);
  for (let i = 0; i < order.length;) {
    const two = i + 1 < order.length && r() < 0.45;
    groups.push(order.slice(i, i + (two ? 2 : 1)).flatMap(({ c }) => [2 * c, 2 * c + 1].filter((d) => !placed.has(d))));
    i += two ? 2 : 1;
  }
  // Watchers stand with each other, so nobody is left alone when a couple goes to dance; a couple may be chatting with them.
  const spots0: (Spot | undefined)[] = shapes.map((_, i) => (placed.has(i) ? before?.spots[i] : undefined));
  const loose = watchers.map((_, k) => homes.length + k).filter((i) => !placed.has(i));
  const company = kept.filter(({ g }) => stays(g));
  if (loose.length === 1 && company.length > 0) {
    // One more comes and stands with some who are there.
    const [me = 0] = loose;
    for (const { g, mid } of company) {
      const spot = byGroup(me, mid, spots0, need, (p) => Math.abs(p.x) > half.x + 0.2 || Math.abs(p.z) > half.z + 0.2);
      if (spot === undefined) continue;
      spots0[me] = spot;
      g.push(me);
      loose.pop();
      break;
    }
  }
  for (const n of watcherGroups(loose.length, r)) {
    const mine = loose.splice(0, n);
    const couple = r() < 0.4 ? groups.findIndex((g) => g.length === 2 && nth(g, 0) < homes.length) : -1;
    if (couple >= 0) nth(groups, couple).push(...mine);
    else groups.push(mine);
  }
  const rings = groups.map((g) => {
    if (g.length === 1) return 0;
    const widest = Math.max(...g.flatMap((i) => g.map((j) => (i === j ? 0 : need(i, j)))));
    return (widest + 0.15) / (2 * Math.sin(Math.PI / g.length));
  });
  const across = groups.map((g, i) => nth(rings, i) + Math.max(...g.map((k) => need(k, k) / 2)));
  const inTurn = groups.map((g, i) => ({ g, i })).sort((a, b) => Number(stays(b.g)) - Number(stays(a.g)));
  const draw = () => {
    const mids = kept.map(({ mid }) => mid);
    const out = [...spots0];
    for (const { g, i } of inTurn) {
      const ring = nth(rings, i);
      const size = nth(across, i);
      const mine = g.filter((k) => k < homes.length).map((k) => nth(homes, k).z);
      const near = mine.length === 0 ? 0 : mine.reduce((a, b) => a + b, 0) / mine.length;
      const elsewhere = r() < ELSEWHERE;
      let best = { cost: Infinity, x: 0, z: 0 };
      // Room to walk between two groups, or less if that's all there is; and farther from the wall, or toward the stage, last.
      for (let tries = 0; tries < 4 && best.cost > (stays(g) && tries < 2 ? 15 : 1e6); tries++) for (let k = 0; k < 90; k++) {
        // Along the back wall too for whoever's staying, if there's nowhere by the side that a line of eight doesn't come to.
        const back = (elsewhere && r() < 0.5) || (stays(g) && tries === 1);
        const at = {
          x: back ? (2 * r() - 1) * x : elsewhere ? -x + 0.8 * r() : x - (stays(g) ? 0.8 : Math.min(2 * x, DEEP * (1 + tries / 2))) * r(),
          z: back ? -z + 0.8 * r() : -z + (z + half.z * (0.3 + 0.15 * tries)) * r(),
        };
        if (Math.abs(at.x) + ring > seenAt(half, at.z) - 0.2 + 0.4 * tries) {
          // Out of the stage's sight: as near to the wall as it sees.
          at.x = Math.sign(at.x) * (seenAt(half, at.z) - 0.2 + 0.4 * tries - ring);
        }
        if (stays(g) && inTheWay(at, size)) continue;
        if (mids.some((m) => Math.hypot(m.x - at.x, m.z - at.z) < m.r + size + 0.6 - 0.18 * tries)) continue;
        // Past the end of a line of eight is the last place to stand all night, and better than out of sight.
        const cost = (stays(g) && inLine(at, size) ? 20 : 0) + (elsewhere ? 0 : 0.5 * (x - at.x)) + 0.12 * Math.abs(at.z - near) + 1.6 * r();
        if (cost < best.cost) best = { cost, ...at };
      }
      const mid = { x: best.x, z: best.z };
      mids.push({ ...mid, r: size });
      const start = r() * 2 * Math.PI;
      g.forEach((who, k) => {
        const a = start + (k * 2 * Math.PI) / g.length;
        out[who] = g.length === 1
          ? { ...mid, yaw: Math.atan2(-mid.x, -mid.z) }
          : { x: mid.x + ring * Math.sin(a), z: mid.z + ring * Math.cos(a), yaw: wrap(a + Math.PI) };
      });
    }
    return out.map((p, i) => p ?? { x: 0, z: 0, yaw: i });
  };
  // Now and then there's no place left for a group: draw again until everyone has room.
  const tight = (spots: readonly Spot[]) => Math.max(0, ...spots.slice(homes.length).flatMap((p, k) => homes.map((h, i) => need(homes.length + k, i) + 0.05 - Math.hypot(p.x - h.x, p.z - h.z))), ...spots.flatMap((p, a) => spots.slice(0, a).map((q, b) => need(a, b) + 0.03 - Math.hypot(p.x - q.x, p.z - q.z))));
  let spots = draw();
  for (let k = 0; k < 40 && groups.length > 0 && tight(spots) > 0; k++) {
    const again = draw();
    if (tight(again) < tight(spots)) spots = again;
  }
  return { spots, groups: [...kept.map(({ g }) => g), ...groups] };
}

/** Where every dancer stands in their square. */
export const homesOf = (floor: Pick<Floor, "sets" | "places">): Spot[] => floor.sets.flatMap((s, k) => s.shapes.map((_, i): Spot => { const p = homeOf(s, i); const at = nth(floor.places, k); return { x: p.x + at.x, z: p.z + at.z, yaw: p.yaw }; }));

/** The nearest any two of these get, middle to middle (m). */
export function roomBetween(shapes: readonly CharacterBodyShape[]): number[][] {
  const parts = shapes.map((s) => rigidParts(s));
  return parts.map((a) => parts.map((b) => lateralClearance(a, b) + ROOM));
}

/** Somewhere to stand by a group, facing it, on the side toward the middle of the floor if there's room there. */
export function byGroup(me: number, c: { x: number; z: number }, others: readonly (Spot | undefined)[], need: (i: number, j: number) => number, fits: (p: Spot) => boolean = () => true): Spot | undefined {
  const inward = Math.atan2(-c.x, -c.z);
  for (let out = 0.9; out < 3; out += 0.15) for (let k = 0; k <= 20; k++) {
    const a = inward + 0.16 * Math.ceil(k / 2) * (k % 2 === 0 ? 1 : -1);
    const spot = { x: c.x + out * Math.sin(a), z: c.z + out * Math.cos(a), yaw: wrap(a + Math.PI) };
    if (fits(spot) && others.every((p, j) => p === undefined || j === me || Math.hypot(p.x - spot.x, p.z - spot.z) > need(me, j) + 0.1)) return spot;
  }
  return undefined;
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

/** The whole of squaring up, from where they're chatting to the last dancer home. The same `seed` gives the same walk. */
export function squaringUp(floor: Floor, watchers: readonly CharacterBodyShape[], seed: number, crowd: Crowd = gathering(floor, watchers, seed)): SquaringUp {
  // About one evening in a hundred somebody gets boxed in by the crowd: that one's thrown away and drawn again.
  let up = evening(floor, watchers, seed, crowd);
  for (let k = 1; k < 6 && up.stuck > 0; k++) up = evening(floor, watchers, seed + 100_000 * k, crowd);
  return up;
}

function evening(floor: Floor, watchers: readonly CharacterBodyShape[], seed: number, { spots: start }: Crowd): SquaringUp {
  const r = rng(seed);
  const homes = homesOf(floor);
  const shapes = [...floor.sets.flatMap((s) => s.shapes), ...watchers];
  const table = roomBetween(shapes).map((row, i) => row.map((room, j) => {
    const p = homes[i];
    const q = homes[j];
    return i !== j && p !== undefined && q !== undefined ? Math.min(room, Math.hypot(p.x - q.x, p.z - q.z) - 1e-4) : room;
  }));
  const need = (i: number, j: number) => nth(nth(table, i), j);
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
      if (step(p, i, goal, p.way, now, need, t, r) && p.home < 0) { p.home = t; done = t; }
    });
    at.forEach((track, i) => { const p = nth(now, i); if (i < homes.length) track.push([p.x, p.z, p.yaw, p.gone]); });
  }
  const lost = now.map((p, i) => p.home < 0 || (i < homes.length && (!p.there || p.goal !== homes[i])));
  const stuck = lost.filter(Boolean).length;
  now.forEach((p, i) => { const h = homes[i]; if (nth(lost, i) && h !== undefined) { nth(at, i).push([h.x, h.z, h.yaw, p.gone]); if (p.home < 0) { p.home = t; done = t; } } });
  return { walks: now.map((p, i) => ({ at: nth(at, i), home: p.home })), watchers, room: table, greetings, talks, done, over: t, stuck };
}

/** Hurrying: how fast (m/s), and after how long anyone still not home is put there (s). */
const HURRY = 2.8;
const SOON = 15;
/**
 * There's a call, `since` seconds into squaring up: whoever isn't home drops what they're doing and hurries there, from where they are.
 * Everything up to now stays as it was. Talk tails off, and a greeting that's begun is left in the list, for its hands to be let go of.
 */
export function hurryHome(up: SquaringUp, since: number, seed: number): SquaringUp {
  let next = hurrying(up, since, seed);
  for (let k = 1; k < 6 && next.stuck > 0; k++) next = hurrying(up, since, seed + 100_000 * k);
  return next;
}
function hurrying(up: SquaringUp, since: number, seed: number): SquaringUp {
  const r = rng(seed);
  // On from the next place that's stored, so that nobody jumps.
  const from = Math.ceil(since / STEP - 1e-9);
  const dancers = up.walks.length - up.watchers.length;
  const need = (i: number, j: number) => nth(nth(up.room, i), j);
  const ends = up.walks.map(({ at }): Spot => { const [x, z, yaw] = nth(at, at.length - 1); return { x, z, yaw }; });
  const now = up.walks.map(({ at }, i) => {
    const [x, z, yaw, gone] = nth(at, Math.min(from, at.length - 1));
    const end = nth(ends, i);
    return { x, z, yaw, gone, vx: 0, vz: 0, held: 0, aside: 0, asideWay: 0, there: Math.hypot(x - end.x, z - end.z) < 1e-6 && Math.abs(wrap(yaw - end.yaw)) < 1e-6, pace: HURRY * (0.92 + 0.16 * r()) };
  });
  const [w, h] = [1 + Math.max(...now.map((p) => Math.abs(p.x))), 1 + Math.max(...now.map((p) => Math.abs(p.z)))];
  const way = now.map((p, i) => (p.there || i >= dancers ? undefined : routes(i, nth(ends, i), ends, need, w, h)));
  const at = up.walks.map((walk) => walk.at.slice(0, from + 1));
  const home = now.map((p): number => (p.there ? 0 : -1));
  let t = from * STEP;
  while (home.some((x) => x < 0) && t < since + SOON) {
    t += STEP;
    now.forEach((p, i) => {
      const go = way[i];
      if (go !== undefined && nth(home, i) < 0 && step(p, i, nth(ends, i), go, now, need, t, r)) home[i] = t;
      if (i < dancers && go !== undefined) nth(at, i).push([p.x, p.z, p.yaw, p.gone]);
    });
  }
  const stuck = home.filter((x) => x < 0).length;
  now.forEach((p, i) => { if (nth(home, i) < 0) { const end = nth(ends, i); nth(at, i).push([end.x, end.z, end.yaw, p.gone]); home[i] = t + STEP; } });
  const done = Math.max(from * STEP, ...home);
  return {
    ...up, stuck, done, over: done,
    // When they were first home, if they had been.
    walks: up.walks.map((walk, i) => ({ at: nth(at, i), home: walk.home <= since ? walk.home : Math.max(nth(home, i), from * STEP) })),
    greetings: up.greetings.filter((g) => g.from < since),
    talks: up.talks.filter((g) => g.from < since).map((g) => ({ ...g, lasts: Math.min(g.lasts, since + 0.4 - g.from) })),
  };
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
