/**
 * 🧪 **The pull by** (2026-12-28, exploratory): two dancers facing each other take right hands, or left, walk past, and let go
 * before they're level. Worked out directly from the two bodies and wherever the call walks them, so it's ready for any two
 * people at once and any call can use it: nothing is solved, and nothing is looked up.
 *
 * It's a handshake on the move (`greeting.ts`), under Ryan's rules for a held arm (ADR-1037): the elbow bent, any stretch the
 * same for both, the hand in front. The clasp is on the line between their two shoulders, nearer whoever reaches less far.
 */
import type { CharacterBodyShape } from "../services/body-shapes";
import { armMetrics, gripHeight } from "./arm-pose";
import { armDials, bent, hanging } from "./greeting";
import type { Spot } from "./square-set";
import { bodyOf, segSeg, type Body, type Vec } from "./whole-move";

/** They let go this long before they're level (beats): "hands should be dropped before bodies cross a common plane" (CALLERLAB). */
export const LET_GO = 0.12;
/** Nobody's hand trails behind them: this far in front at the least (m), and they let go sooner for it, by up to this (beats). */
const AHEAD = 0.06;
const SOONER = 0.3;
/** The least they hold for, the most, and how long the hand takes to come up and to go down again (beats). */
const LEAST = 0.45;
/** Two who'd have to stretch for that hold on for less, down to this. */
const BRIEF = 0.3;
/** And two who'd still be drawn out past this, in times an arm's length, only touch hands as they go by, for this long (beats). */
const FAR = 1.3;
const TOUCH = 0.16;
const MOST = 0.9;
const UP = 0.6;
const DOWN = 0.7;
/** As far as an arm goes with its elbow still bent, in times its own length. */
const BENT = 0.93;

export interface PullBy {
  /** When their hands are together, in the paths' beats. */
  readonly join: number;
  readonly release: number;
  /** How far the arms are drawn out at the worst of it: 1 or less is no stretch. */
  readonly stretch: number;
  /** Which arm. */
  readonly side: 0 | 1;
  /** Where dancer 0 or 1 has that hand, in their own frame, and how much of the way there it is (0 hanging, 1 there). */
  readonly at: (who: 0 | 1, beat: number) => { readonly hand: Vec; readonly out: number } | null;
}

const smooth = (u: number) => { const t = Math.min(1, Math.max(0, u)); return t * t * (3 - 2 * t); };
const sub = (a: Vec, b: Vec): Vec => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];

/** From a dancer's own frame to the floor, and back. */
const toFloor = (p: Vec, s: Spot): Vec => [s.x + p[0] * Math.cos(s.yaw) + p[2] * Math.sin(s.yaw), p[1], s.z + p[2] * Math.cos(s.yaw) - p[0] * Math.sin(s.yaw)];
const toOwn = (p: Vec, s: Spot): Vec => { const [x, z] = [p[0] - s.x, p[2] - s.z]; return [x * Math.cos(s.yaw) - z * Math.sin(s.yaw), p[1], x * Math.sin(s.yaw) + z * Math.cos(s.yaw)]; };

/** How far the clasp goes from halfway between their elbows to miss a head (m). */
const HEIGHTS = [0, -0.08, -0.16, -0.24, -0.32, 0.1, 0.2] as const;

/**
 * The pull by for these two, walking `where`, level with each other at `level`. A big head on a short dancer can be just where a
 * tall one's arm comes in, so of a few heights for the clasp it takes the one that goes into them least, for the least stretch.
 * They don't take hands before `soonest`.
 */
export function pullBy(shapes: readonly [CharacterBodyShape, CharacterBodyShape], hand: "left" | "right", where: (beat: number) => readonly [Spot, Spot], level: number, soonest = -Infinity): PullBy {
  let best: { cost: number; pull: PullBy } | undefined;
  for (const up of HEIGHTS) {
    const { pull, into } = clasped(shapes, hand, where, level, up, soonest);
    const cost = into + 0.3 * Math.max(0, pull.stretch - 1) + 0.03 * Math.abs(up);
    if (best === undefined || cost < best.cost - 1e-9) best = { cost, pull };
    if (into === 0 && pull.stretch <= 1) break;
  }
  if (best === undefined) throw new RangeError("pullBy: no height to clasp at");
  return best.pull;
}

function clasped(shapes: readonly [CharacterBodyShape, CharacterBodyShape], hand: "left" | "right", where: (beat: number) => readonly [Spot, Spot], level: number, up: number, soonest: number): { pull: PullBy; into: number } {
  const side = hand === "left" ? 0 : 1;
  const bodies: readonly [Body, Body] = [bodyOf(shapes[0]), bodyOf(shapes[1])];
  const m = [armMetrics(shapes[0]), armMetrics(shapes[1])] as const;
  const height = gripHeight(m[0], m[1]) + up;
  const own = [bodies[0].upper0 + bodies[0].fore0, bodies[1].upper0 + bodies[1].fore0] as const;
  const share = own[0] / (own[0] + own[1]);
  // Palm to palm: each hand half a hand's thickness to its owner's side of the line between them.
  const thick = shapes.map((s) => s.hand.open.radius * s.hand.open.flattenZ) as [number, number];

  /** Each one's clasped hand, in their own frame, and how much of their arm's own length it takes. */
  const clasp = (beat: number, who: 0 | 1): { hand: Vec; needs: number } => {
    const at = where(beat);
    const [a, b] = [toFloor(bodies[0].shoulder[side], at[0]), toFloor(bodies[1].shoulder[side], at[1])];
    const [dx, dz] = [b[0] - a[0], b[2] - a[2]];
    const mid: Vec = [a[0] + dx * share, height - m[who].rigOriginY, a[2] + dz * share];
    const p = toOwn(mid, at[who]);
    const to: Vec = [p[0] + (side === 1 ? -thick[who] : thick[who]), p[1], p[2]];
    return { hand: to, needs: Math.hypot(...sub(to, bodies[who].shoulder[side])) / own[who] };
  };
  const needs = (beat: number) => Math.max(clasp(beat, 0).needs, clasp(beat, 1).needs);

  let release = level - LET_GO;
  while (release > level - LET_GO - SOONER && Math.min(clasp(release, 0).hand[2], clasp(release, 1).hand[2]) < AHEAD) release -= 0.02;
  let join = release - LEAST;
  while (join < release - BRIEF && needs(join) > 1.02) join += 0.02;
  while (join < release - TOUCH && needs(join) > FAR) join += 0.02;
  while (join <= release - LEAST && join - 0.02 > Math.max(release - MOST, soonest) && needs(join - 0.02) <= BENT) join -= 0.02;
  const steps = Array.from({ length: 21 }, (_, i) => join + ((release - join) * i) / 20);
  const reach = ([0, 1] as const).map((who) => Math.max(BENT, ...steps.map((b) => clasp(b, who).needs))) as [number, number];
  const last = [clasp(release, 0).hand, clasp(release, 1).hand] as const;

  const pull: PullBy = {
    join, release, side,
    stretch: Math.max(...steps.map(needs)),
    at: (who, beat) => {
      if (beat <= join - UP || beat >= release + DOWN) return null;
      if (beat >= release) return { hand: last[who], out: 1 - smooth((beat - release) / DOWN) };
      // On the way up it's going for where the other hand is, as far as it can yet.
      const { hand: to, needs: far } = clasp(beat, who);
      const s = bodies[who].shoulder[side];
      const k = Math.min(1, reach[who] / far);
      const d = sub(to, s);
      return { hand: k === 1 ? to : [s[0] + d[0] * k, s[1] + d[1] * k, s[2] + d[2] * k], out: smooth((beat - join + UP) / UP) };
    },
  };
  /** The deepest either arm goes into the other's head or body, on the way up, held, and on the way down. */
  let into = 0;
  for (let k = 0; k <= 10; k++) {
    const beat = join - 0.35 * UP + ((release + 0.35 * DOWN - join + 0.35 * UP) * k) / 10;
    const at = where(beat);
    for (const who of [0, 1] as const) {
      const h = handAt(pull, who, bodies[who], beat);
      if (h === null) continue;
      const other = who === 0 ? 1 : 0;
      const them = bodies[other];
      const [e, to] = [toFloor(bent(bodies[who], side, h, pole(side, 0.35)).e, at[who]), toFloor(h, at[who])];
      const head = toFloor(them.head.c, at[other]);
      into = Math.max(into, them.head.r + bodies[who].forearmR - segSeg(e, to, head, head), them.torso.r + bodies[who].forearmR - segSeg(e, to, toFloor(them.torso.a, at[other]), toFloor(them.torso.b, at[other])));
    }
  }
  return { pull, into };
}

/** Which way the elbow goes: down and back, and as far out as it takes to miss their own body. */
const POLES = [0.35, 0.8, 1.4, 2.4, 5] as const;
const deep = (body: Body, side: 0 | 1, hand: Vec, out: number): number =>
  body.torso.r + body.forearmR - segSeg(bent(body, side, hand, pole(side, out)).e, hand, body.torso.a, body.torso.b);
const pole = (side: 0 | 1, out: number): Vec => [side === 0 ? out : -out, -1, -1];
/** The pole for this arm the whole way through, so the elbow never jumps from one to another. */
function poleFor(p: PullBy, who: 0 | 1, body: Body): Vec {
  const beats = Array.from({ length: 13 }, (_, i) => p.join - UP + ((p.release + DOWN - p.join + UP) * i) / 12);
  const worst = (out: number) => Math.max(...beats.map((b) => { const h = handAt(p, who, body, b); return h === null ? -1 : deep(body, p.side, h, out); }));
  // Some bodies' arms hang against them, and no elbow does better than that.
  const hang = deep(body, p.side, hanging(body, p.side), 0.35);
  return pole(p.side, POLES.find((out) => worst(out) <= Math.max(0, hang) + 0.005) ?? POLES.reduce((a, b) => (worst(b) < worst(a) - 0.005 ? b : a)));
}
/** The hand on its way up, there, or on its way down: round their own body, not through it. */
function handAt(p: PullBy, who: 0 | 1, body: Body, beat: number): Vec | null {
  const now = p.at(who, beat);
  if (now === null || now.out <= 0) return null;
  const hang = hanging(body, p.side);
  const bow = Math.sin(Math.PI * now.out) * 0.12 * (p.side === 0 ? 1 : -1);
  const at = (i: 0 | 1 | 2) => hang[i] + (now.hand[i] - hang[i]) * now.out;
  return [at(0) + bow, at(1), at(2)];
}

/** One dancer's arm through a pull by, in dials for dancer `d`; none when the hand isn't out. */
export function pullArm(p: PullBy, who: 0 | 1, shape: CharacterBodyShape): (beat: number, d: number) => Record<string, number> {
  const body = bodyOf(shape);
  const elbow = poleFor(p, who, body);
  return (beat, d) => {
    const hand = handAt(p, who, body, beat);
    if (hand === null) return {};
    return { ...armDials(body, p.side, hand, elbow, d), [`${String(d)}.hand-${p.side === 0 ? "left" : "right"}.roll`]: 90 * (p.at(who, beat)?.out ?? 0) };
  };
}
/** Where the elbow and hand are, in the dancer's own frame, for checking what they run into. */
export function pullPoints(p: PullBy, who: 0 | 1, shape: CharacterBodyShape): (beat: number) => { readonly s: Vec; readonly e: Vec; readonly h: Vec } | null {
  const body = bodyOf(shape);
  const elbow = poleFor(p, who, body);
  return (beat) => { const h = handAt(p, who, body, beat); return h === null ? null : { s: body.shoulder[p.side], e: bent(body, p.side, h, elbow).e, h }; };
}
