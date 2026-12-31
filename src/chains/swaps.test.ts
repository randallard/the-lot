import { expect, it } from "vitest";
import { isHome, SQUARED_SET, wayHome, type SquareCall } from "square-one";
import { formationName } from "../dance/fasr-words";
import { offered } from "../dance/offers";
import { LOOKS } from "../guide/look";
import { levelOf } from "../levels/levels";
import { relations } from "./relation";
import { danceChain } from "./saved-chains";
import { FEW, swapped, swapsFor } from "./swaps";

const c = (call: SquareCall["call"], who: SquareCall["who"] = "all", rest: Partial<SquareCall> = {}): SquareCall => ({ call, who, ...rest });
const dancedOf = (calls: readonly SquareCall[]) => { const all = danceChain(SQUARED_SET, calls); if (all === null) throw new Error("can't be danced"); return all; };
const marksOf = (calls: readonly SquareCall[]) => relations(dancedOf(calls), formationName).map((r) => r.tone === "change");
const home = (...calls: readonly SquareCall[]): readonly SquareCall[] => [...calls, ...(wayHome(dancedOf(calls).at(-1)?.after ?? SQUARED_SET, 12, offered) ?? []).map((d) => d.call)];
const HEADS_4 = c("square-thru", "heads", { count: 4 });
const DANCES = [home(HEADS_4, c("swing-thru"), c("circulate"), c("swing-thru"), c("circulate"), c("swing-thru")), home(HEADS_4, c("right-and-left-thru"), c("star-thru"), c("right-and-left-thru"), c("star-thru"), c("right-and-left-thru"), c("star-thru")), LOOKS.again];

it("gets everybody home, with that mark gone and fewer in all", () => {
  let some = 0;
  for (const calls of DANCES) {
    const marks = marksOf(calls);
    const n = marks.indexOf(true);
    expect(n).toBeGreaterThan(0);
    const swaps = swapsFor(calls, n);
    some += swaps.length;
    expect(swaps.length).toBeLessThanOrEqual(FEW);
    for (const swap of swaps) {
      const next = swapped(calls, swap);
      expect(isHome(dancedOf(next).at(-1)?.after ?? SQUARED_SET)).toBe(true);
      const after = marksOf(next);
      expect(after.filter(Boolean).length).toBeLessThan(marks.filter(Boolean).length);
      expect(after.slice(swap.from, swap.from + swap.put.length)).not.toContain(true);
    }
  }
  expect(some).toBeGreaterThan(3);
});
it("offers only what they know, and no harder a call than the dance has", () => {
  const calls = DANCES[0] ?? [];
  const n = marksOf(calls).indexOf(true);
  const put = (taught: readonly string[] | null) => swapsFor(calls, n, taught).flatMap((s) => s.put.map((x) => x.call));
  expect(put(null).every((id) => levelOf(id) === "mainstream")).toBe(true);
  const known = calls.map((x) => x.call);
  expect(put(known).every((id) => known.includes(id))).toBe(true);
});
it("has nothing to say about a call that isn't marked, or a dance that can't be danced", () => {
  expect(swapsFor(DANCES[0] ?? [], 1)).toEqual([]);
  expect(swapsFor([c("swing-thru")], 0)).toEqual([]);
});
it("puts the calls where the others were", () => {
  const calls = [HEADS_4, c("swing-thru"), c("circulate"), c("recycle")];
  expect(swapped(calls, { from: 1, to: 3, put: [c("dosado")] }).map((x) => x.call)).toEqual(["square-thru", "dosado", "recycle"]);
});
