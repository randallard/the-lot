/**
 * 🧪 **What two dancers do as one** (2026-12-28, exploratory): everything into, in and out of a wave. Stepping up to it, turning
 * half round by a hand, a Run, and couples bending a line or wheeling out of it are all one thing: two people whose middle goes
 * somewhere while they go round it. Worked out directly for any two bodies, and any two places to start and finish.
 */
import type { CallStep } from "square-one";
import type { CharacterBodyShape } from "../services/body-shapes";
import { armMetrics, gripHeight } from "./arm-pose";
import { armDials, bent, hanging } from "./greeting";
import type { Spot } from "./square-set";
import { bodyOf, segSeg, type Body, type Vec } from "./whole-move";

type Figure = CallStep["figure"];
const FIGURES = ["step-to-wave", "touch", "wave-turn", "run", "bend", "wheel"] as const satisfies readonly Figure[];
export type InTwos = (typeof FIGURES)[number];
export const inTwos = (figure: Figure): figure is InTwos => FIGURES.some((f) => f === figure);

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
    return (who, u) => {
      // The couple going out goes first, and the one coming in follows them round, clear of the other line's.
      const [go, g] = [ease(outward ? 1.6 * u : 2.8 * u - 1.8), ease((u - 0.12) / 0.88)];
      const angle = out + sweep * g;
      const far = mix(mix(far0, far1, g), close, Math.sin(Math.PI * g) ** 2);
      const [cx, cz] = [mix(c0.x, c1.x, go), mix(c0.z, c1.z, go)];
      // From their middle, so that opening out keeps the two of them hand in hand.
      const [hx, hz] = [(far / 2) * Math.sin(angle), (far / 2) * Math.cos(angle)];
      const side = who === pivot ? -1 : 1;
      return { x: cx + hx, z: cz + hz, dx: side * hx, dz: side * hz, yaw: from[who].yaw + turned(who, way) * g };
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

  // By the right is round to the right.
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
      yaw: from[who].yaw + (figure === "wave-turn" ? turned(who, way) : turned(who)) * facing,
    };
  };
}

/** Beats for a hand to come up, and to go down again. */
const UP = 0.7;
/** Heights to try for the hands, from the usual one (m), and ways for an elbow to go: out, down and back. The nearer the front, the better. */
const HEIGHTS = [0, -0.1, 0.1, -0.2, 0.2, -0.3, -0.4, 0.3] as const;
const POLES: readonly Vec[] = [[0.5, -1, -0.5], [1, -1, 0], [1, -0.5, -1], [0.3, -1, 0.6], [1.5, 0, -0.3], [1, 0.3, 0.5], [0.2, -0.3, -1], [0.2, -0.3, 1]];
/** As far as an arm goes before it lets the other hand be a little way off, in times its own length. */
const FAR = 1.12;

type Dials = (beat: number, d: number) => Record<string, number>;
type Pair<T> = readonly [T, T];
const toOwn = (p: Vec, s: Spot): Vec => { const [x, z] = [p[0] - s.x, p[2] - s.z]; return [x * Math.cos(s.yaw) - z * Math.sin(s.yaw), p[1], x * Math.sin(s.yaw) + z * Math.cos(s.yaw)]; };
const toFloor = (p: Vec, s: Spot): Vec => [s.x + p[0] * Math.cos(s.yaw) + p[2] * Math.sin(s.yaw), p[1], s.z + p[2] * Math.cos(s.yaw) - p[0] * Math.sin(s.yaw)];

/**
 * Two hands held from `join` to `release`, wherever the two of them go: by each one's arm on `sides`. `up` is Hands Up, as in a
 * wave, about as high as the shorter one's shoulder (CALLERLAB's styling); a couple's hands are down where they both reach.
 * Bodies differ, so of a few heights and ways to bend an elbow it takes the ones that go into the two of them least.
 */
export function holding(shapes: Pair<CharacterBodyShape>, sides: Pair<0 | 1>, up: boolean, where: (beat: number) => Pair<Spot>, join: number, release: number): Pair<Dials> {
  const metrics = [armMetrics(shapes[0]), armMetrics(shapes[1])] as const;
  const bodies = [bodyOf(shapes[0]), bodyOf(shapes[1])] as const;
  const long = [bodies[0].upper0 + bodies[0].fore0, bodies[1].upper0 + bodies[1].fore0] as const;
  const shoulder = (who: 0 | 1) => metrics[who].rigOriginY + bodies[who].shoulder[0][1];
  const usual = up ? Math.min(shoulder(0), shoulder(1)) - 0.06 : gripHeight(...metrics);
  const thick = shapes.map((s) => s.hand.open.radius * s.hand.open.flattenZ) as [number, number];
  /** Where this one's hand is on the floor plan when it's held: between the two shoulders, nearer whoever has the shorter arm. */
  const held = (who: 0 | 1, beat: number, height: number): Vec => {
    const at = where(beat);
    const [a, b] = [toFloor(bodies[0].shoulder[sides[0]], at[0]), toFloor(bodies[1].shoulder[sides[1]], at[1])];
    const share = long[0] / (long[0] + long[1]);
    const p = toOwn([a[0] + (b[0] - a[0]) * share, height - metrics[who].rigOriginY, a[2] + (b[2] - a[2]) * share], at[who]);
    const s = bodies[who].shoulder[sides[who]];
    const own: Vec = [p[0] + (sides[who] === 0 ? -thick[who] : thick[who]), p[1], p[2]];
    const k = Math.min(1, (FAR * long[who]) / Math.hypot(own[0] - s[0], own[1] - s[1], own[2] - s[2]));
    return [s[0] + (own[0] - s[0]) * k, s[1] + (own[1] - s[1]) * k, s[2] + (own[2] - s[2]) * k];
  };
  const pole = (who: 0 | 1, p: Vec): Vec => [sides[who] === 0 ? p[0] : -p[0], p[1], p[2]];
  /** How far this arm goes into them, or the one they're holding, at the worst of it. */
  const beats = [0, 0.33, 0.67, 1].map((u) => mix(join, release, u));
  const into = (who: 0 | 1, height: number, p: Vec): number => Math.max(...beats.map((beat) => {
    const hand = held(who, beat, height);
    const { e } = bent(bodies[who], sides[who], hand, pole(who, p));
    const at = where(beat);
    const other = who === 0 ? 1 : 0;
    const [fe, fh] = [toFloor(e, at[who]), toFloor(hand, at[who])];
    const lift = metrics[who].rigOriginY - metrics[other].rigOriginY;
    const [oe, oh] = [toOwn([fe[0], fe[1] + lift, fe[2]], at[other]), toOwn([fh[0], fh[1] + lift, fh[2]], at[other])];
    const depth = (b: Body, x: Vec, y: Vec) => Math.max(b.head.r - segSeg(x, y, b.head.c, b.head.c), b.torso.r - segSeg(x, y, b.torso.a, b.torso.b)) + bodies[who].forearmR;
    return Math.max(0, depth(bodies[who], e, hand)) + Math.max(0, depth(bodies[other], oe, oh));
  }));
  let best = { cost: Infinity, height: usual, poles: [0, 0] as [number, number] };
  for (const by of HEIGHTS) {
    const poles: [number, number] = [0, 0];
    let cost = 0.04 * Math.abs(by);
    for (const who of [0, 1] as const) {
      const costs = POLES.map((p, i) => into(who, usual + by, p) + 0.002 * i);
      poles[who] = costs.indexOf(Math.min(...costs));
      cost += Math.min(...costs);
    }
    if (cost < best.cost - 1e-9) best = { cost, height: usual + by, poles };
    if (cost < 0.005) break;
  }
  const arm = (who: 0 | 1): Dials => {
    const [body, side] = [bodies[who], sides[who]];
    const hang = hanging(body, side);
    const elbow = pole(who, POLES[best.poles[who]] ?? [0.5, -1, -0.5]);
    return (beat, d) => {
      const out = ease((beat - join + UP) / UP) * ease((release + UP - beat) / UP);
      if (out <= 0) return {};
      const to = held(who, beat, best.height);
      // Round their own body on the way up and down, not through it.
      const [swing, front] = [(side === 0 ? 0.1 : -0.1) * Math.sin(Math.PI * out), (up ? 0.1 : 0) * Math.sin(Math.PI * out)];
      return armDials(body, side, [mix(hang[0], to[0], out) + swing, mix(hang[1], to[1], out), mix(hang[2], to[2], out) + front], elbow, d);
    };
  };
  return [arm(0), arm(1)];
}
