/**
 * 🧪 **A courtesy turn's hands** (2026-12-29, exploratory), for any two bodies side by side: her left in his left in front of
 * them, and his right at the small of her back. Worked out directly, like `arm-turn.ts`. Nobody's arm is drawn out past what it
 * reaches: where he can't get to her back his hand goes toward it, on her near side. Some can't join left hands at all, across
 * someone broad with short arms, and they take hands side by side instead.
 */
import type { CharacterBodyShape } from "../services/body-shapes";
import { armMetrics, gripHeight } from "./arm-pose";
import { armDials, bent, hanging } from "./greeting";
import type { Spot } from "./square-set";
import { bodyOf, segSeg, type Body, type Vec } from "./whole-move";
import { backPoint } from "./whole-move-n";

/** Beats for a hand to come up, and to go down again. */
const UP = 0.8;
/** As far as an arm goes, in times its own length. */
const FAR = 1.05;

const ease = (u: number) => { const t = Math.min(1, Math.max(0, u)); return t * t * (3 - 2 * t); };
const mix = (a: number, b: number, u: number) => a + (b - a) * u;

/** The nearest to `to` this arm gets. */
function reached(body: Body, side: 0 | 1, to: Vec): Vec {
  const s = body.shoulder[side];
  const k = Math.min(1, (FAR * (body.upper0 + body.fore0)) / Math.max(1e-6, Math.hypot(to[0] - s[0], to[1] - s[1], to[2] - s[2])));
  return [s[0] + (to[0] - s[0]) * k, s[1] + (to[1] - s[1]) * k, s[2] + (to[2] - s[2]) * k];
}

/** Which way an elbow goes, for a left arm: down, out, or up. */
const POLES: readonly Vec[] = [[0.6, -1, -0.6], [1, -1, 0], [1.5, -0.3, 0], [1, 0.4, 0.3], [0.3, -1, 0.6], [1, -0.5, -1]];

/** As far as the two left hands may be from meeting (m). */
const SHORT = 0.05;

interface Clasp { /** How far short of it the two of them are. */ readonly short: number; /** From his middle toward his left, up from the floor, and ahead. */ readonly at: Vec; readonly poles: readonly [Vec, Vec] }
/** Where their left hands meet, `apart` from each other: in front of them where both reach, and neither arm goes into anybody. */
function claspFor([him, her]: readonly [Body, Body], [yh, yw]: readonly [number, number], usual: number, apart: number): Clasp {
  /** How far this arm goes into either of them, and how far short of the clasp it is; in his frame or hers. */
  const cost = (who: 0 | 1, at: Vec, pole: Vec): number => {
    const [body, y, x] = who === 0 ? [him, yh, 0] as const : [her, yw, apart] as const;
    const want: Vec = [at[0] + x, at[1] - y, at[2]];
    const to = reached(body, 0, want);
    const { e } = bent(body, 0, to, pole);
    const into = (b: Body, by: Vec) => {
      const [p, q]: [Vec, Vec] = [[e[0] + by[0], e[1] + by[1], e[2]], [to[0] + by[0], to[1] + by[1], to[2]]];
      return Math.max(0, body.forearmR + Math.max(b.torso.r - segSeg(p, q, b.torso.a, b.torso.b), b.head.r - segSeg(p, q, b.head.c, b.head.c)));
    };
    const other = who === 0 ? into(her, [apart, yh - yw, 0]) : into(him, [-apart, yw - yh, 0]);
    return Math.hypot(want[0] - to[0], want[1] - to[1], want[2] - to[2]) + into(body, [0, 0, 0]) + other;
  };
  const missing = (who: 0 | 1, at: Vec): number => {
    const want: Vec = who === 0 ? [at[0], at[1] - yh, at[2]] : [at[0] + apart, at[1] - yw, at[2]];
    const to = reached(who === 0 ? him : her, 0, want);
    return Math.hypot(want[0] - to[0], want[1] - to[1], want[2] - to[2]);
  };
  let best: Clasp & { cost: number } = { short: Infinity, at: [0, usual, 0], poles: [[0.6, -1, -0.6], [0.6, -1, -0.6]], cost: Infinity };
  const [from, to] = [her.shoulder[0][0] - apart, him.shoulder[0][0]];
  const front = Math.max(him.torso.r, her.torso.r);
  for (const up of [0, 0.1, -0.1, 0.2, 0.3]) for (const ahead of [0.14, 0.07, 0.22, 0.3]) for (let k = 0; k <= 8; k++) {
    const at: Vec = [mix(from, to, k / 8), usual + up, front + ahead];
    let sum = 0.04 * Math.abs(up) + 0.02 * Math.abs(ahead - 0.14) + 0.01 * Math.abs(k / 8 - 0.5);
    const poles: Vec[] = [];
    for (const who of [0, 1] as const) {
      if (sum >= best.cost) break;
      const costs = POLES.map((p, i) => cost(who, at, p) + 0.002 * i);
      const least = Math.min(...costs);
      poles.push(POLES[costs.indexOf(least)] ?? [0.6, -1, -0.6]);
      sum += least;
    }
    const [p, q] = poles;
    if (p !== undefined && q !== undefined && sum < best.cost) best = { short: missing(0, at) + missing(1, at), at, poles: [p, q], cost: sum };
  }
  return best;
}

/**
 * Where his right hand rests on her, from her middle, at his own height: the small of her back, or as much further round her side
 * as his arm needs to reach without going through her.
 */
function backFor([him, her]: readonly [Body, Body], up: number, apart: number): { readonly at: Vec; readonly pole: Vec } {
  const back = backPoint(her);
  const r = her.torso.r + him.forearmR;
  let best: { at: Vec; pole: Vec; cost: number } = { at: [0, back[1] - up, -r], pole: [-0.3, -1, -1], cost: Infinity };
  for (let k = 0; k <= 8; k++) {
    // Round from her back toward him, on her left.
    const round = (k / 8) * (Math.PI / 2);
    const at: Vec = [r * Math.sin(round), back[1] - up, her.torso.a[2] - r * Math.cos(round)];
    const want: Vec = [at[0] - apart, at[1], at[2]];
    const to = reached(him, 1, want);
    for (const pole of [[-0.3, -1, -1], [-0.2, -0.3, -1], [-1, -1, 0], [-1, 0.2, -1]] as const) {
      const { e } = bent(him, 1, to, pole);
      const into = (b: Body, x: number, y: number) => { const [p, q]: [Vec, Vec] = [[e[0] + x, e[1] + y, e[2]], [to[0] + x, to[1] + y, to[2]]]; return Math.max(0, him.forearmR - 0.01 + b.torso.r - segSeg(p, q, b.torso.a, b.torso.b)); };
      const cost = Math.hypot(want[0] - to[0], want[1] - to[1], want[2] - to[2]) + 2 * into(her, apart, up) + 2 * into(him, 0, 0) + 0.03 * round;
      if (cost < best.cost) best = { at, pole, cost };
    }
  }
  return best;
}

export interface CourtesyUse { readonly side: 0 | 1; readonly from: number; readonly to: number; readonly dials: (beat: number, d: number) => Record<string, number> }

/**
 * His arms and hers, held from `join` to `release`. `where` is the two of them, him first; `free` is when his right hand is done
 * with what it did before. Null if their left hands can't meet.
 */
export function courtesyHold([his, hers]: readonly [CharacterBodyShape, CharacterBodyShape], where: (beat: number) => readonly [Spot, Spot], join: number, release: number, free: number): readonly [readonly CourtesyUse[], readonly CourtesyUse[]] | null {
  const [him, her] = [bodyOf(his), bodyOf(hers)];
  const [mh, mw] = [armMetrics(his), armMetrics(hers)];
  const height = gripHeight(mh, mw);
  const apartAt = (beat: number) => { const [p, q] = where(Math.min(release, Math.max(join, beat))); return Math.hypot(p.x - q.x, p.z - q.z); };
  // Picked for how near they are as they turn, and moved with him and her as they close in and open out.
  const near = apartAt((join + release) / 2);
  const { at: hand, poles, short } = claspFor([him, her], [mh.rigOriginY, mw.rigOriginY], height, near);
  if (short > SHORT) return null;
  const across = (beat: number) => hand[0] - ((apartAt(beat) - near) * (him.shoulder[0][0] - hand[0])) / Math.max(1e-6, near + him.shoulder[0][0] - her.shoulder[0][0]);
  const arm = (body: Body, side: 0 | 1, at: (beat: number) => Vec, pole: Vec, start: number): CourtesyUse => ({
    side, from: start - UP, to: release + UP,
    dials: (beat, d) => {
      const out = ease((beat - start + UP) / UP) * ease((release + UP - beat) / UP);
      if (out <= 0) return {};
      const [hang, to] = [hanging(body, side), reached(body, side, at(beat))];
      // Out to its own side on the way, clear of the hip.
      const swing = (side === 0 ? 0.1 : -0.1) * Math.sin(Math.PI * out);
      return armDials(body, side, [mix(hang[0], to[0], out) + swing, mix(hang[1], to[1], out), mix(hang[2], to[2], out)], pole, d);
    },
  });
  const rest = backFor([him, her], mh.rigOriginY - mw.rigOriginY, near);
  const onBack = (beat: number): Vec => [rest.at[0] - apartAt(beat), rest.at[1], rest.at[2]];
  return [
    [
      arm(him, 0, (beat) => [across(beat), hand[1] - mh.rigOriginY, hand[2]], poles[0], join),
      arm(him, 1, onBack, rest.pole, Math.max(join, free + UP)),
    ],
    [arm(her, 0, (beat) => [across(beat) + apartAt(beat), hand[1] - mw.rigOriginY, hand[2]], poles[1], join)],
  ];
}
