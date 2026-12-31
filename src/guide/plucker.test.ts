import { dance, isHome, SQUARED_SET, type SquareCall, type SquareSet } from "square-one";
import { afterEach, expect, it } from "vitest";
import { offersFrom } from "../dance/offers";
import { ENOUGH, gotHome, HELLO, inPlucker, isNew, metHim, nudge, onlyStep, PLUCKER, startLearning, whyWrong } from "./plucker";

afterEach(() => { localStorage.clear(); });
const to = (at: SquareSet, ...calls: readonly SquareCall[]): SquareSet => calls.reduce((s, c) => { const d = dance(s, c); if (d === null) throw new Error(c.call); return d.after; }, at);
const steps = (n: number) => PLUCKER.slice(0, n).map((s) => s.call);
const PROMENADE: SquareCall = { call: "promenade", who: "all" };
const ALLEMANDE: SquareCall = { call: "allemande-left", who: "all" };

it("leads them through one call at a time, each of them legal, and gets them home", () => {
  let at: SquareSet = SQUARED_SET;
  for (const [n, { call }] of PLUCKER.entries()) {
    expect(onlyStep(n, inPlucker(at, offersFrom(at))).map((d) => d.call)).toEqual([expect.objectContaining(call)]);
    const d = dance(at, call);
    expect(whyWrong(d)).toBeNull();
    at = d?.after ?? at;
  }
  expect(isHome(to(at, PROMENADE))).toBe(true);
});
it("offers the heads or the sides from home, and nothing that's no lesson", () => {
  expect(inPlucker(SQUARED_SET, offersFrom(SQUARED_SET)).map((d) => [d.call.call, d.call.who, d.call.count])).toEqual([["square-thru", "heads", 4], ["square-thru", "sides", 4]]);
});
it("always knows the way home, from wherever they can get to", { timeout: 20_000 }, () => {
  const seen = new Set<string>();
  const go = (at: SquareSet, left: number) => {
    const key = `${String(left)} ${JSON.stringify(at)}`;
    if (left === 0 || seen.has(key)) return;
    seen.add(key);
    for (const d of inPlucker(at, offersFrom(at))) {
      if (d.call.call === "allemande-left" || d.call.call === "right-and-left-grand") continue;
      let on = d.after;
      let n = 0;
      for (; n < 10; n++) { const next = nudge(on, offersFrom); if (next === null) break; on = next.after; if (next.call.call === "right-and-left-grand") break; }
      expect(isHome(to(on, PROMENADE))).toBe(true);
      go(d.after, left - 1);
    }
  };
  go(SQUARED_SET, 6);
});
it("says why an Allemande Left was the wrong one: out of order, or not their corner", () => {
  const why = (n: number) => whyWrong(dance(to(SQUARED_SET, ...steps(n)), ALLEMANDE));
  expect(why(2)).toMatch(/out of order/);
  expect(why(4)).toMatch(/weren’t their corners/);
  expect(why(5)).toMatch(/weren’t their corners/);
  expect(why(1)).toBeNull();
  expect(why(7)).toBeNull();
  expect(whyWrong(null)).toBeNull();
});
it("gives them their turn, and counts what they get home by themselves", () => {
  const plucker = [...steps(9), PROMENADE];
  expect(gotHome({ ...HELLO, part: "led" }, plucker)).toEqual({ part: "turn", homes: 0 });
  let l = { ...HELLO, part: "alone" as const } as ReturnType<typeof gotHome>;
  l = gotHome(l, [...steps(2), ALLEMANDE, { call: "swing", who: "all" }]);
  expect(l).toEqual({ part: "alone", homes: 0 });
  for (let n = 0; n < ENOUGH; n++) l = gotHome(l, plucker);
  expect(l).toEqual({ part: "ready", homes: ENOUGH });
});
it("says hello to somebody new, and again if they left part way", () => {
  expect(isNew(true)).toBe(false);
  expect(isNew(false)).toBe(true);
  startLearning();
  expect(isNew(true)).toBe(true);
  metHim();
  expect(isNew(false)).toBe(false);
});
