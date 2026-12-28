/**
 * 🧪 One couple's Star Thru, asked and answered (2026-12-26): his keyframes and a torso change in, a
 * bake out. `bake-star-thru.ts` and `#review2`'s Solve button both go through here, so what Ryan
 * sees on the phone is what the script would write.
 */
import type { CharacterBodyShape } from "../services/body-shapes";
import { BAKE_FORMAT, bodyPrint, relativeKeyframes, REVIEW2_SIZING, stepToCouple, type BakedTrack } from "./baked-tracks";
import { figurePaths } from "./engine-paths";
import { lockedBehind, pairingTimeline, type FigureTimelines, type Keyframe } from "./pose-events";
import { steadyHold } from "./steady-hold";
import { armPoints, bodyOf, fromDials, metrics, splitMoment, targetsFromKeyframes, toDials, toFloor, WEIGHTS, wornBody, type Body, type Frame, type GrowRoom, type GrowTarget, type Metrics, type Move } from "./whole-move";
import { starThruMove } from "./whole-move-star-thru";

/** Clear of each other by 6 cm, as the twirl's held bakes. */
export const SOLVE_WEIGHTS = { ...WEIGHTS, margin: 0.06 };
const LOCKED_WEIGHT = 10;

export type Steer = Pick<Keyframe, "t" | "values" | "setKeys"> & { readonly weight: number };

/** The keyframes that steer this couple's solve: the ones with dials he set. An accepted couple's pull 10×. */
export function steering(tl: FigureTimelines, pairing: string, weight = 1): Steer[] {
  const locked = tl.locked.has(pairing) || lockedBehind(tl, pairing);
  return pairingTimeline(tl, pairing)
    .filter((p) => p.source !== "hidden" && p.keyframe.setKeys.length > 0)
    .map((p) => ({ ...p.keyframe, weight: weight * (locked ? LOCKED_WEIGHT : 1) }));
}

/** How far each torso goes with nothing holding it back (cm, beau then belle): what a torso change of 100% means. */
export function fullChange(bake: BakedTrack): readonly [number, number] {
  if (bake.torso !== undefined) return bake.torso.full;
  const most = (d: 0 | 1) => Math.max(0, ...bake.keyframes.map((k) => Math.abs(k.values[`${String(d)}.torso.grow`] ?? 0)));
  return [most(0), most(1)];
}

/**
 * A torso length off the dial (cm, as drawn) → how much the body has grown (m). The drawn torso is the
 * whole capsule stretched, caps and all (`bodyMeshScale`), so it isn't the difference of two lengths.
 */
export function growOf(length: number, { body }: CharacterBodyShape): number {
  return (length / 100 / body.height - 1) * (body.height + 2 * body.radius);
}

/** Keyframes up to a beat apart (Star Thru is 4) are one held or moving pose, not two separate ones. */
const HOLD_WITHIN = 0.25;
/** How hard the samples in between pull, against a keyframe's own 1. */
const HOLD_WEIGHT = 0.3;

/**
 * 🧪 His keyframes, and a lighter pull at the samples between any two within {@link HOLD_WITHIN} that set the
 * same dial, along the line from one value to the next (angles the short way round).
 *
 * A keyframe pulls only at its own moment. With two close together, the arm sprang back toward the
 * solver's own pose between them and out again (Ryan, 2026-12-27, sprout → ember: *"a little bounce of
 * her arm"*: her forearm's heading went −49°, −91°, −47° in seven tenths of a beat).
 */
export function heldBetween(steers: readonly Steer[], n: number): Steer[] {
  const byDial = new Map<string, { t: number; value: number; weight: number }[]>();
  for (const { t, values, setKeys, weight } of steers) for (const key of setKeys) {
    const value = values[key];
    if (value !== undefined) byDial.set(key, [...(byDial.get(key) ?? []), { t, value, weight }]);
  }
  const between: Steer[] = [];
  for (const [key, set] of byDial) {
    set.sort((p, q) => p.t - q.t);
    set.forEach((to, k) => {
      const from = set[k - 1];
      if (from === undefined || to.t - from.t > HOLD_WITHIN) return;
      const change = to.value - from.value;
      const way = key.endsWith(".length") ? change : change - 360 * Math.round(change / 360);
      for (let i = Math.floor(from.t * (n - 1)) + 1; i / (n - 1) < to.t; i++) {
        const t = i / (n - 1);
        const value = from.value + (way * (t - from.t)) / (to.t - from.t);
        between.push({ t, values: { [key]: value }, setKeys: [key], weight: HOLD_WEIGHT * Math.min(from.weight, to.weight) });
      }
    });
  }
  return [...steers, ...between];
}

const LENGTH = /^([01])\.torso\.length$/;
function growTargets(steers: readonly Steer[], shapes: Shapes, n: number): GrowTarget[] {
  return steers.flatMap((k) => k.setKeys.flatMap((key) => {
    const d = LENGTH.exec(key)?.[1];
    const length = k.values[key];
    if (d === undefined || length === undefined) return [];
    const dancer = d === "0" ? 0 : 1;
    return splitMoment(k.t, n).map(({ i, share }) => ({ i, dancer, value: growOf(length, shapes[dancer]), weight: k.weight * share }));
  }));
}

/** `metrics`, and the held arms' worst jerk: how far (m) an elbow or hand turns off its own line in one sample. */
export interface StarThruMetrics extends Metrics { readonly jerk: number }

function measure(p: StarThruProblem, frames: readonly Frame[]): StarThruMetrics {
  const joined = p.move.holds.find((h) => (h.weight ?? 1) >= 1);
  const from = joined === undefined ? frames.length : Math.ceil(joined.from * (frames.length - 1));
  let jerk = 0;
  if (joined !== undefined) for (const [d, side] of [[0, joined.beau], [1, joined.belle]] as const) {
    const points = frames.slice(from).map((f) => {
      const q = armPoints(wornBody(p.bodies[d], f[d].grow ?? 0), side, f[d].arms[side]);
      return [toFloor(q.e, f[d]), toFloor(q.h, f[d])] as const;
    });
    points.forEach((b, i) => {
      const a = points[i - 1];
      const c = points[i + 1];
      if (a === undefined || c === undefined) return;
      for (const k of [0, 1] as const) jerk = Math.max(jerk, Math.hypot(a[k][0] - 2 * b[k][0] + c[k][0], a[k][1] - 2 * b[k][1] + c[k][1], a[k][2] - 2 * b[k][2] + c[k][2]));
    });
  }
  return { ...metrics(p.move, frames, p.path), jerk };
}

type Shapes = readonly [CharacterBodyShape, CharacterBodyShape];

export interface StarThruAsk {
  readonly pairing: string;
  readonly shapes: Shapes;
  readonly steers: readonly Steer[];
  /** 0–1 of `full` (cm). Left out, or 1: the torsos are free. */
  readonly torso?: { readonly share: number; readonly full: readonly [number, number] };
}

export interface StarThruProblem {
  readonly ask: StarThruAsk;
  /** Ready to solve: its frames are the starting shape. */
  readonly move: Move;
  readonly path: Frame[];
  readonly paths: ReturnType<typeof figurePaths>;
  readonly bodies: [Body, Body];
  /** Dials he set that the solve has no variable for. */
  readonly unused: string[];
}

export function starThruProblem(ask: StarThruAsk): StarThruProblem {
  const bodies: [Body, Body] = [bodyOf(ask.shapes[0]), bodyOf(ask.shapes[1])];
  const paths = figurePaths("star-thru", "pair", ask.shapes, REVIEW2_SIZING);
  const steers = heldBetween(ask.steers, paths.beau.length);
  const { targets, unused } = targetsFromKeyframes(steers, paths.beau.length);
  const { move, path, start } = starThruMove(paths, bodies, targets);
  const torsos = growTargets(steers, ask.shapes, paths.beau.length);
  if (torsos.length > 0) move.growTargets = torsos;
  const { torso } = ask;
  if (torso !== undefined && torso.share < 1 && move.grow !== undefined) {
    const cap = (g: GrowRoom, d: 0 | 1): GrowRoom => {
      const most = (Math.max(0, torso.share) * torso.full[d]) / 100;
      return { ...g, min: Math.max(g.min, -most), max: Math.min(g.max, most) };
    };
    move.grow = [cap(move.grow[0], 0), cap(move.grow[1], 1)];
  }
  return { ask, move: { ...move, frames: start }, path, paths, bodies, unused: unused.filter((k) => !LENGTH.test(k)) };
}

/** The solver's answer as a bake, its held hands steadied. `made` goes in the note. */
export function starThruBake(p: StarThruProblem, solved: { readonly frames: Frame[]; readonly cost: number }, made: string): { bake: BakedTrack; m: StarThruMetrics } {
  const joined = p.move.holds.find((h) => (h.weight ?? 1) >= 1);
  const frames = joined === undefined ? solved.frames : steadyHold(solved.frames, p.bodies, joined);
  const m = measure(p, frames);
  const n = frames.length;
  const absolute = frames.map((f, i) => ({ t: Math.round((i / (n - 1)) * 1000) / 1000, values: { ...toDials(f[0], 0), ...toDials(f[1], 1) } }));
  const { torso, steers, shapes, pairing } = p.ask;
  const bake: BakedTrack = {
    format: BAKE_FORMAT,
    version: 1,
    call: "star-thru",
    pairing,
    bodies: [bodyPrint(shapes[0]), bodyPrint(shapes[1])],
    note: `${made}${steers.length === 0 ? "" : `, ${String(steers.length)} keyframe(s) as targets`}, cost ${solved.cost.toFixed(0)}, clip ${(m.clip * 100).toFixed(1)} cm, hands ${(m.holdGap * 100).toFixed(1)} cm, jump ${m.jump.toFixed(0)}°, baked ${new Date().toISOString().slice(0, 10)}`,
    sizing: REVIEW2_SIZING,
    grow: "meet",
    ...(torso === undefined || torso.share >= 1 ? {} : { torso }),
    stretch: Math.round(m.stretch * 100) / 100,
    clean: m.clip <= 0.005 && m.holdGap <= 0.02,
    keyframes: relativeKeyframes(absolute, [p.paths.beau, p.paths.belle]),
  };
  return { bake, m };
}

/** What a Star Thru bake measures, whoever made it, so two can be compared on the same terms. */
export function measureStarThru(bake: BakedTrack, shapes: Shapes): StarThruMetrics {
  const p = starThruProblem({ pairing: bake.pairing, shapes, steers: [] });
  const last = bake.keyframes.length - 1;
  const frames = p.path.map((at, i): Frame => {
    const values: Readonly<Record<string, number>> = bake.keyframes[Math.round((i / (p.path.length - 1)) * last)]?.values ?? {};
    const one = (d: 0 | 1) => {
      const { x, z, yaw } = at[d];
      const [dx, dz] = stepToCouple((values[`${String(d)}.offset.x`] ?? 0) / 100, (values[`${String(d)}.offset.z`] ?? 0) / 100, yaw);
      return { ...fromDials(values, d, p.bodies[d]), x: x + dx, z: z + dz, yaw };
    };
    return [one(0), one(1)];
  });
  return measure(p, frames);
}
