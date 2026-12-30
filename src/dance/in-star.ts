/**
 * 🧪 **Waiting in a star** (2026-12-29, exploratory): four boys who've turned a Left Hand Star stay in it, left hands in the middle, for as long as there might be a Star Promenade to come; and four girls in a
 * Right Hand Star, with their right (2026-12-30), which is the same in the mirror. square-one has them home by then, as it has the heads home after a call of theirs (`get-in.ts`). Here somebody's place in the
 * star stands for their place in the square, so there's a way back.
 */
import { DANCERS, formationOf, type Danced, type Placement, type SquareSet as Placements } from "square-one";

export type InStar = "boys" | "girls";
const isIn = (key: string, who: InStar): boolean => key.endsWith("b") === (who === "boys");
/** The way round a star of theirs goes: counterclockwise by the left. */
export const wayOf = (who: InStar): 1 | -1 => (who === "boys" ? 1 : -1);
/** The way they face in it, from here. */
const onward = (x: number, y: number, who: InStar): number => ((Math.atan2(y, x) * 180) / Math.PI + 90 * wayOf(who) + 360) % 360;
const changed = (at: Placements, who: InStar, of: (p: Placement) => Placement): Placements => Object.fromEntries(DANCERS.map((k) => [k, isIn(k, who) ? of(at[k]) : at[k]])) as unknown as Placements /* cast: every dancer's there (ADR-0071) */;

/** Whose star this is, if it's one they'd wait in. */
export const starOf = ({ call: { call, who } }: Danced): InStar | null => (call === "left-hand-star" && who === "boys" ? "boys" : call === "right-hand-star" && who === "girls" ? "girls" : null);
/** The boys, or the girls, of a square in to a star. */
export const starIn = (at: Placements, who: InStar): Placements => changed(at, who, ({ x, y }) => ({ x: Math.sign(x), y: Math.sign(y), facing: onward(Math.sign(x), Math.sign(y), who) }));
/** Who's in one, if that's where they are. */
export const inStar = (at: Placements): InStar | null => {
  if (formationOf(at) !== null) return null;
  return (["boys", "girls"] as const).find((who) => DANCERS.every((k) => { const { x, y, facing } = at[k]; return !isIn(k, who) || (Math.abs(x) === 1 && Math.abs(y) === 1 && (facing - onward(x, y, who)) % 360 === 0); })) ?? null;
};
/** Whether dancer `d` is one of those. */
export const isInStar = (d: number, who: InStar): boolean => (d % 2 === 0) === (who === "boys");
/** And back to the square: each a step behind whoever they're beside. */
export const starOut = (at: Placements, who: InStar): Placements => changed(at, who, ({ x, y }) => (x * y * wayOf(who) > 0 ? { x, y: 3 * y, facing: y < 0 ? 90 : 270 } : { x: 3 * x, y, facing: x < 0 ? 0 : 180 }));
