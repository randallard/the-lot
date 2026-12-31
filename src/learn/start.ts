/** 🧪 Where four dancers begin, and which four of a set of eight they are (2026-12-30, exploratory). */
import { DANCERS, formationOf, legalNow, SQUARED_SET, type SquareDancer, type SquareSet } from "square-one";

const started = legalNow(SQUARED_SET).find(({ call, after }) => call.call === "square-thru" && call.who === "heads" && formationOf(after) === "eight-chain-thru");
if (started === undefined) throw new Error("way: heads can't get to an Eight Chain Thru");
/** Where four begin: two couples facing. */
export const START: SquareSet = started.after;
/** The four of the eight who are here first. */
export const US: readonly SquareDancer[] = DANCERS.filter((k) => START[k].x > 0);
