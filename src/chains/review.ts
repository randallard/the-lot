/**
 * 🧪 **What there is to say about a chain of calls** (2026-12-29): how long it is, and how much it varies. These are notes for the
 * caller, never a mark out of ten, and never a reason a chain can't be danced. The lengths are Rich Reel's ("Points for Better
 * Calling"); the other limits are ours, to be tuned. Flow and turning aren't here: square-one doesn't say which way anyone turns.
 */
import { DANCERS, fasr, type CallPart, type Danced, type FormationId, type SquareCall, type SquareDancer } from "square-one";

export type About = "length" | "calls" | "shapes" | "order" | "work" | "people" | "opening" | "ending";
export interface Note {
  readonly about: About;
  /** Something to think about changing, or how it is. */
  readonly look: boolean;
  readonly says: string;
  /** Which calls it's about, counting from none. Empty when it's the whole chain. */
  readonly at: readonly number[];
}
export type Ending = "allemande" | "grand" | "straight";

const LONG_STAY = 4;
const STOOD = 16;
const RECENT = 10;

const people = (parts: readonly CallPart[]): ReadonlySet<SquareDancer> => new Set(parts.flatMap((p) => [...p.pairs.flat(), ...(p.alone ?? [])]));
const partsOf = (step: Danced["steps"][number]): readonly CallPart[] => [step, ...(step.also ?? [])];

/** How they got home: by an Allemande Left, by a Right and Left Grand without one, or with neither. */
export function endingOf(calls: readonly SquareCall[]): Ending {
  const last = calls.slice(-3).map((c) => c.call);
  if (last.includes("allemande-left")) return "allemande";
  return last.includes("right-and-left-grand") ? "grand" : "straight";
}
const ENDING: Readonly<Record<Ending, string>> = { allemande: "with an Allemande Left", grand: "with a Right and Left Grand and no Allemande", straight: "straight home, with neither an Allemande nor a Grand" };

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

const range = (from: number, to: number): readonly number[] => Array.from({ length: to - from + 1 }, (_, i) => from + i);
const times = (n: number): string => (n === 2 ? "twice" : `${String(n)} times`);
const plural = (n: number, one: string): string => `${String(n)} ${one}${n === 1 ? "" : "s"}`;

/** Where each thing comes, by what it's called. */
function places<T>(all: readonly T[], key: (x: T) => string): ReadonlyMap<string, readonly number[]> {
  const out = new Map<string, number[]>();
  all.forEach((x, i) => { const k = key(x); out.set(k, [...(out.get(k) ?? []), i]); });
  return out;
}

/** The longest runs of two or more that come again without overlapping, leaving out any that are only part of a longer one. */
export function runsAgain(ids: readonly string[]): readonly { readonly long: number; readonly at: readonly number[] }[] {
  const out: { long: number; at: readonly number[] }[] = [];
  for (let long = Math.floor(ids.length / 2); long >= 2; long--) {
    const starts = places(range(0, ids.length - long), (k) => ids.slice(k, k + long).join(" "));
    for (const all of starts.values()) {
      const at = all.reduce<readonly number[]>((kept, k) => (k >= (kept.at(-1) ?? -long) + long ? [...kept, k] : kept), []);
      const within = at.every((k) => out.some((o) => o.at.some((from) => k >= from && k + long <= from + o.long)));
      if (at.length > 1 && !within) out.push({ long, at });
    }
  }
  return out;
}

export interface Naming { readonly call: (call: SquareCall) => string; /** With who it's to. */ readonly saying: (call: SquareCall) => string; readonly formation: (id: FormationId) => string }

/**
 * `danced` is the chain from home, `beats` how long it takes as it's drawn, and `others` the calls of the chains before it, newest first.
 */
export function review(danced: readonly Danced[], beats: number, bpm: number, others: readonly (readonly SquareCall[])[], name: Naming): readonly Note[] {
  const calls = danced.map((d) => d.call);
  const n = calls.length;
  const notes: Note[] = [];
  const say = (about: About, look: boolean, says: string, at: readonly number[] = []) => { notes.push({ about, look, says, at }); };

  const long = `${plural(n, "call")}, about ${String(Math.round((60 * beats) / bpm))} seconds`;
  if (n < 5) say("length", true, `${long}. That's very short.`);
  else if (n <= 10) say("length", false, `${long}. Right for an opener; most chains run 15 to 20.`);
  else if (n < 15) say("length", false, `${long}. A little under the usual 15 to 20.`);
  else if (n <= 20) say("length", false, `${long}. The usual length.`);
  else say("length", true, `${long}. Longer than the usual 15 to 20.`);

  // By the call alone: Heads and then Sides doing it is still the same call again.
  const by = places(calls, (c) => c.call);
  const often = [...by.values()].filter((at) => at.length >= 3);
  for (const at of often) say("calls", true, `${name.call({ ...calls[at[0] ?? 0] as SquareCall, who: "all" })} comes ${times(at.length)}.`, at);
  for (const { long, at } of runsAgain(calls.map((c) => c.call))) {
    say("calls", true, `The same ${String(long)} calls in a row come ${times(at.length)}: ${calls.slice(at[0], (at[0] ?? 0) + long).map((c) => name.call(c)).join(", ")}.`, at.flatMap((k) => range(k, k + long - 1)));
  }
  if (!notes.some((x) => x.about === "calls")) say("calls", false, by.size === n ? `${n === 1 ? "One call" : `${String(n)} different calls`}, none of them twice.` : `${String(by.size)} different calls out of ${String(n)}.`);

  // Where each call leaves them, and the longest run without a change.
  const shapes = danced.map((d) => d.formation);
  let [from, best] = [0, { from: 0, to: 0 }];
  shapes.forEach((s, i) => { if (i > 0 && s !== shapes[i - 1]) from = i; if (i - from > best.to - best.from) best = { from, to: i }; });
  const stay = best.to - best.from + 1;
  const kinds = new Set(shapes).size;
  if (stay >= LONG_STAY) say("shapes", true, `${String(stay)} calls in a row end in ${name.formation(shapes[best.from] as FormationId).toLowerCase()}.`, range(best.from, best.to));
  say("shapes", false, `${plural(kinds, "different formation")}.`);

  // Home, and the Grand's circle, always have couples as they started or by turns.
  const orders = danced.flatMap((d, i) => { const now = fasr(d.after); return now === null || now.formation === "squared-set" || now.formation === "rlg-circle" ? [] : [{ i, is: now.arrangement }]; });
  const odd = orders.filter((o) => o.is !== "normal-couples").map((o) => o.i);
  if (orders.length >= 6 && odd.length === 0) say("order", true, "Normal couples after every call. Nobody's ever half-sashayed or mixed up.");
  else if (orders.length > 0) say("order", false, odd.length === 0 ? "Normal couples after every call." : `Boys and girls are in ${plural(new Set(orders.map((o) => o.is)).size, "different order")}.`, odd);

  const work = workOf(danced);
  const busy = (keys: readonly SquareDancer[]) => keys.reduce((sum, key) => sum + work[key].busy, 0) / keys.length;
  const [heads, sides] = [busy(["1b", "1g", "3b", "3g"]), busy(["2b", "2g", "4b", "4g"])];
  const [less, more] = heads < sides ? ["heads", "sides"] : ["sides", "heads"];
  if (Math.min(heads, sides) < 0.7 * Math.max(heads, sides)) say("work", true, `The ${less} dance ${String(Math.round(Math.min(heads, sides)))} beats and the ${more} ${String(Math.round(Math.max(heads, sides)))}.`);
  else say("work", false, "Heads and sides dance about as much as each other.");
  const stood = DANCERS.reduce((a, b) => (work[b].stood > work[a].stood ? b : a));
  const { stood: beatsStood, from: stoodFrom, to: stoodTo } = work[stood];
  if (beatsStood >= STOOD) say("work", true, `Somebody stands for ${String(Math.round(beatsStood))} beats in a row.`, range(stoodFrom, stoodTo));

  const met = new Map<SquareDancer, Set<SquareDancer>>(DANCERS.map((key) => [key, new Set<SquareDancer>()]));
  for (const d of danced) for (const step of d.steps) for (const part of partsOf(step)) if (part.hand !== "none") for (const [a, b] of part.pairs) { met.get(a)?.add(b); met.get(b)?.add(a); }
  const fewest = Math.min(...[...met.values()].map((s) => s.size));
  say("people", n >= 8 && fewest <= 2, fewest === 0 ? "Somebody never takes hands with anyone." : fewest <= 2 ? `Somebody takes hands with only ${plural(fewest, "other dancer")}.` : `Everyone takes hands with at least ${String(fewest)} of the other 7.`);

  const recent = others.slice(0, RECENT);
  const opening = (c: readonly SquareCall[]) => c.slice(0, 2).map((x) => `${x.call} ${String(x.count)}`).join("/");
  const start = calls.slice(0, 2).map(name.saying).join(", then ");
  const sameStart = recent.filter((c) => opening(c) === opening(calls)).length;
  say("opening", sameStart > 0, sameStart > 0 ? `Starts with ${start}, like ${String(sameStart)} of the ${String(recent.length)} before it.` : `Starts with ${start}.`, range(0, Math.min(1, n - 1)));
  const end = endingOf(calls);
  const sameEnd = recent.filter((c) => endingOf(c) === end).length;
  const always = recent.length >= 3 && sameEnd === recent.length;
  say("ending", always, always ? `Ends ${ENDING[end]}, like all ${String(recent.length)} before it.` : `Ends ${ENDING[end]}.`, [n - 1]);
  return notes;
}
