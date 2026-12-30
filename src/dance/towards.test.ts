import { dance, isAllemande, isGrand, SQUARED_SET, type Danced, type SquareCall, type SquareSet } from "square-one";
import { expect, it } from "vitest";
import { mayBy, routeSays, routesTo, sinceHome, targetsFrom } from "./towards";

const c = (call: SquareCall["call"], who: SquareCall["who"] = "all", rest: Partial<SquareCall> = {}): SquareCall => ({ call, who, ...rest });
function to(...calls: readonly SquareCall[]): { at: SquareSet; danced: readonly Danced[] } {
  let at: SquareSet = SQUARED_SET;
  const danced = calls.map((call) => { const d = dance(at, call); if (d === null) throw new Error("can't be danced"); at = d.after; return d; });
  return { at, danced };
}
const HEADS_4 = c("square-thru", "heads", { count: 4 });
const LINES = [HEADS_4, c("swing-thru"), c("circulate"), c("run", "boys"), c("bend-the-line")];

it("has each set once, however many calls leave it, and how far it is from there", () => {
  const targets = targetsFrom(to(HEADS_4, c("veer-left")).at);
  expect(targets.length).toBeGreaterThan(1);
  expect(new Set(targets.map((t) => t.facts.join())).size).toBe(targets.length);
  expect(new Set(targets.map((t) => t.left)).size).toBe(1);
  expect(targetsFrom(to(HEADS_4).at)).toEqual([]);
});
it("gives a few ways there, all different, that end as near the finish as it said", { timeout: 20000 }, () => {
  const { at, danced } = to(...LINES);
  for (const target of targetsFrom(at)) {
    const routes = routesTo(at, target, danced);
    expect(routes.length).toBeGreaterThan(0);
    expect(routes.length).toBeLessThanOrEqual(4);
    expect(new Set(routes.map((r) => r.calls[0]?.call.call)).size).toBe(routes.length);
    for (const { calls } of routes) {
      const end = calls.at(-1)?.after ?? at;
      expect(calls.length).toBeLessThanOrEqual(3);
      expect(targetsFrom(end)[0]?.left ?? -1).toBe(target.left - 1);
      if (target.left === 0) expect(isAllemande(end) || isGrand(end)).toBe(true);
    }
  }
});
it("goes by what's been called: a call they've had comes after one they haven't", { timeout: 20000 }, () => {
  const { at, danced } = to(...LINES);
  const target = targetsFrom(at)[0];
  if (target === undefined) throw new Error("no way on");
  const fresh = routesTo(at, target, danced)[0];
  const had = fresh?.calls[0];
  if (had === undefined) throw new Error("no way there");
  // As if they'd had it twice.
  const then = routesTo(at, target, [...danced.slice(0, 1), had, had, ...danced.slice(1)])[0];
  expect(then?.calls[0]?.call.call).not.toBe(had.call.call);
  expect(fresh?.note).toBe("Smooth, and new to this chain.");
});
it("starts again from home", () => {
  const twice = to(c("right-and-left-thru", "heads"), c("right-and-left-thru", "heads"), HEADS_4, c("swing-thru")).danced;
  expect(routeSays(sinceHome(twice))).toBe("Heads Square Thru 4, Swing Thru");
  expect(sinceHome(twice.slice(0, 2))).toEqual([]);
});
it("keeps one filter for each list of moves, so that what's worked out for a class is worked out once", () => {
  expect(mayBy(["run", "trade"])).toBe(mayBy(["trade", "run"]));
  expect(mayBy(["run"])).not.toBe(mayBy(["trade"]));
  expect(mayBy(null)).not.toBe(mayBy([]));
});
it("has a way out of a thar, which isn't on the charts", { timeout: 20000 }, () => {
  for (const thar of ["allemande-thar", "wrong-way-thar"] as const) {
    const { at, danced } = to(c(thar));
    const targets = targetsFrom(at);
    expect(targets.length).toBeGreaterThan(0);
    for (const target of targets) expect(routesTo(at, target, danced).length).toBeGreaterThan(0);
  }
});
