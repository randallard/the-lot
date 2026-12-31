import { dance, isAllemande, isGrand, OLDER, SQUARED_SET, type Danced, type SquareCall, type SquareSet } from "square-one";
import { expect, it } from "vitest";
import { knownTo, levelOf } from "../levels/levels";
import { NO_LESSONS, type Taught } from "../lessons/classes";
import { beyond, mayBy, routeSays, routesTo, sinceHome, targetsFrom } from "./towards";

const c = (call: SquareCall["call"], who: SquareCall["who"] = "all", rest: Partial<SquareCall> = {}): SquareCall => ({ call, who, ...rest });
function to(...calls: readonly SquareCall[]): { at: SquareSet; danced: readonly Danced[] } {
  let at: SquareSet = SQUARED_SET;
  const danced = calls.map((call) => { const d = dance(at, call); if (d === null) throw new Error("can't be danced"); at = d.after; return d; });
  return { at, danced };
}
const HEADS_4 = c("square-thru", "heads", { count: 4 });
const LINES = [HEADS_4, c("swing-thru"), c("circulate"), c("run", "boys"), c("bend-the-line")];

it("has each set once, however many calls leave it, and how far it is from there", { timeout: 20000 }, () => {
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
it("hints the older calls to dancers who know them, and to nobody else", { timeout: 60000 }, () => {
  const plus = knownTo({ ...NO_LESSONS, crowd: "plus" });
  const mainstream = knownTo({ ...NO_LESSONS, crowd: "mainstream" });
  const some = ["allemande-left", "right-and-left-grand", "square-thru", "swing-thru", "pass-thru", "star-thru", "right-and-left-thru", "turn-thru", "promenade", "ocean-wave"];
  expect([null, mainstream, plus, some, ["dosado"]].map(beyond)).toEqual(["mainstream", "mainstream", "plus", "older", "mainstream"]);
  /** Every call there is under any hint from a few places. */
  const under = (taught: Taught): ReadonlySet<string> => new Set([to(HEADS_4, c("ocean-wave")), to(HEADS_4), to(...LINES), to(HEADS_4, c("slide-thru"))].flatMap(({ at, danced }) =>
    targetsFrom(at, taught).flatMap((target) => routesTo(at, target, danced, taught)).flatMap(({ calls }) => calls.map(({ call }) => call.call))));
  const levels = (taught: Taught) => new Set([...under(taught)].map(levelOf));
  expect(levels(mainstream)).toEqual(new Set(["mainstream"]));
  // Nobody's said, so it's as it always was: never one of square-one's older ones.
  expect([...under(null)].filter((id) => [...OLDER].some((older) => older === id))).toEqual([]);
  expect([levels(plus).has("older"), levels(plus).has("plus")]).toEqual([true, true]);
  const known = under(some);
  expect([...known].every((id) => some.includes(id))).toBe(true);
});
it("suggests & Roll and & Spread to Plus dancers, as they'd be called: straight after something, and Spread after what it's for", { timeout: 60_000 }, () => {
  const plus = knownTo({ ...NO_LESSONS, crowd: "plus" });
  const ways = [to(HEADS_4, c("ocean-wave")), to(HEADS_4, c("veer-left")), to(HEADS_4, c("slide-thru")), to(HEADS_4)].flatMap(({ at, danced }) => targetsFrom(at, plus).flatMap((target) => routesTo(at, target, danced, plus)));
  const names = ways.map(({ calls }) => calls.map(({ call }) => call.call));
  const added = names.flatMap((way) => way.flatMap((id, i) => (id === "and-roll" || id === "and-spread" ? [[way[i - 1], id] as const] : [])));
  expect(added.some(([, id]) => id === "and-roll")).toBe(true);
  // Never first, as they'd have stopped by then, and never one after the other.
  expect(added.every(([before]) => before !== undefined && before !== "and-roll" && before !== "and-spread")).toBe(true);
  for (const [before, id] of added) if (id === "and-spread") expect(["ferris-wheel", "follow-your-neighbor", "grand-swing-thru", "spin-the-top", "acey-deucey", "fan-the-top", "bend-the-line"]).toContain(before);
  const mainstream = knownTo({ ...NO_LESSONS, crowd: "mainstream" });
  const { at, danced } = to(HEADS_4, c("ocean-wave"));
  expect(targetsFrom(at, mainstream).flatMap((target) => routesTo(at, target, danced, mainstream)).flatMap(({ calls }) => calls.map(({ call }) => call.call)).filter((id) => id.startsWith("and-"))).toEqual([]);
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
