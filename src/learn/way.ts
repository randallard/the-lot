/**
 * 🧪 From where they're standing to a call they'd like to learn (2026-12-30, exploratory). Four dancers are half of a real set of eight, and `four.ts`
 * says what's theirs. A look round costs a few milliseconds a place, so it's done a little at a time between calls, and what's been found is kept.
 */
import { DANCERS, legalNow, partsIn, type Danced, type SquareCallId, type SquareDancer, type SquareSet } from "square-one";
import { forFour } from "./four";

/** Nobody calls a Square Thru 1: it's a Pull By. */
const isCalled = ({ call: { call, count } }: Danced): boolean => count !== 1 || (call !== "square-thru" && call !== "left-square-thru");
export const callsFor = (at: SquareSet, eight: boolean): readonly Danced[] => { const all = legalNow(at).filter(isCalled); return eight ? all : all.filter((d) => forFour(at, d)); };

/** What's called to get somewhere, plainest first. */
const PLAIN: readonly SquareCallId[] = ["right-and-left-thru", "star-thru", "pass-thru", "partner-trade", "swing-thru", "square-thru", "ocean-wave", "touch-a-quarter", "slide-thru", "trade", "run", "bend-the-line", "wheel-and-deal", "ladies-chain", "circulate", "pass-the-ocean", "recycle", "centers-in", "cast-off-three-quarters", "half-tag", "extend", "u-turn-back", "promenade", "allemande-left"];
/** A place is where everybody is and faces, whichever whole turn they're on. */
const placeOf = (s: SquareSet): string => DANCERS.map((k) => `${s[k].x.toFixed(2)} ${s[k].y.toFixed(2)} ${String(((s[k].facing % 360) + 360) % 360)}`).join("|");
interface Looking { readonly queue: { readonly at: SquareSet; readonly first: Danced | null; readonly deep: number }[]; readonly seen: Set<string>; found: Danced | "none" | null }
const kept = new Map<string, Looking>();
/** Places looked at in a go, how many calls it'll take to get there, and how many places before it's given up. */
const [A_GO, FAR, MOST] = [2, 4, 500];

/** The next call on the way to `target`, "none" if there's no way that's found, or null while it's still looking: ask again. */
export function toward(at: SquareSet, target: SquareCallId, eight: boolean, me: SquareDancer): Danced | "none" | null {
  const key = `${target} ${String(eight)} ${me} ${placeOf(at)}`;
  let l = kept.get(key);
  if (l === undefined) {
    if (kept.size > 60) kept.clear();
    l = { queue: [{ at, first: null, deep: 0 }], seen: new Set([placeOf(at)]), found: null };
    kept.set(key, l);
  }
  for (let n = 0; n < A_GO && l.found === null; n++) {
    const now = l.queue.shift();
    if (now === undefined || l.seen.size > MOST) { l.found = "none"; break; }
    const here = callsFor(now.at, eight);
    // It's no lesson if all they do is watch, so boys trade for a boy.
    const some = here.filter((d) => d.call.call === target);
    const there = some.find((d) => partsIn(now.at, d, me).some((p) => p.turns.length > 0 || p.flow.start !== "still")) ?? some[0];
    if (there !== undefined) { l.found = now.first ?? there; break; }
    if (now.deep >= FAR) continue;
    for (const id of PLAIN) for (const d of here) {
      if (d.call.call !== id) continue;
      const place = placeOf(d.after);
      if (l.seen.has(place)) continue;
      l.seen.add(place);
      l.queue.push({ at: d.after, first: now.first ?? d, deep: now.deep + 1 });
    }
  }
  return l.found;
}
