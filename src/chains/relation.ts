/**
 * 🧪 **How each call follows the ones before it** (2026-12-29). Ryan: the list of calls first, each marked by how it relates to the calls
 * before it, with later ones marked for being repetitive or flowing badly; and bad flow can be fun, a couple of times in a chain.
 */
import type { Danced, FormationId } from "square-one";
import { roughIn } from "./flow";

/** As many rough spots in a chain as are fun. */
export const FOR_FUN = 2;
/** Doing this much of what's been done before is too much: a run this long over again, a call this many times, or this many calls in a row ending in one formation. */
const RUN = 3;
const TIMES = 3;
const STAY = 4;

export interface Relation {
  /** How it joins on: `again` has been here before, in some way. */
  readonly join: "start" | "smooth" | "again" | "rough";
  /** Whether it's only so, or there for the fun of it, or worth changing. */
  readonly tone: "plain" | "fun" | "change";
  readonly why: readonly string[];
}

const ORDINAL = ["", "First", "Second", "Third", "Fourth", "Fifth", "Sixth", "Seventh", "Eighth", "Ninth", "Tenth"];
const nth = (n: number): string => ORDINAL[n] ?? `Number ${String(n)}`;

interface Again { readonly from: number; readonly first: number; readonly long: number }
/** Runs of two calls or more that were called before, longest first from where each starts, and never overlapping. */
export function runsAgain(ids: readonly string[]): readonly Again[] {
  const out: Again[] = [];
  for (let from = 1; from < ids.length; from++) {
    let best: Again | undefined;
    for (let first = 0; first < from; first++) {
      let long = 0;
      while (first + long < from && from + long < ids.length && ids[first + long] === ids[from + long]) long++;
      if (long > 1 && long > (best?.long ?? 0)) best = { from, first, long };
    }
    if (best !== undefined) { out.push(best); from += best.long - 1; }
  }
  return out;
}

export function relations(danced: readonly Danced[], formation: (id: FormationId) => string): readonly Relation[] {
  // By the call alone: Heads and then Sides doing it is still the same call again.
  const ids = danced.map((d) => d.call.call);
  const runs = runsAgain(ids);
  const rough = roughIn(danced);
  let [bumps, stay] = [0, 0];
  return danced.map((d, i): Relation => {
    stay = d.formation === danced[i - 1]?.formation ? stay + 1 : 1;
    if (i === 0) return { join: "start", tone: "plain", why: [] };
    const before = ids.slice(0, i).filter((id) => id === d.call.call).length;
    const run = runs.find((r) => i >= r.from && i < r.from + r.long);
    const [why, too]: [string[], boolean[]] = [[...(rough[i] ?? [])], []];
    const bumpy = why.length > 0;
    if (bumpy) too.push(++bumps > FOR_FUN);
    if (run !== undefined) {
      too.push(run.long >= RUN);
      // Two calls together that keep coming back are said once, by how often.
      if (run.from === i && (run.long >= RUN || before + 1 < TIMES)) why.push(`Calls ${String(run.first + 1)} ${run.long === 2 ? "and" : "to"} ${String(run.first + run.long)} over again.`);
    }
    if (before + 1 >= TIMES) { too.push(true); why.push(`${nth(before + 1)} time in this chain.`); }
    if (stay >= STAY) { too.push(true); why.push(`${nth(stay)} in a row to end in ${formation(d.formation).toLowerCase()}.`); }
    const again = before > 0 || stay >= STAY;
    return { join: bumpy ? "rough" : again ? "again" : "smooth", tone: too.includes(true) ? "change" : bumpy ? "fun" : "plain", why };
  });
}

/** The chain in a sentence or two. */
export function inShort(all: readonly Relation[]): string {
  const bumps = all.filter((r) => r.join === "rough").length;
  const change = all.filter((r) => r.tone === "change").length;
  const spots = `${String(bumps)} rough ${bumps === 1 ? "spot" : "spots"}`;
  const flow = bumps === 0 ? "Smooth all the way, with room for a rough spot or two."
    : bumps <= FOR_FUN ? `${spots}, for fun.` : `${spots}, and only ${String(FOR_FUN)} are for fun.`;
  return change === 0 ? flow : `${flow} ${String(change)} ${change === 1 ? "call" : "calls"} worth changing.`;
}
