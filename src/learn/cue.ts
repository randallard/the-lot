/**
 * 🧪 **What a player's chosen to do for a piece of a move** (Ryan, 2026-12-31, exploratory): *"talk them through choosing the thumb movements to depict the building blocks, so they can choose what makes
 * sense to them"*. It's what NPC Ryan suggests, the path their dancer takes, or something of their own, and the last two are shapes. A shape's matched by how it goes, whatever size it's drawn. Pure.
 */
import { arrayOf, isNumber, isRecord } from "../services/json-guards";
import type { Point, Side } from "./thumbs";
import type { Want } from "./wants";

export type Dot = readonly [x: number, y: number];
/** `points` starts at 0, 0 and is 1 long altogether, with y going down; one point is a tap. `long` is how long it was drawn (px). With no side, either will do. */
export interface Drawn { readonly kind: "path" | "own"; readonly side: Side | null; readonly points: readonly Dot[]; readonly long: number }
/** Null is what NPC Ryan suggests. */
export type Pick = Drawn | null;

/** Even steps along a shape, and how far a thumb goes before it isn't a tap (px). */
const [STEPS, TAP] = [16, 26];
/** Pixels of thumb for a metre of floor, and the least and most that's asked for. */
const [A_METRE, LEAST, MOST] = [45, 70, 260];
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
export const isTap = ({ points }: Drawn): boolean => points.length < 2;

/** How far through it a thumb's got, from 0 to 1, and whether that would do. */
export function match(drawn: Drawn, points: readonly Point[]): { readonly u: number; readonly ok: boolean } {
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
  return isTap(d) ? `Tap the ${d.side ?? "right"} side` : `Draw yours with your ${d.side ?? "right"} thumb`;
}
/** The same kind of piece, wherever it comes. */
export const blockOf = ({ act, way, half, hands }: Want): string => [act, ...(act === "turn" || act === "slide" ? [way] : []), ...(act === "turn" && half ? ["half"] : []), ...hands].join(" ");

const isDot = (v: unknown): v is Dot => Array.isArray(v) && v.length === 2 && v.every((n) => isNumber(n) && Math.abs(n) <= 2);
export function readDrawn(v: unknown): Pick {
  if (!isRecord(v)) return null;
  const { kind, side } = v;
  const points = arrayOf(v["points"], isDot).slice(0, STEPS + 1);
  if ((kind !== "path" && kind !== "own") || points.length === 0) return null;
  return { kind, side: side === "left" || side === "right" ? side : null, points, long: isNumber(v["long"]) ? Math.max(0, Math.min(MOST, v["long"])) : LEAST };
}
