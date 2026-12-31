/**
 * 🧪 **Your thumbs are your hands** (Ryan, 2026-12-30, exploratory): what a thumb on the glass says. The side it's on is the hand it gives, for as long as it's down, and
 * how it moves is how they go: up is ahead, down is back, and a curve is a turn, further round the longer it goes on. The floor's seen from behind, so left is always their left. Pure.
 */
export type Side = "left" | "right";
/** Pixels, with y going down as a page's does, and the band's beat. */
export interface Point { readonly x: number; readonly y: number; readonly beat: number }
export interface Stroke { readonly side: Side; readonly points: readonly Point[]; /** Where it's been on the floor, from where the piece starts: hundredths of a metre, to their right and back. */ readonly floor?: readonly Point[]; /** The beat it was lifted on. */ readonly up: number | null }

/** What it's come to so far. */
export interface Going { readonly way: Side | "ahead" | "back"; /** Half round, or only a quarter. */ readonly half: boolean }

/** A thumb's never quite still (px). Then how far it has to go to mean anything. */
export const [STILL, ENOUGH] = [12, 26];
/** Degrees its path has bent: enough to be a curve, and enough to be a half and not a quarter. */
const [BENT, HALF] = [60, 110];

/** Only where it's really moved on, so a shake in it isn't a bend. */
function spaced(points: readonly Point[]): readonly Point[] {
  const out: Point[] = [];
  for (const p of points) { const was = out.at(-1); if (was === undefined || Math.hypot(p.x - was.x, p.y - was.y) >= STILL) out.push(p); }
  return out;
}
/** How far round it's curved, in degrees, more than nothing to the right. */
export function bentBy(points: readonly Point[]): number {
  const path = spaced(points);
  const ways = path.slice(1).map((p, k) => { const was = path[k] ?? p; return Math.atan2(p.y - was.y, p.x - was.x); });
  return (ways.slice(1).reduce((sum, a, k) => { const by = a - (ways[k] ?? a); return sum + Math.atan2(Math.sin(by), Math.cos(by)); }, 0) * 180) / Math.PI;
}
export function goingOf(points: readonly Point[]): Going | null {
  const path = spaced(points);
  const [first, last] = [path[0], path.at(-1)];
  if (first === undefined || last === undefined) return null;
  const bent = bentBy(points);
  if (Math.abs(bent) >= BENT) return { way: bent > 0 ? "right" : "left", half: Math.abs(bent) >= HALF };
  const [dx, dy] = [last.x - first.x, last.y - first.y];
  if (Math.hypot(dx, dy) < ENOUGH) return null;
  if (Math.abs(dx) > 0.7 * Math.abs(dy)) return { way: dx > 0 ? "right" : "left", half: false };
  return { way: dy < 0 ? "ahead" : "back", half: false };
}
/** The beat it first moved on, if it has. */
export function movedOn(points: readonly Point[]): number | null {
  const [first] = points;
  return first === undefined ? null : points.find((p) => Math.hypot(p.x - first.x, p.y - first.y) >= STILL)?.beat ?? null;
}
/** The part of a stroke since `beat`: a thumb that was down already starts again from where it was. */
export function since({ points }: Pick<Stroke, "points">, beat: number): readonly Point[] {
  const n = points.findIndex((p) => p.beat >= beat);
  return n === -1 ? points.slice(-1) : points.slice(Math.max(0, n - 1));
}
