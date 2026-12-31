/**
 * 🧪 **What two couples can dance by themselves** (2026-12-31, exploratory). The four are half of a square of eight, so square-one says what's legal, and this says whether their half of it is all their own. Pure.
 */
import { DANCERS, formationOf, type Danced, type SquareCallId, type SquareSet } from "square-one";
import { US } from "./start";

/** These would fit in half a set by square-one's reckoning, but they're about all eight: two lines, a whole column, or a ring. */
const EIGHT: ReadonlySet<SquareCallId> = new Set<SquareCallId>(["alamo-style", "cloverleaf", "double-pass-thru", "ferris-wheel", "first-couple-go-left", "load-the-boat", "pass-to-the-center", "track-2"]);
/** Half of any of these isn't a formation. */
const RINGS = /circle|ring|promenade|thar|squared-set|inverted-square|out-facing-square/;
/** Everyone, or some of the four whoever's half it is. Heads and sides are about a square of eight. */
const WHO: ReadonlySet<string> = new Set(["all", "boys", "girls", "centers", "ends"]);
/** Whether there's a line down the middle of the set with the four on one side of it, and everybody else on the other. */
const apart = (s: SquareSet): boolean => (["x", "y"] as const).some((way) => [1, -1].some((side) => DANCERS.every((k) => Math.abs(s[k][way]) > 0.4 && side * s[k][way] > 0 === US.includes(k))));

export const forFour = (at: SquareSet, { call, steps, after }: Danced): boolean =>
  WHO.has(call.who) && !EIGHT.has(call.call) && ![at, after].some((s) => RINGS.test(formationOf(s) ?? "")) &&
  steps.every((step) => apart(step.after) && [step, ...(step.also ?? [])].every(({ pairs }) => pairs.every(([a, b]) => US.includes(a) === US.includes(b))));
