/** 🧪 What there is to call from where a set is (`#squares`), for the buttons and for the voice (2026-12-29, exploratory). */
import { legalNow, type Danced, type SquareSet } from "square-one";
import { drawn } from "./called";
import { comingTo } from "./star-on";

/** One hand of a Square Thru, or of an Eight Chain Thru, is only a pull by, so it isn't offered. */
export const offered = ({ call }: Danced): boolean => drawn(call) && !(call.count === 1 && (call.call.endsWith("square-thru") || call.call === "eight-chain-thru"));
/** The call that got a set to each place: a Sweep a Quarter goes on from the one before it, and so does who it's to. */
const cameBy = new WeakMap<SquareSet, Danced>();
export function offersFrom(at: SquareSet): readonly Danced[] {
  // A Dosado leaves the very same set, which would then have come by two calls: it gets its own.
  const all = legalNow(at, cameBy.get(at)).filter(offered).map((d) => (d.after === at ? { ...d, after: { ...at } } : d));
  for (const d of all) cameBy.set(d.after, d);
  const star = cameBy.get(at);
  if (star !== undefined) for (const d of all) if (d.call.call === "star-promenade") outOf.set(d, star);
  return all;
}
/** The star each Star Promenade goes on from. */
const outOf = new WeakMap<Danced, Danced>();
/** This Star Promenade with whoever's named, as soon as the star gets to them. */
export const whenItComesTo = (danced: Danced, whom: "partner" | "corner"): Danced | null => { const star = outOf.get(danced); return star === undefined ? null : comingTo(star, whom); };
/** For calls that didn't come from {@link offersFrom}: the way home, a hint, a chain danced again. */
export const remember = (calls: readonly Danced[]): void => { for (const d of calls) cameBy.set(d.after, d); };
/** Whose turn it still is, heads' or sides', for a call that doesn't say. */
export function turnOf(at: SquareSet): "heads" | "sides" | null {
  const who = cameBy.get(at)?.call.who;
  return who === "heads" || who === "sides" ? who : null;
}
/** By quarters, all the way if nobody says: a circle, a star, or the heads or the sides promenading. */
export const byQuarters = ({ call: { call, who, with: whom } }: Danced): boolean => whom === undefined && (((call === "promenade" || call === "wrong-way-promenade") && who !== "all") || call === "arm-turn" || call === "circle-left" || call === "circle-right" || call === "right-hand-star" || call === "left-hand-star");
/** By how many hands, all eight if nobody says. */
export const byHands = ({ call: { call } }: Danced): boolean => call === "eight-chain-thru";
/** How much of it a call is, of the ones that are asked about: quarters, or hands. */
export const muchOf = (d: Danced): number => d.call.count ?? (byHands(d) ? 8 : 4);
/** Whether it's one button to ask how much of it, and this isn't the one that stands for them all. */
export const isPart = (d: Danced): boolean => (byQuarters(d) && muchOf(d) < 4) || (byHands(d) && muchOf(d) < 8);
