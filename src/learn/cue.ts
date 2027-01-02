/**
 * 🧪 **What a player's chosen to do for a piece of a move** (Ryan, 2026-12-31, exploratory): *"talk them through choosing the thumb movements to depict the building blocks, so they can choose what makes
 * sense to them"*. It's what NPC Ryan suggests, the path their dancer takes, or something of their own, and the last two are shapes. A shape's matched by how it goes, whatever size it's drawn. Pure.
 */
import { arrayOf, isNumber, isRecord } from "../services/json-guards";
import type { Point, Side, Stroke } from "./thumbs";
import type { Want } from "./wants";

export type Dot = readonly [x: number, y: number];
/** `points` starts at 0, 0 and is 1 long altogether, with y going down; one point is a tap. `long` is how long it was drawn (px). With no side, either will do. */
/** A path can be drawn small, with a thumb where the hands are, or on the floor, where the dancer goes along under the finger. A `round` is a turn on the spot, drawn on the floor round the dancer. */
export interface Drawn { readonly kind: "path" | "floor" | "round" | "own"; readonly side: Side | null; readonly points: readonly Dot[]; readonly long: number }
/** Null is what NPC Ryan suggests. */
export type Pick = Drawn | null;

/** Even steps along a shape, and how far a thumb goes before it isn't a tap (px). */
const [STEPS, TAP] = [16, 26];
/** Pixels of thumb for a metre of floor, and the least and most that's asked for. */
const [A_METRE, LEAST, MOST] = [45, 70, 260];
/** On the floor it's as long as it is: points for a metre, and the most there could be. */
export const FLOOR_METRE = 100;
const LONGEST = 3000;
/** How far apart two shapes can be and be the same, on average, for a shape that's 1 long. About 25 degrees, for a straight line. */
const NEAR = 0.22;
/** How much of it has to be drawn. */
const MOST_OF = 0.7;

const between = ([a, b]: Dot, [c, d]: Dot): number => Math.hypot(c - a, d - b);
const longOf = (path: readonly Dot[]): number => path.reduce((sum, p, k) => sum + (k === 0 ? 0 : between(path[k - 1] ?? p, p)), 0);
/** The first `part` of a path in even steps, from 0, 0, and 1 long. */
function even(path: readonly Dot[], part = 1): readonly Dot[] {
  const [first] = path;
  const whole = longOf(path) * part;
  if (first === undefined || whole === 0) return [[0, 0]];
  const out: Dot[] = [];
  let [k, gone] = [0, 0];
  for (let n = 0; n <= STEPS; n++) {
    const want = (whole * n) / STEPS;
    let [a, b] = [path[k] ?? first, path[k + 1]];
    while (b !== undefined && gone + between(a, b) < want && path[k + 2] !== undefined) { gone += between(a, b); k += 1; [a, b] = [path[k] ?? a, path[k + 1]]; }
    const u = b === undefined ? 0 : Math.min(1, (want - gone) / (between(a, b) || 1));
    const [x, y] = [a[0] + ((b?.[0] ?? a[0]) - a[0]) * u, a[1] + ((b?.[1] ?? a[1]) - a[1]) * u];
    out.push([(x - first[0]) / whole, (y - first[1]) / whole]);
  }
  return out;
}
/** Leaves out a thumb's shaking. */
function smooth(points: readonly Point[]): readonly Dot[] {
  const out: Dot[] = [];
  for (const { x, y } of points) { const was = out.at(-1); if (was === undefined || between(was, [x, y]) >= 5) out.push([x, y]); }
  return out;
}
const tidy = (points: readonly Dot[]): readonly Dot[] => points.map(([x, y]) => [Math.round(x * 1000) / 1000 + 0, Math.round(y * 1000) / 1000 + 0]); // And never -0, which JSON loses.

export function ownOf(side: Side, points: readonly Point[]): Drawn {
  const path = smooth(points);
  const long = longOf(path);
  return long < TAP ? { kind: "own", side, points: [[0, 0]], long: 0 } : { kind: "own", side, points: tidy(even(path)), long: Math.round(Math.min(MOST, long)) };
}
/** From how far to their right and ahead of where they started they've got, in metres. */
export const pathOf = (steps: readonly { readonly right: number; readonly ahead: number }[]): Drawn => {
  const path = steps.map(({ right, ahead }): Dot => [right, -ahead]);
  return { kind: "path", side: null, points: tidy(even(path)), long: Math.round(Math.max(LEAST, Math.min(MOST, longOf(path) * A_METRE))) };
};
/** The same path, for drawing on the floor. */
export const onFloorOf = (steps: readonly { readonly right: number; readonly ahead: number }[], kind: "floor" | "round" = "floor"): Drawn => ({ ...pathOf(steps), kind, long: Math.round(Math.min(LONGEST, longOf(steps.map(({ right, ahead }): Dot => [right, ahead])) * FLOOR_METRE)) });
export const isOnFloor = (d: Pick | undefined): boolean => d?.kind === "floor" || d?.kind === "round";
/** What a finger's drawn, for one of these: where it's been on the floor, if that's where it's drawn. */
export const pointsFor = (drawn: Drawn, { points, floor }: Stroke): readonly Point[] => (isOnFloor(drawn) ? floor ?? [] : points);
export const isTap = ({ points }: Drawn): boolean => points.length < 2;

/** How near the path a finger has to be, how much of the path it can miss at once, and at the start, where their own dancer's stood on it; and how much of it will do. */
const [BESIDE, SKIPS, STARTS, ALONG] = [0.55 * FLOOR_METRE, 0.25, 0.45, 0.8];
/** On the floor it's where the finger is that counts, and not the shape of it: it goes along the path, and what's off it is left out. */
function along({ points, long }: Drawn, path: readonly Dot[]): { readonly u: number; readonly ok: boolean } {
  const near = Math.min(BESIDE, Math.max(25, long / 2));
  let [u, on] = [0, 0];
  for (const [x, y] of path) {
    const most = u + (on === 0 ? STARTS : Math.max(SKIPS, 40 / long));
    let best = { off: Infinity, at: u };
    points.slice(1).forEach(([c, d], k) => {
      const [a, b] = points[k] ?? [0, 0];
      const [dx, dy] = [(c - a) * long, (d - b) * long];
      const part = Math.max(0, Math.min(1, ((x - a * long) * dx + (y - b * long) * dy) / (dx * dx + dy * dy || 1)));
      const at = (k + part) / (points.length - 1);
      if (at < u || at > most) return;
      const off = Math.hypot(x - a * long - dx * part, y - b * long - dy * part);
      if (off < best.off) best = { off, at };
    });
    if (best.off <= near) { u = best.at; on += 1; }
  }
  return { u, ok: u >= ALONG && on >= 0.6 * path.length };
}
/** Degrees from one way to another, more than nothing to the right. */
const byFrom = ([a, b]: Dot, [c, d]: Dot): number => (Math.atan2(a * d - b * c, a * c + b * d) * 180) / Math.PI;
/** A turn's drawn small, right beside them, so it's only which way round them the finger goes, and how far, that counts. Their middle is a little further on than their feet, as they're seen from behind and above; right on it there's no telling which way round it is, and out past here isn't at them (cm). How much of the turn will do. */
const [MIDDLE, TOO_NEAR, TOO_FAR, HALF_OF] = [12, 10, 170, 0.5];
export function roundBy(path: readonly Dot[]): number {
  const at = path.map(([x, y]): Dot => [x, y + MIDDLE]).filter(([x, y]) => { const far = Math.hypot(x, y); return far > TOO_NEAR && far < TOO_FAR; });
  // Over from one side of them to the other isn't round them.
  return at.slice(1).reduce((sum, p, k) => { const by = byFrom(at[k] ?? p, p); return Math.abs(by) > 100 ? sum : sum + by; }, 0);
}
function roundThem({ points }: Drawn, path: readonly Dot[]): { readonly u: number; readonly ok: boolean } {
  const ways = points.slice(1).map(([x, y], k): Dot => [x - (points[k]?.[0] ?? 0), y - (points[k]?.[1] ?? 0)]);
  const all = ways.slice(1).reduce((sum, w, k) => sum + byFrom(ways[k] ?? w, w), 0);
  const u = all === 0 ? 0 : Math.max(0, Math.min(1, roundBy(path) / (0.9 * all)));
  return { u, ok: u >= HALF_OF };
}
/** How far through it a thumb's got, from 0 to 1, and whether that would do. */
export function match(drawn: Drawn, points: readonly Point[]): { readonly u: number; readonly ok: boolean } {
  if (drawn.kind === "round") return roundThem(drawn, smooth(points));
  if (drawn.kind !== "floor") return byShape(drawn, points);
  const it = along(drawn, smooth(points));
  // Drawn smaller than it is, it's still that way they're going.
  return !it.ok && byShape(drawn, points).ok ? { u: 1, ok: true } : it;
}
function byShape(drawn: Drawn, points: readonly Point[]): { readonly u: number; readonly ok: boolean } {
  const path = smooth(points);
  const long = longOf(path);
  if (isTap(drawn)) return long < TAP && points.length > 0 ? { u: 1, ok: true } : { u: 0, ok: false };
  if (long < 8) return { u: 0, ok: false };
  const did = even(path);
  const about = Math.min(1, long / drawn.long);
  let best = { u: 0, off: Infinity, all: Infinity };
  for (let n = 2; n <= 10; n++) {
    const u = n / 10;
    const it = even(drawn.points, u);
    const off = did.reduce((sum, p, k) => sum + between(p, it[k] ?? p), 0) / did.length;
    // On a straight line it could be anywhere along it, and then it's as far as the thumb's gone.
    const all = off + 0.12 * Math.abs(u - about);
    if (all < best.all) best = { u, off, all };
  }
  return best.off > NEAR ? { u: 0, ok: false } : { u: Math.min(best.u, about), ok: best.u >= MOST_OF && about >= 0.4 };
}

/** What to do, for one they've chosen. */
export function doDrawn(d: Drawn): string {
  if (d.kind === "path") return "Draw your path";
  if (d.kind === "floor") return "Draw your path on the floor";
  if (d.kind === "round") return "Draw your turn on the floor";
  return isTap(d) ? `Tap the ${d.side ?? "right"} side` : `Draw yours with your ${d.side ?? "right"} thumb`;
}
/** The same kind of piece, wherever it comes. */
export const blockOf = ({ act, way, half, hands }: Want): string => [act, ...(act === "turn" || act === "slide" ? [way] : []), ...(act === "turn" && half ? ["half"] : []), ...hands].join(" ");

const isDot = (v: unknown): v is Dot => Array.isArray(v) && v.length === 2 && v.every((n) => isNumber(n) && Math.abs(n) <= 2);
export function readDrawn(v: unknown): Pick {
  if (!isRecord(v)) return null;
  const { kind, side } = v;
  const points = arrayOf(v["points"], isDot).slice(0, STEPS + 1);
  if ((kind !== "path" && kind !== "floor" && kind !== "round" && kind !== "own") || points.length === 0) return null;
  return { kind, side: side === "left" || side === "right" ? side : null, points, long: isNumber(v["long"]) ? Math.max(0, Math.min(kind === "floor" || kind === "round" ? LONGEST : MOST, v["long"])) : LEAST };
}
