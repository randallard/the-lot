/**
 * 🧪 **A star that goes on turning while they wait** (2026-12-30, exploratory): four boys by the left, or four girls by the right, waiting for a Star Promenade (`in-star.ts`). Each quarter is on to the next one
 * they could pick up, so it isn't only how they're drawn: it's the same star, a quarter longer. That's what's kept in the chain, too.
 */
import { dance, type Danced, type SquareCall, type SquareSet as Placements } from "square-one";
import { starOf } from "./in-star";

const onward = new WeakMap<Placements, Placements>();
const rings = new WeakMap<Placements, object>();
/** The square with those in the star a quarter further round it. Four of those is the very same set again. */
function placesOn(stand: Placements, call: SquareCall): Placements {
  const known = onward.get(stand);
  if (known !== undefined) return known;
  const ring = {};
  const all = [stand];
  for (let n = 0; n < 3; n++) { const at = all[n] ?? stand; all.push(dance(at, { ...call, count: 1 })?.after ?? at); }
  all.forEach((at, i) => { onward.set(at, all[(i + 1) % 4] ?? stand); rings.set(at, ring); });
  return onward.get(stand) ?? stand;
}
/** How far they've gone round since they went in (quarters). */
const gone = (star: Danced): number => star.round ?? star.call.count ?? 4;
/** The star they're in, a quarter longer. Past twice round it's counted from once. */
export function starOn(star: Danced): Danced {
  const count = (star.call.count ?? 4) + 1;
  return { ...star, call: { ...star.call, count: (count > 8 ? count - 4 : count) as NonNullable<SquareCall["count"]> /* cast: it's 5 to 8 here (ADR-0071) */ }, round: gone(star) + 1, after: placesOn(star.after, star.call) };
}
/** Whether it's the same star, however far it's gone since. */
export const isStarOn = (a: Placements, b: Placements): boolean => { const ring = rings.get(a); return ring !== undefined && ring === rings.get(b); };

const waits = new WeakMap<Danced, Placements>();
/** Where the star has to have got to for this call, if it's for somebody they hadn't come to yet. */
export const waitsFor = (danced: Danced | undefined): Placements | null => (danced === undefined ? null : waits.get(danced) ?? null);
/** How many quarters that is from here. */
export function quartersTo(stand: Placements, until: Placements): number {
  let [at, n] = [stand, 0];
  while (at !== until && n < 4) { at = onward.get(at) ?? at; n++; }
  return n % 4;
}
/** A Star Promenade out of this star when it next comes to their partners, or their corners. */
export function comingTo(star: Danced, whom: "partner" | "corner"): Danced | null {
  const who = starOf(star);
  if (who === null) return null;
  let then = star;
  for (let n = 0; n < 4; n++) {
    if (gone(then) % 4 === (whom === "partner" ? 0 : 3)) {
      const danced = dance(then.after, { call: "star-promenade", who });
      if (danced === null) return null;
      const made: Danced = { ...danced, picksUp: whom };
      if (n > 0) waits.set(made, then.after);
      return made;
    }
    then = starOn(then);
  }
  return null;
}
