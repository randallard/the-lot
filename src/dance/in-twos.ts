/**
 * 🧪 **What two dancers do as one** (2026-12-28, exploratory): everything into, in and out of a wave. Stepping up to it, turning
 * half round by a hand, a Run, and couples bending a line or wheeling out of it are all one thing: two people whose middle goes
 * somewhere while they go round it. Worked out directly for any two bodies, and any two places to start and finish.
 */
import type { CallStep } from "square-one";
import type { CharacterBodyShape } from "../services/body-shapes";
import { armMetrics, gripHeight } from "./arm-pose";
import { bent, placedArm } from "./greeting";
import type { Spot } from "./square-set";
import { bodyOf, segSeg, type Body, type Vec } from "./whole-move";

type Figure = CallStep["figure"];
const FIGURES = ["step-to-wave", "touch", "wave-turn", "run", "bend", "wheel", "circulate", "extend", "single-circle"] as const satisfies readonly Figure[];
export type InTwos = (typeof FIGURES)[number];
export const inTwos = (figure: Figure): figure is InTwos => FIGURES.some((f) => f === figure);

/** A Wheel and Deal from facing lines, for the couple who end in front and the one behind: when they start for where they'll be and how long that takes, the same for the turn (0–1 of the call), and how far they
 * back off on the way (m). Found by trying them on dancers of all sizes, as nose to nose there's no room to step forward. */
const CROWDED = { front: { go: 0.2, going: 0.43, turn: 0.21, turning: 0.79, back: 0.74 }, behind: { go: 0.4, going: 0.4, turn: 0.16, turning: 0.63, back: 0.87 } } as const;
/** How far out somebody goes who turns back in from facing out, `far` being half the way across (m): the ends go well outside the centers, and nobody as far as a round half-circle, which is a long way in four beats. */
const bulge = (far: number) => Math.max(0.2, 0.9 * far - 0.12);
/** One place on round the set: straight ahead, or from facing out round to the far side, facing in. Which way that turns them, too. */
function placeOn(from: Spot, to: Spot): { way: 1 | -1 | 0; at: (g: number) => { x: number; z: number } } {
  const [cx, cz] = [(from.x + to.x) / 2, (from.z + to.z) / 2];
  if (Math.cos(to.yaw - from.yaw) > 0) return { way: 0, at: (g) => ({ x: mix(from.x, to.x, g), z: mix(from.z, to.z, g) }) };
  const far = Math.hypot(to.x - from.x, to.z - from.z) / 2;
  const way = Math.sin(Math.atan2(to.x - from.x, to.z - from.z) - from.yaw) > 0 ? 1 : -1;
  return { way, at: (g) => {
    const [c, out] = [Math.cos(Math.PI * g), bulge(far) * Math.sin(Math.PI * g)];
    return { x: cx + (from.x - cx) * c + out * Math.sin(from.yaw), z: cz + (from.z - cz) * c + out * Math.cos(from.yaw) };
  } };
}
/** Somebody circulating by themselves, or going ahead in an Extend. */
export function loneWalk(from: Spot, to: Spot): (u: number) => Middle {
  const { way, at } = placeOn(from, to);
  const turn = way === 0 ? short(from.yaw, to.yaw) : round(from.yaw, to.yaw, way);
  return (u) => ({ ...at(ease(u)), dx: 0, dz: 0, yaw: from.yaw + turn * ease(u) });
}

export interface Middle {
  /** The middle of the two of them, which is what moves when a formation opens out. */
  readonly x: number; readonly z: number;
  /** Where this dancer is from there, and the way they face. */
  readonly dx: number; readonly dz: number; readonly yaw: number;
}
/** Where each of two is, `u` (0–1) of the way through. */
export type TwoWalk = (who: 0 | 1, u: number) => Middle;

const ease = (u: number) => { const t = Math.min(1, Math.max(0, u)); return t * t * (3 - 2 * t); };
const mix = (a: number, b: number, u: number) => a + (b - a) * u;
/** From one angle to another going round by `way` (1 is to the left, −1 to the right), all the way round rather than not at all. */
function round(from: number, to: number, way: 1 | -1): number {
  const by = (((to - from) * way) % (2 * Math.PI) + 4 * Math.PI) % (2 * Math.PI);
  return way * (by < 1e-6 ? 2 * Math.PI : by > 2 * Math.PI - 1e-6 ? 0 : by);
}
/** The short way. */
const short = (from: number, to: number) => { const by = round(from, to, 1); return by > Math.PI + 1e-6 ? by - 2 * Math.PI : by; };

/**
 * These two through `figure`, from where they are to where it leaves them. `close` is how far apart they are with hands joined,
 * and `room` what it takes to pass.
 */
export function twoWalk(figure: InTwos, hand: "left" | "right" | "none", from: readonly [Spot, Spot], to: readonly [Spot, Spot], close: number, room: number): TwoWalk {
  const mid = ([a, b]: readonly [Spot, Spot]) => ({ x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 });
  const [m0, m1] = [mid(from), mid(to)];
  /** Which way the first is from the second, and how far. */
  const rel = ([a, b]: readonly [Spot, Spot]) => ({ angle: Math.atan2(a.x - b.x, a.z - b.z), far: Math.hypot(a.x - b.x, a.z - b.z) });
  const [r0, r1] = [rel(from), rel(to)];
  const turned = (who: 0 | 1, way?: 1 | -1) => (way === undefined ? short(from[who].yaw, to[who].yaw) : round(from[who].yaw, to[who].yaw, way));

  if (figure === "wheel") {
    // Forward, then half round whoever's in the middle of the line, who turns on the spot.
    const pivot = Math.hypot(from[0].x - to[0].x, from[0].z - to[0].z) < Math.hypot(from[1].x - to[1].x, from[1].z - to[1].z) ? 0 : 1;
    const end = pivot === 0 ? 1 : 0;
    const [c0, c1, e0] = [from[pivot], to[pivot], from[end]];
    // Round toward the middle of the line: the way that takes the end dancer in front.
    const out = Math.atan2(e0.x - c0.x, e0.z - c0.z);
    const way = Math.sin(c0.yaw - out) > 0 ? 1 : -1;
    const sweep = round(out, Math.atan2(to[end].x - c1.x, to[end].z - c1.z), way);
    const [far0, far1] = [Math.hypot(e0.x - c0.x, e0.z - c0.z), Math.hypot(to[end].x - c1.x, to[end].z - c1.z)];
    const outward = Math.hypot(c1.x, c1.z) > Math.hypot(c0.x, c0.z);
    const ahead = (p: Spot) => p.x * Math.sin(from[0].yaw) + p.z * Math.cos(from[0].yaw);
    // In lines that face each other everybody turns into the same space, so they back away from each other as they wheel. `CROWDED` has when.
    const crowded = ahead(c0) < 0 && ahead(c1) - ahead(c0) < 0.3;
    const backs = crowded && ahead(c1) - ahead(c0) < -0.3;
    return (who, u) => {
      // The couple going out goes first, and the one coming in follows them round, clear of the other line's.
      const t = backs ? CROWDED.front : CROWDED.behind;
      const [go, g] = crowded ? [ease((u - t.go) / t.going), ease((u - t.turn) / t.turning)] : [ease(outward ? 1.6 * u : 2.8 * u - 1.8), ease((u - 0.12) / 0.88)];
      const step = crowded ? -t.back * Math.sin(Math.PI * Math.min(1, Math.max(0, u))) : 0;
      const angle = out + sweep * g;
      const far = mix(mix(far0, far1, g), close, Math.sin(Math.PI * g) ** 2);
      const [cx, cz] = [mix(c0.x, c1.x, go), mix(c0.z, c1.z, go)];
      // From their middle, so that opening out keeps the two of them hand in hand.
      const [hx, hz] = [(far / 2) * Math.sin(angle), (far / 2) * Math.cos(angle)];
      const side = who === pivot ? -1 : 1;
      return { x: cx + hx + step * Math.sin(from[0].yaw), z: cz + hz + step * Math.cos(from[0].yaw), dx: side * hx, dz: side * hz, yaw: from[who].yaw + turned(who, way) * g };
    };
  }

  if (figure === "circulate") {
    // A couple goes as one, side by side all the way.
    const { way, at } = placeOn({ ...m0, yaw: from[0].yaw }, { ...m1, yaw: to[0].yaw });
    const sweep = way === 0 ? short(r0.angle, r1.angle) : round(r0.angle, r1.angle, way);
    return (who, u) => {
      const g = ease(u);
      const [angle, half] = [r0.angle + sweep * g, (who === 0 ? 0.5 : -0.5) * mix(r0.far, r1.far, g)];
      return { ...at(g), dx: half * Math.sin(angle), dz: half * Math.cos(angle), yaw: from[who].yaw + (way === 0 ? turned(who) : turned(who, way)) * g };
    };
  }

  if (figure === "run") {
    // The first goes forward and round; the second steps across, a little out of the way.
    const along = { x: Math.sin(r0.angle), z: Math.cos(r0.angle) };
    const way = Math.sin(r0.angle + Math.PI - from[0].yaw) > 0 ? 1 : -1;
    const ahead = { x: Math.sin(from[0].yaw), z: Math.cos(from[0].yaw) };
    const by = Math.max(room, 0.6 * r0.far);
    return (who, u) => {
      const g = mix(u, ease(u), 0.7);
      const angle = Math.PI * g;
      const across = (mix(r0.far, r1.far, g) / 2) * Math.cos(angle) * (who === 0 ? 1 : -1);
      const out = by * Math.sin(angle) * (who === 0 ? 0.68 : -0.32);
      const now = { x: along.x * across + ahead.x * out, z: along.z * across + ahead.z * out };
      return { x: mix(m0.x, m1.x, ease(u)), z: mix(m0.z, m1.z, ease(u)), dx: now.x, dz: now.z, yaw: from[who].yaw + (who === 0 ? turned(0, way) : turned(1)) * g };
    };
  }

  // By the right is round to the right, and so is circling to the left, face to face.
  const way = hand === "left" ? 1 : -1;
  const sweep = figure === "bend" ? short(r0.angle, r1.angle) : round(r0.angle, r1.angle, way);
  return (who, u) => {
    const g = ease(u);
    const angle = r0.angle + sweep * g;
    // Face to face they're further apart than hand in hand; and they come in to turn.
    const far = mix(mix(r0.far, r1.far, g), Math.min(close, r0.far, r1.far), figure === "step-to-wave" ? 0 : Math.sin(Math.PI * g) ** 0.8);
    const facing = figure === "touch" ? ease((u - 0.35) / 0.65) : g;
    const side = who === 0 ? 0.5 : -0.5;
    return {
      x: mix(m0.x, m1.x, g), z: mix(m0.z, m1.z, g), dx: side * far * Math.sin(angle), dz: side * far * Math.cos(angle),
      yaw: from[who].yaw + (figure === "wave-turn" || figure === "single-circle" ? turned(who, way) : turned(who)) * facing,
    };
  };
}

/** Beats for a hand to come up, and to go down again. */
export const UP = 0.7;
/** Heights to try for the hands, from the usual one (m), and ways for an elbow to go: out, down and back. The nearer the front, the better. */
const HEIGHTS = [0, -0.1, 0.1, -0.2, 0.2, -0.3, -0.4, 0.3] as const;
const POLES: readonly Vec[] = [[0.5, -1, -0.5], [1, -1, 0], [1, -0.5, -1], [0.3, -1, 0.6], [1.5, 0, -0.3], [1, 0.3, 0.5], [0.2, -0.3, -1], [0.2, -0.3, 1]];
/** As far as an arm goes before it lets the other hand be a little way off, in times its own length. */
const FAR = 1.12;

type Dials = (beat: number, d: number) => Record<string, number>;
type Pair<T> = readonly [T, T];
export const toOwn = (p: Vec, s: Spot): Vec => { const [x, z] = [p[0] - s.x, p[2] - s.z]; return [x * Math.cos(s.yaw) - z * Math.sin(s.yaw), p[1], x * Math.sin(s.yaw) + z * Math.cos(s.yaw)]; };
export const toFloor = (p: Vec, s: Spot): Vec => [s.x + p[0] * Math.cos(s.yaw) + p[2] * Math.sin(s.yaw), p[1], s.z + p[2] * Math.cos(s.yaw) - p[0] * Math.sin(s.yaw)];

const plus = (p: Vec, q: Vec): Vec => [p[0] + q[0], p[1] + q[1], p[2] + q[2]];
const minus = (p: Vec, q: Vec): Vec => [p[0] - q[0], p[1] - q[1], p[2] - q[2]];
/** Half an arm, `long` when it hangs, `u` of the way from hanging to `to`, swung evenly. */
export function swung(to: Vec, long: number, u: number): Vec {
  const far = Math.max(1e-6, Math.hypot(...to));
  const angle = Math.acos(Math.max(-1, Math.min(1, -to[1] / far)));
  const flat = Math.hypot(to[0], to[2]);
  const [x, z] = flat < 1e-6 ? [0, 1] : [to[0] / flat, to[2] / flat];
  const k = mix(long, far, u);
  return [x * Math.sin(angle * u) * k, -Math.cos(angle * u) * k, z * Math.sin(angle * u) * k];
}

/** How two people hold a hand: how high, and which way each one's elbow goes. */
export interface Grip { readonly height: number; readonly poles: Pair<number> }
/** The two of them, and which of their arms: what a hand held between them is worked out from. */
function between(shapes: Pair<CharacterBodyShape>, sides: Pair<0 | 1>) {
  const metrics = [armMetrics(shapes[0]), armMetrics(shapes[1])] as const;
  const bodies = [bodyOf(shapes[0]), bodyOf(shapes[1])] as const;
  const long = [bodies[0].upper0 + bodies[0].fore0, bodies[1].upper0 + bodies[1].fore0] as const;
  const thick = shapes.map((s) => s.hand.open.radius * s.hand.open.flattenZ) as [number, number];
  /** Where this one's hand is, in their own frame: between the two shoulders, nearer whoever has the shorter arm. */
  const held = (who: 0 | 1, at: Pair<Spot>, height: number): Vec => {
    const [a, b] = [toFloor(bodies[0].shoulder[sides[0]], at[0]), toFloor(bodies[1].shoulder[sides[1]], at[1])];
    const share = long[0] / (long[0] + long[1]);
    const p = toOwn([a[0] + (b[0] - a[0]) * share, height - metrics[who].rigOriginY, a[2] + (b[2] - a[2]) * share], at[who]);
    const s = bodies[who].shoulder[sides[who]];
    const own: Vec = [p[0] + (sides[who] === 0 ? -thick[who] : thick[who]), p[1], p[2]];
    const k = Math.min(1, (FAR * long[who]) / Math.hypot(own[0] - s[0], own[1] - s[1], own[2] - s[2]));
    return [s[0] + (own[0] - s[0]) * k, s[1] + (own[1] - s[1]) * k, s[2] + (own[2] - s[2]) * k];
  };
  const pole = (who: 0 | 1, i: number): Vec => { const p = POLES[i] ?? [0.5, -1, -0.5]; return [sides[who] === 0 ? p[0] : -p[0], p[1], p[2]]; };
  return { metrics, bodies, held, pole };
}

/**
 * The grip for these two, over the places they'll hold it. `up` is Hands Up, as in a wave, about as high as the shorter one's
 * shoulder (CALLERLAB's styling); a couple's hands are down where they both reach. Bodies differ, so of a few heights and ways
 * to bend an elbow it takes the ones that go into the two of them least.
 */
export function gripOf(shapes: Pair<CharacterBodyShape>, sides: Pair<0 | 1>, up: boolean, places: readonly Pair<Spot>[]): Grip {
  const { metrics, bodies, held, pole } = between(shapes, sides);
  const shoulder = (who: 0 | 1) => metrics[who].rigOriginY + bodies[who].shoulder[0][1];
  const usual = up ? Math.min(shoulder(0), shoulder(1)) - 0.06 : gripHeight(...metrics);
  /** At the worst of it, and all the way. */
  const overall = (all: readonly number[]) => Math.max(...all) + all.reduce((a, b) => a + b, 0) / all.length;
  /** How far this arm goes into them, or the one they're holding. */
  const into = (who: 0 | 1, height: number, i: number): number => overall(places.map((at) => {
    const hand = held(who, at, height);
    const { e } = bent(bodies[who], sides[who], hand, pole(who, i));
    const other = who === 0 ? 1 : 0;
    const [fe, fh] = [toFloor(e, at[who]), toFloor(hand, at[who])];
    const lift = metrics[who].rigOriginY - metrics[other].rigOriginY;
    const [oe, oh] = [toOwn([fe[0], fe[1] + lift, fe[2]], at[other]), toOwn([fh[0], fh[1] + lift, fh[2]], at[other])];
    const depth = (b: Body, x: Vec, y: Vec) => Math.max(b.head.r - segSeg(x, y, b.head.c, b.head.c), b.torso.r - segSeg(x, y, b.torso.a, b.torso.b)) + bodies[who].forearmR;
    // An arm in line with the way its elbow points turns right over at the least move.
    const [p, s] = [pole(who, i), bodies[who].shoulder[sides[who]]];
    const d = minus(hand, s);
    const inLine = Math.abs(p[0] * d[0] + p[1] * d[1] + p[2] * d[2]) / Math.max(1e-6, Math.hypot(...p) * Math.hypot(...d));
    return Math.max(0, depth(bodies[who], e, hand)) + Math.max(0, depth(bodies[other], oe, oh)) + 0.3 * Math.max(0, inLine - 0.9);
  }));
  /** How far short of each other's hand they come, reaching as far as they do. */
  const apart = (height: number): number => overall(places.map((at) => {
    const [p, q] = [toFloor(held(0, at, height), at[0]), toFloor(held(1, at, height), at[1])];
    return Math.max(0, Math.hypot(p[0] - q[0], p[1] + metrics[0].rigOriginY - q[1] - metrics[1].rigOriginY, p[2] - q[2]) - 0.05);
  }));
  let best = { cost: Infinity, height: usual, poles: [0, 0] as [number, number] };
  for (const by of HEIGHTS) {
    const poles: [number, number] = [0, 0];
    let cost = 0.04 * Math.abs(by) + 0.5 * apart(usual + by);
    if (cost >= best.cost) continue;
    for (const who of [0, 1] as const) {
      const costs = POLES.map((_, i) => into(who, usual + by, i) + 0.002 * i);
      poles[who] = costs.indexOf(Math.min(...costs));
      cost += Math.min(...costs);
    }
    if (cost < best.cost - 1e-9) best = { cost, height: usual + by, poles };
    if (cost < 0.005) break;
  }
  return best;
}

/**
 * Two hands held from `join` to `release`, wherever the two of them go: by each one's arm on `sides`. A hand they already have is
 * held from −∞, and one they keep, to ∞. The grip is picked for the way they go, unless there's one they're keeping. `lift` is
 * how long the hand takes to come up, and to go down.
 */
export function holding(shapes: Pair<CharacterBodyShape>, sides: Pair<0 | 1>, up: boolean, where: (beat: number) => Pair<Spot>, join: number, release: number, grip: Grip = gripOf(shapes, sides, up, [0, 0.33, 0.67, 1].map((u) => where(mix(join, release, u)))), lift = UP): Pair<Dials> {
  const { bodies, held, pole } = between(shapes, sides);
  const arm = (who: 0 | 1): Dials => {
    const [body, side] = [bodies[who], sides[who]];
    const elbow = pole(who, grip.poles[who]);
    return (beat, d) => {
      const out = ease((beat - join + lift) / lift) * ease((release + lift - beat) / lift);
      if (out <= 0) return {};
      // On its way up it goes where it'll be taken, and on its way down it comes from where it was let go, not after someone who's leaving.
      const to = held(who, where(Math.min(release, Math.max(join, beat))), grip.height);
      const { e } = bent(body, side, to, elbow);
      if (out >= 1) return placedArm(body, side, e, to, d);
      // Each half of the arm swings from hanging. Bending it to a hand on its way instead turns the elbow right over in a frame, wherever that hand passes in line with the way the elbow points.
      const s = body.shoulder[side];
      const at = plus(s, swung(minus(e, s), body.upper0, out));
      return placedArm(body, side, at, plus(at, swung(minus(to, e), body.fore0, out)), d);
    };
  };
  return [arm(0), arm(1)];
}
