/**
 * 🧪 **What could go there instead** (2026-12-30): for a call worth changing, one or two others that the rest of the dance still follows from,
 * all the way home, with that mark gone and nothing else any worse. Only what's marked is looked at: a rough spot for fun is meant.
 */
import { callsNow, isHome, SQUARED_SET, type Beyond, type Danced, type SquareCall } from "square-one";
import { formationName } from "../dance/fasr-words";
import { offersFrom, remember } from "../dance/offers";
import { mayBy } from "../dance/towards";
import type { Taught } from "../lessons/classes";
import { levelOf } from "../levels/levels";
import { relations } from "./relation";
import { wholeChain } from "./review";
import { danceChain } from "./saved-chains";

export interface Swap {
  /** The calls that go, counting from 0: `from` up to but not including `to`. */
  readonly from: number;
  readonly to: number;
  /** What's called there instead: nothing, if the dance is better without them. */
  readonly put: readonly SquareCall[];
}
/** As many as are offered. */
export const FEW = 3;

export const swapped = (calls: readonly SquareCall[], { from, to, put }: Swap): readonly SquareCall[] => [...calls.slice(0, from), ...put, ...calls.slice(to)];

interface Marks { readonly changes: readonly boolean[]; readonly change: number; readonly rough: number; readonly notes: number }
function marksOf(danced: readonly Danced[]): Marks {
  const all = relations(danced, formationName);
  const changes = all.map((r) => r.tone === "change");
  return { changes, change: changes.filter(Boolean).length, rough: all.filter((r) => r.join === "rough").length, notes: wholeChain(danced, []).length };
}

/** The best few for the call at `n`, best first; none if there's nothing better. `taught` is what the dancers know, and never a harder level than the dance already has. */
export function swapsFor(calls: readonly SquareCall[], n: number, taught: Taught = null): readonly Swap[] {
  const danced = danceChain(SQUARED_SET, calls);
  if (danced === null) return [];
  const before = marksOf(danced);
  if (before.changes[n] !== true) return [];
  remember(danced);
  const has = new Set(calls.map((c) => levelOf(c.call)));
  const level: Beyond = has.has("plus") ? "plus" : has.has("older") ? "older" : "mainstream";
  const knows = mayBy(taught);
  // As the hints do: what's usual first, and whatever's legal only when none of that will do.
  const usual = search(calls, n, danced, before, (at) => callsNow(at?.after ?? SQUARED_SET, at, level).filter(knows));
  return usual.length > 0 ? usual : search(calls, n, danced, before, (at) => offersFrom(at?.after ?? SQUARED_SET).filter((d) => knows(d) && (levelOf(d.call.call) === "mainstream" || has.has(levelOf(d.call.call)))));
}

function search(calls: readonly SquareCall[], n: number, danced: readonly Danced[], before: Marks, from: (at: Danced | undefined) => readonly Danced[]): readonly Swap[] {

  const found: (Swap & { readonly marks: Marks; readonly known: number })[] = [];
  const said = new Set(calls.map((c) => c.call));
  const consider = (first: number, to: number, put: readonly Danced[]) => {
    const start = danced.slice(0, first);
    const rest = danceChain((put.at(-1) ?? start.at(-1))?.after ?? SQUARED_SET, calls.slice(to));
    const all = [...start, ...put, ...(rest ?? [])];
    if (rest === null || !isHome(all.at(-1)?.after ?? SQUARED_SET)) return;
    const marks = marksOf(all);
    // What's put in isn't marked, and no call after it is that wasn't.
    const still = marks.changes.some((change, i) => change && i >= first && (i < first + put.length || before.changes[i - put.length + to - first] !== true));
    if (still || marks.change >= before.change || marks.rough > before.rough || marks.notes > before.notes) return;
    found.push({ from: first, to, put: put.map((d) => d.call), marks, known: put.filter((d) => said.has(d.call.call)).length });
  };
  for (const [first, to] of [[n, n + 1], [n - 1, n + 1], [n, n + 2]] as const) {
    if (first < 0 || to > calls.length) continue;
    consider(first, to, []);
    for (const one of from(danced[first - 1])) {
      consider(first, to, [one]);
      if (to - first === 1) for (const two of from(one)) if (two.call.call !== one.call.call) consider(first, to, [one, two]);
    }
  }
  const cost = (s: (typeof found)[number]) => 100 * s.marks.change + 20 * s.marks.rough + 20 * s.marks.notes + 6 * s.known + 3 * (s.to - s.from) + 8 * Math.max(0, s.put.length - 1) + (s.put.length === 0 ? 5 : 0) + (s.put.some((c) => c.call === "u-turn-back") ? 6 : 0);
  const out: Swap[] = [];
  for (const s of found.sort((a, b) => cost(a) - cost(b))) {
    // Different from each other, so there's a choice, and never one that's there already with something added.
    if (out.some((o) => o.put[0]?.call === s.put[0]?.call || (o.put.length === 1 && s.put.some((c) => c.call === o.put[0]?.call)))) continue;
    out.push({ from: s.from, to: s.to, put: s.put });
    if (out.length === FEW) break;
  }
  return out;
}
