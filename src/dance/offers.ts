/** 🧪 What there is to call from where a set is (`#squares`), for the buttons and for the voice (2026-12-29, exploratory). */
import { legalNow, type Danced, type SquareSet } from "square-one";
import { drawn } from "./called";

/** One hand of a Square Thru, or of an Eight Chain Thru, is only a pull by, so it isn't offered. */
export const offered = ({ call }: Danced): boolean => drawn(call) && !(call.count === 1 && (call.call.endsWith("square-thru") || call.call === "eight-chain-thru"));
/** The call that got a set to each place: a Sweep a Quarter goes on from the one before it, and so does who it's to. */
const cameBy = new WeakMap<SquareSet, Danced>();
export function offersFrom(at: SquareSet): readonly Danced[] {
  // A Dosado leaves the very same set, which would then have come by two calls: it gets its own.
  const all = legalNow(at, cameBy.get(at)).filter(offered).map((d) => (d.after === at ? { ...d, after: { ...at } } : d));
  for (const d of all) cameBy.set(d.after, d);
  return all;
}
/** For calls that didn't come from {@link offersFrom}: the way home, a hint, a chain danced again. */
export const remember = (calls: readonly Danced[]): void => { for (const d of calls) cameBy.set(d.after, d); };
/** Whose turn it still is, heads' or sides', for a call that doesn't say. */
export function turnOf(at: SquareSet): "heads" | "sides" | null {
  const who = cameBy.get(at)?.call.who;
  return who === "heads" || who === "sides" ? who : null;
}
/** By quarters, all the way if nobody says: a circle, a star, or the heads or the sides promenading. */
export const byQuarters = ({ call: { call, who, with: whom } }: Danced): boolean => whom === undefined && (((call === "promenade" || call === "wrong-way-promenade") && who !== "all") || call === "arm-turn" || call === "circle-left" || call === "circle-right" || call === "right-hand-star" || call === "left-hand-star");
