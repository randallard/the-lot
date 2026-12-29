/**
 * 🧪 **Heads Square Thru Four, Allemande Left, Right and Left Grand** (2026-12-28, exploratory): the first calls to follow
 * straight on from each other. The Square Thru leaves everyone facing their corner; the Allemande Left turns them by a forearm
 * until they face their partner; and the Grand takes them all the way round and home. Then the sides lead. Pure.
 */
import type { CharacterBodyShape } from "../services/body-shapes";
import { lateralClearance, rigidParts } from "../services/body-shapes";
import { armTurn, type ArmTurn } from "./arm-turn";
import { GRAND, grandSpot, OUT, type Grand } from "./grand";
import type { Spot } from "./square-set";
import { squareThruSpot, turnOfDancer, type SquareThru } from "./square-thru";

/** When each call starts, in beats, and when they're home. */
export const ALLEMANDE = 10;
const ALLEMANDE_BEATS = 8;
export const THEN_GRAND = ALLEMANDE + ALLEMANDE_BEATS;
/** The Grand's own beat 0 is before the walk out to the ring, which the Allemande Left has done already. */
export const GRAND_FROM = THEN_GRAND - OUT;
export const RUN_HOME = GRAND_FROM + GRAND;
/** One run, home to home, with a breath at the end. */
export const RUN = 40;
/** When they have each other's forearms, in beats of the run. */
export const JOIN = ALLEMANDE + 1.5;
export const RELEASE = THEN_GRAND - 1.7;

export interface Run {
  /** Beau `c`'s arm turn with his corner. */
  readonly turns: readonly ArmTurn[];
  /** How far out from where the two of them would meet they turn (m), so that four pairs fit. */
  readonly out: number;
}
interface Floor { readonly half: readonly number[]; readonly home: number; readonly grand: Grand; readonly squareThru: SquareThru }

const nth = <T>(a: readonly T[], i: number): T => {
  const x = a[i];
  if (x === undefined) throw new RangeError(`run: index ${String(i)} outside ${String(a.length)}`);
  return x;
};
const ease = (u: number) => { const t = Math.min(1, Math.max(0, u)); return t * t * (3 - 2 * t); };
const mix = (a: number, b: number, u: number) => a + (b - a) * u;
/** `angle`, whole turns away from itself, nearest to `to`. */
const near = (angle: number, to: number) => angle + 2 * Math.PI * Math.round((to - angle) / (2 * Math.PI));

/** Everyone's corner: a beau's is the belle on his left. */
export const cornerFor = (d: number): number => (d % 2 === 0 ? (d + 7) % 8 : (d + 1) % 8);

function allemande(run: Run, floor: Floor, d: number, lead: 0 | 1, beat: number): Spot {
  const [beau, belle] = d % 2 === 0 ? [d, cornerFor(d)] : [cornerFor(d), d];
  const start = (i: number) => squareThruSpot(floor.squareThru, floor, i, turnOfDancer(i) === lead ? ALLEMANDE : 0);
  const end = (i: number) => grandSpot(floor.grand, floor, i, OUT);
  const [a0, b0, a1, b1] = [start(beau), start(belle), end(beau), end(belle)];
  const from = Math.atan2(a0.x - b0.x, a0.z - b0.z);
  // By the left is round to the left: on until they're where the Grand wants them, most of a turn at least.
  let to = Math.atan2(a1.x - b1.x, a1.z - b1.z);
  while (to < from + 1.4 * Math.PI) to += 2 * Math.PI;
  const u = beat / ALLEMANDE_BEATS;
  const round = mix(u, ease(u), 0.35);
  const angle = mix(from, to, round) + (d === beau ? 0 : Math.PI);
  // Each pair makes for its own corner of the square first, where there's room to turn, and the Grand starts from there too.
  const m = ease(2.5 * u);
  const [cx, cz] = [(a1.x + b1.x) / 2, (a1.z + b1.z) / 2];
  const off = 1 + (run.out * ease(2.5 * u) * ease(2.5 * (1 - u))) / Math.hypot(cx, cz);
  const [x, z] = [mix((a0.x + b0.x) / 2, cx * off, m), mix((a0.z + b0.z) / 2, cz * off, m)];
  const r = nth(run.turns, beau / 2).apart / 2;
  const on: Spot = { x: x + r * Math.sin(angle), z: z + r * Math.cos(angle), yaw: angle + Math.PI / 2 };
  const [s, e] = d === beau ? [a0, a1] : [b0, b1];
  // In to each other past the left shoulder, round, and away to their partners.
  const inward = ease(beat / (JOIN - ALLEMANDE));
  const outward = ease((beat - (RELEASE - ALLEMANDE)) / (THEN_GRAND - RELEASE));
  const come: Spot = { x: mix(s.x, on.x, inward), z: mix(s.z, on.z, inward), yaw: mix(near(s.yaw, on.yaw), on.yaw, inward) };
  return { x: mix(come.x, e.x, outward), z: mix(come.z, e.z, outward), yaw: mix(come.yaw, near(e.yaw, on.yaw), outward) };
}

/** Where dancer `d` is, `beat` beats into two runs: the heads lead the first and the sides the second. */
export function runSpot(run: Run, floor: Floor, d: number, beat: number): Spot {
  const lead = beat < RUN ? 0 : 1;
  const b = beat - lead * RUN;
  if (b < ALLEMANDE) return squareThruSpot(floor.squareThru, floor, d, turnOfDancer(d) === lead ? b : 0);
  if (b < THEN_GRAND) return allemande(run, floor, d, lead, b - ALLEMANDE);
  return grandSpot(floor.grand, floor, d, b - GRAND_FROM);
}

/** Sized to its eight dancers: the four pairs turn further out until nobody turns into anybody. */
export function runOf(shapes: readonly CharacterBodyShape[], floor: Floor): Run {
  const turns = [0, 2, 4, 6].map((beau) => armTurn(nth(shapes, beau), nth(shapes, cornerFor(beau))));
  const parts = shapes.map((s) => rigidParts(s));
  const need = parts.map((a) => parts.map((b) => lateralClearance(a, b) + 0.03));
  const beats = Array.from({ length: ALLEMANDE_BEATS * 8 }, (_, i) => ALLEMANDE + i / 8);
  const clear = (run: Run) => beats.every((beat) => ([0, 1] as const).every((lead) => {
    const at = shapes.map((_, i) => runSpot(run, floor, i, beat + lead * RUN));
    return at.every((p, i) => at.every((q, j) => j <= i || Math.hypot(p.x - q.x, p.z - q.z) >= nth(nth(need, i), j)));
  }));
  let out = 0;
  while (!clear({ turns, out }) && out < 2) out += 0.05;
  return { turns, out };
}

/** What's being called, `beat` beats in. */
export function sayingAt(beat: number): string {
  const b = beat % RUN;
  return b < ALLEMANDE ? `${beat < RUN ? "Heads" : "Sides"} Square Thru Four` : b < THEN_GRAND ? "Allemande Left" : "Right and Left Grand";
}
