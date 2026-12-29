/**
 * 🧪 **Square Thru Four** (2026-12-28, exploratory): the heads walk in and give a right hand to the dancer opposite, turn a
 * quarter in, left to their partner, turn in, right, turn in, left, and end facing their corner; then they step back home and
 * the sides do it. Ten beats from a squared set (CALLERLAB's chart), and two home. The hands are `pull-by.ts`'s.
 *
 * Like `square-set.ts`, the paths are the-lot's: square-one has none from a static square yet. Pure.
 */
import type { CharacterBodyShape } from "../services/body-shapes";
import { lateralClearance, rigidParts } from "../services/body-shapes";
import { passingClearance } from "./passing";
import { pullBy, type PullBy } from "./pull-by";
import type { Spot } from "./square-set";

export const HANDS = 4;
/** In beats: in from home, each hand with its turn, and back home. */
const IN = 2;
const EACH = 2;
const BACK = 2;
export const SQUARE_THRU = IN + HANDS * EACH + BACK;
/** Of the room two need to pass, how much the one on the inside of the box makes: two of them pass back to back in the middle. */
const INSIDE = 0.25;
/** The quarter turn: this long before they reach the corner, and after it (beats). */
const TURN = 0.5;

export interface SquareThru {
  /** From the middle to each side of the box the four of them dance round (m): the heads', then the sides'. */
  readonly box: readonly [number, number];
  /** How far dancer `d` steps aside to pass the one opposite, and to pass their partner. */
  readonly sway: readonly (readonly [number, number])[];
}
interface Homes { readonly half: readonly number[]; readonly home: number }

const nth = <T>(a: readonly T[], i: number): T => {
  const x = a[i];
  if (x === undefined) throw new RangeError(`square-thru: index ${String(i)} outside ${String(a.length)}`);
  return x;
};
const ease = (u: number) => { const t = Math.min(1, Math.max(0, u)); return t * t * (3 - 2 * t); };
const mix = (a: number, b: number, u: number) => a + (b - a) * u;

/** Whether dancer `d` goes with the heads (0) or the sides (1). */
export const turnOfDancer = (d: number): 0 | 1 => (Math.floor(d / 2) % 2 === 0 ? 0 : 1);
/** Who dancer `d` gives hand `n` to: the one opposite, then their partner, and again. */
export const handTo = (d: number, n: number): number => { const other = d % 2 === 0 ? d + 1 : d - 1; return n % 2 === 0 ? (other + 4) % 8 : other; };
/** When they're level with number `n`, in beats of the figure. */
export const levelAt = (n: number): number => IN + EACH * (n + 0.5);

/** The box's corners as beau `d` goes round it, from his own; a belle goes round the other way. */
const CORNERS = [[-1, 1], [-1, -1], [1, -1], [1, 1], [-1, 1]] as const;

/** Where dancer `d` is, `beat` beats into their own figure. */
export function squareThruSpot(g: SquareThru, { half, home }: Homes, d: number, beat: number): Spot {
  const couple = Math.floor(d / 2);
  const way = d % 2 === 0 ? 1 : -1;
  const by = (couple * Math.PI) / 2;
  const box = nth(g.box, turnOfDancer(d));
  const at: Spot = { x: -way * nth(half, couple), z: home, yaw: Math.PI };
  const corner = (k: number) => { const c = nth(CORNERS, k); return { x: way * c[0] * box, z: c[1] * box }; };
  // A quarter in at each corner, the beau to his right and the belle to her left, and one more on the way home.
  const facing = (k: number) => Math.PI - (way * k * Math.PI) / 2;
  let spot: Spot;
  if (beat <= 0 || beat >= SQUARE_THRU) spot = at;
  else if (beat < IN) { const to = corner(0); const u = ease(beat / IN); spot = { x: mix(at.x, to.x, u), z: mix(at.z, to.z, u), yaw: Math.PI }; }
  else if (beat < IN + HANDS * EACH) {
    const b = beat - IN;
    const n = Math.min(HANDS - 1, Math.floor(b / EACH));
    const u = b / EACH - n;
    const [from, to] = [corner(n), corner(n + 1)];
    // Slower round the corners than between them.
    const along = mix(u, ease(u), 0.25);
    // Passing right shoulders, each keeps to their own left, and the other way round.
    const bow = nth(nth(g.sway, d), n % 2 === 0 ? 0 : 1) * Math.sin(Math.PI * along) ** 1.2 * (n % 2 === 0 ? 1 : -1);
    const walking = facing(n);
    // Half of each turn is before the corner, and half after it.
    const turning = (n > 0 ? ease((b - n * EACH + TURN) / (2 * TURN)) - 1 : 0) + (n < HANDS - 1 ? ease((b - (n + 1) * EACH + TURN) / (2 * TURN)) : 0);
    spot = { x: mix(from.x, to.x, along) + bow * Math.cos(walking), z: mix(from.z, to.z, along) - bow * Math.sin(walking), yaw: walking - (way * turning * Math.PI) / 2 };
  } else {
    const b = beat - IN - HANDS * EACH;
    const from = corner(HANDS);
    const u = ease(b / BACK);
    const last = facing(HANDS - 1) - (way * ease((b - 0.2) / (BACK - 0.4)) * Math.PI) / 2;
    // They finish facing their corners, and turn one last quarter to face in as they step back.
    spot = { x: mix(from.x, at.x, u), z: mix(from.z, at.z, u), yaw: last };
  }
  return { x: spot.x * Math.cos(by) + spot.z * Math.sin(by), z: spot.z * Math.cos(by) - spot.x * Math.sin(by), yaw: spot.yaw + by };
}

/** Sized to its eight dancers: each box opened until nobody in it walks through anybody, and home moved out until nobody standing there is walked into. */
export function squareThruOf(shapes: readonly CharacterBodyShape[], homes: Homes): SquareThru & { readonly home: number } {
  const parts = shapes.map((s) => rigidParts(s));
  const sway = shapes.map((s, d): [number, number] => {
    // The belles are inside as they pass right shoulders, and the beaus as they pass left.
    const share = (n: 0 | 1) => (d % 2 === n ? 1 - INSIDE : INSIDE);
    return [passingClearance(s, nth(shapes, handTo(d, 0))) * share(0), passingClearance(s, nth(shapes, handTo(d, 1))) * share(1)];
  });
  const need = parts.map((a, i) => parts.map((b, j) => {
    const room = lateralClearance(a, b) + 0.03;
    return Math.floor(i / 2) === Math.floor(j / 2) ? Math.min(room, 2 * nth(homes.half, Math.floor(i / 2)) - 1e-6) : room;
  }));
  const beats = Array.from({ length: SQUARE_THRU * 8 }, (_, i) => i / 8);
  const g = { box: [0.6, 0.6] as [number, number], sway };
  let { home } = homes;
  /** The four who are dancing, and whoever's standing at home if `all`. */
  const clear = (turn: 0 | 1, all: boolean) => beats.every((beat) => {
    const at = shapes.map((_, i) => squareThruSpot(g, { half: homes.half, home }, i, turnOfDancer(i) === turn ? beat : 0));
    return at.every((p, i) => turnOfDancer(i) !== turn || at.every((q, j) => j === i || (turnOfDancer(j) === turn ? all : !all) || Math.hypot(p.x - q.x, p.z - q.z) >= nth(nth(need, i), j)));
  });
  for (const turn of [0, 1] as const) while (!clear(turn, false) && g.box[turn] < 3) g.box[turn] += 0.05;
  while (!(clear(0, true) && clear(1, true)) && home < 8) home += 0.1;
  return { ...g, home };
}

/** Dancer `d`'s four pull-bys, in beats of their own figure, and which of the two they are: the beau is always 0. */
export function squareThruPulls(g: SquareThru, homes: Homes, shapes: readonly CharacterBodyShape[], d: number): { readonly pull: PullBy; readonly who: 0 | 1 }[] {
  return Array.from({ length: HANDS }, (_, n) => {
    const other = handTo(d, n);
    const [a, b] = d % 2 === 0 ? [d, other] : [other, d];
    return { pull: pullBy([nth(shapes, a), nth(shapes, b)], n % 2 === 0 ? "right" : "left", (beat) => [squareThruSpot(g, homes, a, beat), squareThruSpot(g, homes, b, beat)], levelAt(n)), who: d % 2 === 0 ? 0 : 1 };
  });
}
