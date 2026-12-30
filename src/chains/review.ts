/**
 * 🧪 **What there is to say about a whole chain of calls** (2026-12-29), and only when there's something: how each call follows the ones
 * before it is `relation.ts`. These are notes for the caller, never a mark out of ten. The lengths are Rich Reel's ("Points for Better
 * Calling"); the other limits are ours, to be tuned.
 */
import { DANCERS, fasr, type CallPart, type Danced, type SquareCall, type SquareDancer } from "square-one";
import { lopsided } from "./flow";

export type Ending = "allemande" | "grand" | "straight";

const STOOD = 16;
const RECENT = 10;

const people = (parts: readonly CallPart[]): ReadonlySet<SquareDancer> => new Set(parts.flatMap((p) => [...p.pairs.flat(), ...(p.alone ?? [])]));
const partsOf = (step: Danced["steps"][number]): readonly CallPart[] => [step, ...(step.also ?? [])];

/** How they got home: by an Allemande Left, by a Right and Left Grand without one, or with neither. */
export function endingOf(calls: readonly SquareCall[]): Ending {
  const last = calls.slice(-3).map((c) => c.call);
  if (last.includes("allemande-left")) return "allemande";
  return last.includes("right-and-left-grand") || last.includes("weave-the-ring") ? "grand" : "straight";
}
const ENDING: Readonly<Record<Ending, string>> = { allemande: "with an Allemande Left", grand: "with a Right and Left Grand and no Allemande", straight: "straight home, with no Allemande or Grand" };

/** Each dancer's beats of dancing, and the longest they stood while others danced. */
export function workOf(danced: readonly Danced[]): Readonly<Record<SquareDancer, { readonly busy: number; readonly stood: number; readonly from: number; readonly to: number }>> {
  const each = (key: SquareDancer) => {
    let [busy, standing, stood, since, from, to] = [0, 0, 0, 0, 0, 0];
    danced.forEach(({ steps }, i) => {
      for (const step of steps) {
        const long = step.to - step.from;
        if (people(partsOf(step)).has(key)) { busy += long; standing = 0; continue; }
        if (standing === 0) since = i;
        standing += long;
        if (standing > stood) [stood, from, to] = [standing, since, i];
      }
    });
    return { busy, stood, from, to };
  };
  return { "1b": each("1b"), "1g": each("1g"), "2b": each("2b"), "2g": each("2g"), "3b": each("3b"), "3g": each("3g"), "4b": each("4b"), "4g": each("4g") };
}

const plural = (n: number, one: string): string => `${String(n)} ${one}${n === 1 ? "" : "s"}`;

/** The worst of it first. `others` are the calls of the chains danced before this one, newest first. */
export function wholeChain(danced: readonly Danced[], others: readonly (readonly SquareCall[])[]): readonly string[] {
  const calls = danced.map((d) => d.call);
  const n = calls.length;
  const says: string[] = [];
  if (n < 5) says.push("It’s very short. Most chains are 15 to 20 calls, and an opener 5 to 10.");
  if (n > 20) says.push("It’s long. Most chains are 15 to 20 calls.");
  says.push(...lopsided(danced));

  const work = workOf(danced);
  const busy = (keys: readonly SquareDancer[]) => keys.reduce((sum, key) => sum + work[key].busy, 0) / keys.length;
  const [heads, sides] = [busy(["1b", "1g", "3b", "3g"]), busy(["2b", "2g", "4b", "4g"])];
  if (Math.min(heads, sides) < 0.7 * Math.max(heads, sides)) says.push(`The ${heads < sides ? "sides" : "heads"} dance ${String(Math.round(Math.max(heads, sides)))} beats, and the ${heads < sides ? "heads" : "sides"} only ${String(Math.round(Math.min(heads, sides)))}.`);
  const { stood, from, to } = work[DANCERS.reduce((a, b) => (work[b].stood > work[a].stood ? b : a))];
  if (stood >= STOOD) says.push(`Somebody stands for ${String(Math.round(stood))} beats, ${from === to ? `in call ${String(from + 1)}` : `from call ${String(from + 1)} to ${String(to + 1)}`}.`);

  // Home, and the Grand's circle, always have couples as they started or by turns.
  const orders = danced.flatMap((d) => { const now = fasr(d.after); return now === null || now.formation === "squared-set" || now.formation === "rlg-circle" ? [] : [now.arrangement]; });
  if (orders.length >= 6 && orders.every((is) => is === "normal-couples")) says.push("They’re in normal couples after every call. A Half Sashay or a Rollaway would mix them up.");

  const met = new Map<SquareDancer, Set<SquareDancer>>(DANCERS.map((key) => [key, new Set<SquareDancer>()]));
  for (const d of danced) for (const step of d.steps) for (const part of partsOf(step)) if (part.hand !== "none") for (const [a, b] of part.pairs) { met.get(a)?.add(b); met.get(b)?.add(a); }
  const fewest = Math.min(...[...met.values()].map((s) => s.size));
  if (n >= 8 && fewest <= 2) says.push(fewest === 0 ? "Somebody never takes hands with anyone." : `Somebody takes hands with only ${plural(fewest, "other dancer")}.`);

  const recent = others.slice(0, RECENT);
  const opening = (c: readonly SquareCall[]) => c.slice(0, 2).map((x) => `${x.call} ${String(x.count)}`).join("/");
  const same = recent.filter((c) => opening(c) === opening(calls)).length;
  if (same > 0) says.push(`It opens like ${same === 1 ? "one" : String(same)} of your last ${String(recent.length + 1)}.`);
  const end = endingOf(calls);
  if (recent.length >= 3 && recent.every((c) => endingOf(c) === end)) says.push(`It ends ${ENDING[end]}, like all your last ${String(recent.length + 1)}.`);
  return says;
}
