/**
 * 🧪 **A square of eight** (2026-12-28, exploratory, no ADR): how much room eight dancers of any size need, and where each of them
 * stands in any formation square-one names. Pure: no three.js, no solving. How they get from one to the next is `called.ts`.
 *
 * The caller is at +z. Couple 1 has their back to the caller, and 2, 3 and 4 go round to the right. Dancers are numbered
 * by couple, the beau first: 0 and 1 are couple 1, 2 and 3 couple 2, which is the order of square-one's `DANCERS`.
 */
import { inStar, isInStar, starOut } from "./in-star";
import { wayRound, besideOf, DANCERS, formationOf, slotOf, SQUARED_SET, type FormationId, type Placement, type SquareSet as Placements } from "square-one";
import type { CharacterBodyShape } from "../services/body-shapes";
import { lateralClearance, rigidParts } from "../services/body-shapes";
import { armMetrics, touchHold } from "./arm-pose";
import { passingClearance } from "./passing";

/** A place on the floor: metres, and the rig's yaw in radians. */
export interface Spot { readonly x: number; readonly z: number; readonly yaw: number }

export interface SquareSet {
  readonly shapes: readonly CharacterBodyShape[];
  /** The room dancers `i` and `j` need, middle to middle. */
  readonly need: readonly (readonly number[])[];
  /** Half the room each couple stands apart at home. */
  readonly half: readonly number[];
  /** From the middle to the nearer of the two places along each side of a formation; `home` is the farther. */
  readonly near: number;
  /** From the middle to each couple at home. */
  readonly home: number;
  /** From the middle to the ring they go round. */
  readonly ring: number;
}

/** Air between two dancers standing by each other (m). */
const AIR = 0.04;
/** Two who are about to give hands are this far apart at least (m), and nobody goes round a ring smaller than this. */
const ARMS_LENGTH = 1.2;
const RING = 1.8;

export const nth = <T>(a: readonly T[], i: number): T => {
  const x = a[i];
  if (x === undefined) throw new RangeError(`square-set: index ${String(i)} outside ${String(a.length)}`);
  return x;
};

const halves = new WeakMap<readonly CharacterBodyShape[], Map<number, number>>();
/** Half the room two of them stand apart, side by side with hands joined. Worked out once for each two: everyone standing asks. */
export function halfOf({ shapes }: Pick<SquareSet, "shapes">, beau: number, belle: number): number {
  const mine = halves.get(shapes) ?? new Map<number, number>();
  halves.set(shapes, mine);
  const pair = beau * shapes.length + belle;
  const known = mine.get(pair) ?? touchHold(armMetrics(nth(shapes, beau)), armMetrics(nth(shapes, belle))).width / 2;
  mine.set(pair, known);
  return known;
}

/** Sizes a square to its eight dancers. */
export function squareOf(shapes: readonly CharacterBodyShape[]): SquareSet {
  if (shapes.length !== 8) throw new RangeError(`squareOf: ${String(shapes.length)} dancers`);
  const parts = shapes.map((s) => rigidParts(s));
  const need = parts.map((a) => parts.map((b) => lateralClearance(a, b)));
  const most = (of: (i: number, j: number) => number) => Math.max(...shapes.flatMap((_, i) => shapes.flatMap((__, j) => (j > i ? [of(i, j)] : []))));
  const wide = most((i, j) => nth(nth(need, i), j)) + AIR;
  const pass = most((i, j) => passingClearance(nth(shapes, i), nth(shapes, j)));
  const half = [0, 1, 2, 3].map((c) => halfOf({ shapes }, 2 * c, 2 * c + 1));
  const near = Math.max(ARMS_LENGTH, wide) / 2;
  // Eight stand evenly round it.
  const ring = Math.max(RING, wide / (2 * Math.sin(Math.PI / 8)));
  // Home is clear of whoever's dancing in the middle, and of the ring.
  const home = Math.max(3 * near, near + 0.75 * pass + wide, ring + pass / 2);
  return { shapes, need, half, near, home, ring };
}

const HALF_TURN = Math.PI;
/** The way somebody on the grid faces, as a rig's yaw. The grid is seen from above, with couple 1 at the bottom. */
const yawOf = (p: Placement) => (p.facing * Math.PI) / 180 + Math.PI / 2;
/** Where on the ring slot `k` is, counted from couple 1's beau. */
export const ringAngle = (slot: number): number => -Math.PI / 8 + (slot * Math.PI) / 4;

/** Where dancer `d` stands on the open floor, wherever the grid has them. */
export function onGrid(s: SquareSet, at: Placements, d: number): Spot {
  const p = at[nth(DANCERS, d)];
  // One behind another down the middle, or in a wave across it, they're as close as in any line.
  const lined = p.x === 0 || p.y === 0;
  const out = (v: number) => (lined ? v * s.near : Math.sign(v) * (Math.abs(v) === 1 ? s.near : s.home));
  return { x: out(p.x), z: -out(p.y), yaw: yawOf(p) };
}
// In a 1/4 box half of them are at home yet.
const SQUARES: ReadonlySet<FormationId> = new Set<FormationId>(["squared-set", "inverted-square", "out-facing-square", "rh-quarter-box", "lh-quarter-box"]);

/** How far apart a column stands, in times what a line does. */
const COLUMN_GAP = 1.45;
const BOX_GAP = 1.35;
const IN_LINE: ReadonlySet<FormationId> = new Set<FormationId>(["rh-parallel-waves", "lh-parallel-waves", "rh-two-faced-lines", "lh-two-faced-lines"]);
/** How far apart inverted lines stand, in times what the grid has: between facing lines and waves. */
const INVERTED_GAP = 1.6;

export const TIDAL: ReadonlySet<FormationId> = new Set<FormationId>(["rh-tidal-wave", "lh-tidal-wave", "rh-tidal-two-faced-line", "lh-tidal-two-faced-line"]);
export const TAGS: ReadonlySet<FormationId> = new Set<FormationId>(["rh-quarter-tag", "lh-quarter-tag", "rh-three-quarter-tag", "lh-three-quarter-tag"]);

/** Two diamonds, side by side; and how far out their points are, in times what the grid has. */
export const DIAMONDS: ReadonlySet<FormationId> = new Set<FormationId>(["rh-diamonds", "lh-diamonds"]);
const DIAMOND_LONG = 1.1;

/** As near as they stand hand in hand in a tidal line, which is a little nearer than in a wave of four. */
const TIDAL_ARMS = 1.05;
/** How far along a tidal line somebody at `place` on the grid (-7 to 7) stands from the middle of it (m). */
function tidalAlong(s: SquareSet, at: Placements, place: number): number {
  const order = [...DANCERS.keys()].sort((a, b) => { const [p, q] = [at[nth(DANCERS, a)], at[nth(DANCERS, b)]]; return p.x + p.y - q.x - q.y; });
  const from = order.reduce<number[]>((so, d, i) => [...so, i === 0 ? 0 : nth(so, i - 1) + Math.max(TIDAL_ARMS, nth(nth(s.need, nth(order, i - 1)), d) + AIR)], []);
  return nth(from, (place + 7) / 2) - nth(from, 7) / 2;
}
/** Four going one way round and four the other, outside them. */
export const isOpposed = (formation: FormationId | null): boolean => formation === "opposed-circles" || formation === "reverse-opposed-circles";
/** Couples promenading. */
export const isInPairs = (formation: FormationId | null): boolean => formation === "promenade" || formation === "wrong-way-promenade";
export const isThar = (formation: FormationId | null): boolean => formation === "thar" || formation === "wrong-way-thar";
/** In a thar, how far those in the star are from the middle, and how far dancer `d` and the one they have by the arm are from each other (m). */
export function tharOf(s: SquareSet, at: Placements, d: number): { readonly inner: number; readonly across: number } {
  const center = (k: number) => { const p = at[nth(DANCERS, k)]; return Math.abs(p.x) <= 1 && Math.abs(p.y) <= 1; };
  const four = [...DANCERS.keys()].filter(center);
  const me = at[nth(DANCERS, d)];
  const mate = DANCERS.findIndex((k, i) => i !== d && Math.sign(at[k].x) === Math.sign(me.x) && Math.sign(at[k].y) === Math.sign(me.y));
  return {
    inner: Math.max(...four.flatMap((a) => four.flatMap((b) => (a === b ? [] : [nth(nth(s.need, a), b)])))) / Math.SQRT2 + 0.05,
    across: Math.max(2 * halfOf(s, Math.min(d, mate), Math.max(d, mate)), nth(nth(s.need, d), mate) + 0.05),
  };
}
/** Where dancer `d` stands in this formation: couples at home hand in hand, everyone round the ring, or in their place in the lines. */
export function standing(s: SquareSet, at: Placements, formation: FormationId, d: number): Spot {
  // The girls stay where they were while the boys are in their star, and the boys while the girls are: the same place whoever's come round beside them.
  const star = inStar(at);
  if (star !== null && !isInStar(d, star)) return onGrid(s, starOut(at, star), d);
  const key = nth(DANCERS, d);
  const p = at[key];
  if (formation === "rlg-circle") {
    const angle = ringAngle(slotOf(p) ?? 0);
    // Along the ring the way they face: boys counterclockwise for a Grand, and the other way after an Allemande Right.
    const facing = (p.facing * Math.PI) / 180;
    const way = p.x * Math.sin(facing) - p.y * Math.cos(facing) > 0 ? 1 : -1;
    return { x: s.ring * Math.sin(angle), z: s.ring * Math.cos(angle), yaw: angle + way * (HALF_TURN / 2) };
  }
  if (formation === "circle" || formation === "alamo-ring") {
    // The same ring, facing the middle of it; or in an Alamo ring, every other one facing out.
    const angle = ringAngle(slotOf(p) ?? 0);
    const facing = (p.facing * Math.PI) / 180;
    return { x: s.ring * Math.sin(angle), z: s.ring * Math.cos(angle), yaw: angle + (p.x * Math.cos(facing) + p.y * Math.sin(facing) < 0 ? HALF_TURN : 0) };
  }
  if (isInPairs(formation)) {
    // Side by side on the ring, the inside one in from it and the other out.
    const inside = Math.max(Math.abs(p.x), Math.abs(p.y)) === 1;
    const other = DANCERS.findIndex((k, i) => i !== d && Math.sign(at[k].x) === Math.sign(p.x) && Math.sign(at[k].y) === Math.sign(p.y));
    const far = s.ring + (inside ? -1 : 1) * halfOf(s, Math.min(d, other), Math.max(d, other));
    const angle = Math.atan2(p.x, -p.y);
    return { x: far * Math.sin(angle), z: far * Math.cos(angle), yaw: angle + ((formation === "promenade" ? 1 : -1) * HALF_TURN) / 2 };
  }
  if (isOpposed(formation)) {
    // As far apart as any two of them need to go by each other, either side of the ring.
    const gap = Math.max(...s.need.flatMap((row, i) => row.filter((_, j) => i % 2 !== j % 2))) + 0.06;
    const inside = Math.max(Math.abs(p.x), Math.abs(p.y)) === 3;
    const far = s.ring + (inside ? -1 : 1) * (gap / 2);
    const angle = Math.atan2(p.x, -p.y);
    return { x: far * Math.sin(angle), z: far * Math.cos(angle), yaw: angle + ((wayRound(at, key) === 1 ? 1 : -1) * HALF_TURN) / 2 };
  }
  if (formation === "single-file-promenade" || formation === "reverse-single-file-promenade") {
    const angle = ringAngle(slotOf(p) ?? 0);
    return { x: s.ring * Math.sin(angle), z: s.ring * Math.cos(angle), yaw: angle + ((formation === "single-file-promenade" ? 1 : -1) * HALF_TURN) / 2 };
  }
  if (isThar(formation)) {
    const { inner, across } = tharOf(s, at, d);
    const center = Math.abs(p.x) <= 1 && Math.abs(p.y) <= 1;
    const angle = Math.atan2(p.x, -p.y);
    const far = center ? inner : inner + across;
    const facing = (p.facing * Math.PI) / 180;
    return { x: far * Math.sin(angle), z: far * Math.cos(angle), yaw: angle + (p.x * Math.sin(facing) - p.y * Math.cos(facing) > 0 ? HALF_TURN / 2 : -HALF_TURN / 2) };
  }
  if (IN_LINE.has(formation)) {
    // Shoulder to shoulder along the wave, and twice as far from the other one, so there's room to turn in the middle.
    const alongX = DANCERS.some((k) => Math.abs(at[k].x) === 3);
    const [x, z] = alongX ? [p.x, -2 * p.y] : [2 * p.x, -p.y];
    return { x: x * s.near, z: z * s.near, yaw: yawOf(p) };
  }
  if (formation === "inverted-lines-ends-in" || formation === "inverted-lines-ends-out") {
    const alongX = DANCERS.some((k) => Math.abs(at[k].x) === 3);
    const [x, z] = alongX ? [p.x, -INVERTED_GAP * p.y] : [INVERTED_GAP * p.x, -p.y];
    return { x: x * s.near, z: z * s.near, yaw: yawOf(p) };
  }
  if (formation === "rh-columns" || formation === "lh-columns") {
    // Hand in hand across the column, and further apart along it: a Run goes through the gap from both sides.
    const alongX = DANCERS.some((k) => Math.abs(at[k].x) === 3);
    const [x, z] = alongX ? [COLUMN_GAP * p.x, -p.y] : [p.x, -COLUMN_GAP * p.y];
    return { x: x * s.near, z: z * s.near, yaw: yawOf(p) };
  }
  if (TIDAL.has(formation)) {
    // All eight shoulder to shoulder in one line, each two as near as they can be: it's the widest thing they stand in, and there's another square past the end.
    const along = tidalAlong(s, at, p.x + p.y);
    return { x: p.y === 0 ? along : 0, z: p.y === 0 ? 0 : -along, yaw: yawOf(p) };
  }
  // The wave across the middle is as close as any other, and the couples outside it are where they'd be anyway.
  if (TAGS.has(formation) && (p.x === 0 || p.y === 0)) return { x: p.x * s.near, z: -p.y * s.near, yaw: yawOf(p) };
  // The two in the middle of a diamond are as near as in a wave, and the points stand where the ends of their line did.
  if (DIAMONDS.has(formation)) {
    const point = p.x !== 0 && p.y !== 0;
    const out = (v: number) => s.near * v * (!point ? 1 : Math.abs(v) === 3 ? DIAMOND_LONG : 2);
    return { x: out(p.x), z: -out(p.y), yaw: yawOf(p) };
  }
  const spot = onGrid(s, at, d);
  // Hand in hand across the box, and a little further apart along it, as in columns: two of them run through there.
  if ((formation === "rh-quarter-box" || formation === "lh-quarter-box") && Math.abs(p.x) === 1 && Math.abs(p.y) === 1) return p.facing % 180 === 0 ? { ...spot, x: BOX_GAP * spot.x } : { ...spot, z: BOX_GAP * spot.z };
  const beside = SQUARES.has(formation) ? besideOf(at, key) : null;
  // In the middle there's as much room as in lines, to dance past each other from there.
  if (beside === null || (Math.abs(p.x) === 1 && Math.abs(p.y) === 1)) return spot;
  const other = DANCERS.indexOf(beside);
  const half = halfOf(s, Math.min(d, other), Math.max(d, other));
  return Math.abs(p.x) === 1 ? { ...spot, x: Math.sign(spot.x) * half } : { ...spot, z: Math.sign(spot.z) * half };
}
const stands = new WeakMap<SquareSet, WeakMap<Placements, readonly Spot[]>>();
/** Where all eight stand, wherever they are. Worked out once. */
export function allStanding(s: SquareSet, at: Placements): readonly Spot[] {
  const mine = stands.get(s) ?? new WeakMap<Placements, readonly Spot[]>();
  stands.set(s, mine);
  const spots = mine.get(at) ?? DANCERS.map((_, d) => standing(s, at, formationOf(at) ?? "squared-set", d));
  mine.set(at, spots);
  return spots;
}
/** Where dancer `d` stands at home. */
export const homeOf = (s: SquareSet, d: number): Spot => nth(allStanding(s, SQUARED_SET), d);

/** Where 1 to 5 squares stand, two across and the odd one in the middle of its row, for a phone held upright. */
export function squarePlaces(count: number, apart: number): { x: number; z: number }[] {
  const rows = count === 5 ? [2, 1, 2] : Array.from({ length: Math.ceil(count / 2) }, (_, r) => Math.min(2, count - 2 * r));
  return rows.flatMap((n, r) => Array.from({ length: n }, (_, i) => ({ x: (i - (n - 1) / 2) * apart, z: (r - (rows.length - 1) / 2) * apart })));
}
