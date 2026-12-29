/** 🧪 What there is to call from where a set is (`#squares`), for the buttons and for the voice (2026-12-29, exploratory). */
import { callsNow, type Danced, type SquareSet } from "square-one";
import { drawn } from "./called";

/** One hand of a Square Thru is only a pull by, so it isn't offered. */
export const offered = ({ call }: Danced): boolean => drawn(call) && !(call.count === 1 && call.call.endsWith("square-thru"));
/** The call that got a set to each place: a Sweep a Quarter goes on from the one before it. */
const cameBy = new WeakMap<SquareSet, Danced>();
export function offersFrom(at: SquareSet): readonly Danced[] {
  // A Dosado leaves the very same set, which would then have come by two calls: it gets its own.
  const all = callsNow(at, cameBy.get(at)).filter(offered).map((d) => (d.after === at ? { ...d, after: { ...at } } : d));
  for (const d of all) cameBy.set(d.after, d);
  return all;
}
