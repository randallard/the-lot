/**
 * 🧪 **Waiting in a star** (2026-12-29, exploratory): four boys who've turned a Left Hand Star stay in it, left hands in the middle, for as long as there might be a Star Promenade to come.
 * square-one has them home by then, as it has the heads home after a call of theirs (`get-in.ts`). Here a boy's place in the star stands for his place in the square, so there's a way back.
 */
import { DANCERS, formationOf, type Placement, type SquareSet as Placements } from "square-one";

const isBoy = (key: string): boolean => key.endsWith("b");
/** Counterclockwise round the middle from here, which is the way a star by the left goes. */
const onward = (x: number, y: number): number => ((Math.atan2(y, x) * 180) / Math.PI + 90 + 360) % 360;
const changed = (at: Placements, of: (p: Placement) => Placement): Placements => Object.fromEntries(DANCERS.map((k) => [k, isBoy(k) ? of(at[k]) : at[k]])) as unknown as Placements /* cast: every dancer's there (ADR-0071) */;

/** The boys of a square in to a star. */
export const starIn = (at: Placements): Placements => changed(at, ({ x, y }) => ({ x: Math.sign(x), y: Math.sign(y), facing: onward(Math.sign(x), Math.sign(y)) }));
/** Whether that's where they are. */
export const inStar = (at: Placements): boolean => formationOf(at) === null && DANCERS.every((k) => !isBoy(k) || (Math.abs(at[k].x) === 1 && Math.abs(at[k].y) === 1 && at[k].facing % 90 === 45));
/** And back to the square: each a step behind the girl he's beside. */
export const starOut = (at: Placements): Placements => changed(at, ({ x, y }) => (x * y > 0 ? { x, y: 3 * y, facing: y < 0 ? 90 : 270 } : { x: 3 * x, y, facing: x < 0 ? 0 : 180 }));
