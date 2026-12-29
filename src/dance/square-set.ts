/**
 * 🧪 **A square of eight** (2026-12-28, exploratory, no ADR): where eight dancers of any size stand at home, and the way
 * they walk through a figure and back. Pure: no three.js, no solving. The arms come from the pair's own Star Thru.
 *
 * The caller is at +z. Couple 1 has their back to the caller, and 2, 3 and 4 go round to the right. Dancers are numbered
 * by couple, the beau first: 0 and 1 are couple 1, 2 and 3 couple 2.
 *
 * square-one has no path from a static square yet, so the walk in and the walk home are the-lot's. The four beats of the
 * Star Thru itself are the engine's, for that pair (`figurePaths`).
 */
import type { CharacterBodyShape } from "../services/body-shapes";
import { lateralClearance, rigidParts } from "../services/body-shapes";
import { armMetrics, touchHold } from "./arm-pose";
import { REVIEW2_SIZING, type PathSample } from "./baked-tracks";
import { figurePaths } from "./engine-paths";
import { grandOf, grandSpot, type Grand } from "./grand";
import { RUN, runOf, runSpot, sayingAt, type Run } from "./run";
import { squareThruOf, squareThruSpot, turnOfDancer, type SquareThru } from "./square-thru";
import { passingClearance } from "./passing";

export type Pair = readonly [CharacterBodyShape, CharacterBodyShape];
/** A place on the floor: metres, and the rig's yaw in radians. */
export interface Spot { readonly x: number; readonly z: number; readonly yaw: number }

/** The parts of one figure, in beats: walk in, Star Thru, walk home, stand. */
export const WALK_IN = 2;
export const CALL = 4;
export const WALK_HOME = 4;
export const STAND = 2;
export const FIGURE = WALK_IN + CALL + WALK_HOME + STAND;
/** The heads, then the sides. */
export const ROUND = 2 * FIGURE;
/** What a square can be called to do. Each goes round from home to home. */
export type Call = "star-thru" | "square-thru" | "grand" | "run";
/** How long each goes on before it comes round again, and how often everybody's home on the way (beats). */
export const LENGTHS: Readonly<Record<Call, { readonly round: number; readonly home: number }>> = {
  "star-thru": { round: ROUND, home: FIGURE },
  "square-thru": { round: ROUND, home: FIGURE },
  grand: { round: ROUND, home: ROUND },
  run: { round: 2 * RUN, home: RUN },
};
/** The call they're dancing, as it's called. */
export function sayingOf(call: Call, beat: number): string {
  if (call === "run") return sayingAt(beat);
  if (call === "grand") return "Right and Left Grand";
  return `${beat < FIGURE ? "Heads" : "Sides"} ${call === "star-thru" ? "Star Thru" : "Square Thru Four"}`;
}

/** Room to spare between two dancers who aren't dancing with each other (m): a solve may step someone off the engine's path. */
const SPARE = 0.2;

export interface SquareSet {
  readonly shapes: readonly CharacterBodyShape[];
  readonly paths: readonly { readonly beau: readonly PathSample[]; readonly belle: readonly PathSample[] }[];
  /** Half the room each couple stands apart at home. */
  readonly half: readonly number[];
  /** How far apart the two pairs dance: the heads', then the sides'. */
  readonly lanes: readonly [number, number];
  /** From the middle to each couple. */
  readonly home: number;
  /** How far apart each pair passes on the way home. */
  readonly pass: readonly number[];
  readonly grand: Grand;
  readonly squareThru: SquareThru;
  readonly run: Run;
}

const nth = <T>(a: readonly T[], i: number): T => {
  const x = a[i];
  if (x === undefined) throw new RangeError(`square-set: index ${String(i)} outside ${String(a.length)}`);
  return x;
};

/** Pair `k` is couple `k`'s beau and the belle he faces, from the couple opposite. */
export const pairOf = (k: number): readonly [beau: number, belle: number] => [2 * k, 2 * ((k + 2) % 4) + 1];
/** The pair a dancer dances with, and as which. */
export const danceOf = (dancer: number): { pair: number; belle: boolean } =>
  dancer % 2 === 0 ? { pair: dancer / 2, belle: false } : { pair: ((dancer - 1) / 2 + 2) % 4, belle: true };
/** Whether pair `k` dances with the heads (0) or the sides (1). */
export const turnOf = (pair: number): 0 | 1 => (pair % 2 === 0 ? 0 : 1);

const R = Math.PI / 180;
const ease = (u: number) => { const t = Math.min(1, Math.max(0, u)); return t * t * (3 - 2 * t); };
const mix = (a: number, b: number, u: number) => a + (b - a) * u;
const turned = ({ x, z, yaw }: Spot, by: number): Spot => ({ x: x * Math.cos(by) + z * Math.sin(by), z: z * Math.cos(by) - x * Math.sin(by), yaw: yaw + by });

/** The engine's spot at `t` (0–1 of the call), about the pair's middle. */
function along(path: readonly PathSample[], t: number): Spot {
  const u = Math.min(1, Math.max(0, t)) * (path.length - 1);
  const i = Math.min(path.length - 2, Math.floor(u));
  const a = nth(path, i);
  const b = nth(path, i + 1);
  const turn = ((((b.facing - a.facing + 180) % 360) + 360) % 360) - 180;
  return { x: mix(a.x, b.x, u - i) / 100, z: mix(a.z, b.z, u - i) / 100, yaw: (a.facing + turn * (u - i)) * R };
}

type Sizes = Pick<SquareSet, "paths" | "half" | "lanes" | "home" | "pass">;

/** Where a dancer is `beat` beats into their own figure. */
function figureSpot(s: Sizes, dancer: number, beat: number): Spot {
  const { pair, belle } = danceOf(dancer);
  const path = nth(s.paths, pair)[belle ? "belle" : "beau"];
  const lane = nth(s.lanes, turnOf(pair)) / 2;
  const half = nth(s.half, Math.floor(dancer / 2));
  // Everything here is as couple 1's beau and the belle opposite see it, then turned to their side of the square.
  const by = (pair * Math.PI) / 2;
  const home: Spot = belle ? { x: -half, z: -s.home, yaw: 0 } : { x: -half, z: s.home, yaw: Math.PI };
  const on = (t: number): Spot => { const p = along(path, t); return { ...p, x: p.x - lane }; };
  if (beat <= 0 || beat >= WALK_IN + CALL + WALK_HOME) return turned(home, by);
  if (beat < WALK_IN) {
    const to = on(0);
    const u = ease(beat / WALK_IN);
    return turned({ x: mix(home.x, to.x, u), z: mix(home.z, to.z, u), yaw: home.yaw }, by);
  }
  if (beat <= WALK_IN + CALL) return turned(on((beat - WALK_IN) / CALL), by);
  // They've swapped ends, so they pass right shoulders, each to their own left, then turn in toward their partner.
  const from = on(1);
  const b = beat - WALK_IN - CALL;
  const u = ease(b / (WALK_HOME - 0.5));
  const bow = (nth(s.pass, pair) / 2) * Math.sin(Math.PI * u) * (belle ? -1 : 1);
  const walking = belle ? Math.PI : 0;
  return turned({
    x: mix(from.x, home.x, u) + bow,
    z: mix(from.z, home.z, u),
    yaw: b < 2 ? mix(Math.PI / 2, walking, ease(b)) : mix(walking, home.yaw, ease((b - (WALK_HOME - 1.25)) / 1.25)),
  }, by);
}

/** Where a dancer is, `beat` beats into the round: the heads and then the sides, or everyone for a Grand. */
export function spotAt(s: SquareSet, dancer: number, beat: number, call: Call = "star-thru"): Spot {
  const { round } = LENGTHS[call];
  const b = ((beat % round) + round) % round;
  if (call === "run") return runSpot(s.run, s, dancer, b);
  if (call === "grand") return grandSpot(s.grand, s, dancer, b);
  if (call === "square-thru") return squareThruSpot(s.squareThru, s, dancer, b - turnOfDancer(dancer) * FIGURE);
  return starThruSpot(s, dancer, beat);
}
function starThruSpot(s: Sizes, dancer: number, beat: number): Spot {
  return figureSpot(s, dancer, (((beat % ROUND) + ROUND) % ROUND) - turnOf(danceOf(dancer).pair) * FIGURE);
}

/** How far into their Star Thru a pair is: below 0 walking in, above 1 walking home. */
export const callAt = (pair: number, beat: number): number =>
  ((((beat % ROUND) + ROUND) % ROUND) - turnOf(pair) * FIGURE - WALK_IN) / CALL;

/** Sizes a square to its eight dancers: every gap opened until nobody walks through anybody. */
export function squareOf(shapes: readonly CharacterBodyShape[]): SquareSet {
  if (shapes.length !== 8) throw new RangeError(`squareOf: ${String(shapes.length)} dancers`);
  const pairs = [0, 1, 2, 3].map((k): Pair => { const [a, b] = pairOf(k); return [nth(shapes, a), nth(shapes, b)]; });
  const paths = pairs.map((p) => figurePaths("star-thru", "pair", p, REVIEW2_SIZING));
  const pass = pairs.map(([a, b]) => passingClearance(a, b));
  const half = [0, 1, 2, 3].map((c) => touchHold(armMetrics(nth(shapes, 2 * c)), armMetrics(nth(shapes, 2 * c + 1))).width / 2);
  const parts = shapes.map((s) => rigidParts(s));
  const partners = (i: number, j: number) => Math.floor(i / 2) === Math.floor(j / 2);
  // Partners may be as close as they stand at home.
  const need = parts.map((a, i) => parts.map((b, j) => {
    const room = lateralClearance(a, b) + SPARE;
    return partners(i, j) ? Math.min(room, 2 * nth(half, Math.floor(i / 2)) - 1e-6) : room;
  }));
  const beats = Array.from({ length: ROUND * 4 }, (_, i) => i / 4);
  /** Whether every two of these dancers stay clear all the way round. */
  const clear = (s: Sizes, who: (i: number, j: number) => boolean) => beats.every((beat) => {
    const at = shapes.map((_, i) => starThruSpot(s, i, beat));
    return at.every((p, i) => at.every((q, j) => j <= i || !who(i, j) || Math.hypot(p.x - q.x, p.z - q.z) >= nth(nth(need, i), j)));
  });
  const pairNo = (i: number) => danceOf(i).pair;
  const s = { paths, half, pass, lanes: [0.8, 0.8] as [number, number], home: 1.8 };
  for (const turn of [0, 1] as const) {
    const same = (i: number, j: number) => turnOf(pairNo(i)) === turn && turnOf(pairNo(j)) === turn && pairNo(i) !== pairNo(j);
    while (!clear(s, same) && s.lanes[turn] < 6) s.lanes[turn] += 0.1;
  }
  while (!clear(s, (i, j) => turnOf(pairNo(i)) !== turnOf(pairNo(j))) && s.home < 8) s.home += 0.1;
  // Home is outside the ring they go round for a Right and Left Grand, so squares sized apart by it stay apart.
  const squareThru = squareThruOf(shapes, s);
  s.home = squareThru.home;
  const grand = grandOf(shapes, s);
  s.home = Math.max(s.home, grand.ring + Math.max(...grand.sway.flat()));
  return { shapes, ...s, grand, squareThru, run: runOf(shapes, { ...s, grand, squareThru }) };
}

/** Where 1 to 5 squares stand, two across and the odd one in the middle of its row, for a phone held upright. */
export function squarePlaces(count: number, apart: number): { x: number; z: number }[] {
  const rows = count === 5 ? [2, 1, 2] : Array.from({ length: Math.ceil(count / 2) }, (_, r) => Math.min(2, count - 2 * r));
  return rows.flatMap((n, r) => Array.from({ length: n }, (_, i) => ({ x: (i - (n - 1) / 2) * apart, z: (r - (rows.length - 1) / 2) * apart })));
}
