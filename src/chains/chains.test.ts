import { beforeEach, describe, expect, it } from "vitest";
import { isHome, legalNow, SQUARED_SET, wayHome, type SquareCall } from "square-one";
import { formationName } from "../dance/fasr-words";
import { offered } from "../dance/offers";
import { FOR_FUN, inShort, relations, runsAgain } from "./relation";
import { endingOf, wholeChain, workOf } from "./review";
import { danceChain, MOST, savedChains, storeChains, withDanced, type Chain } from "./saved-chains";

const c = (call: SquareCall["call"], who: SquareCall["who"] = "all", rest: Partial<SquareCall> = {}): SquareCall => ({ call, who, ...rest });
/** The calls, and the shortest way home after them. */
function home(...calls: readonly SquareCall[]): readonly SquareCall[] {
  const danced = danceChain(SQUARED_SET, calls);
  if (danced === null) throw new Error("can't be danced");
  const rest = wayHome(danced.at(-1)?.after ?? SQUARED_SET, 12, offered);
  if (rest === null) throw new Error("no way home");
  return [...calls, ...rest.map((d) => d.call)];
}
const SQUARE_THRU = home(c("square-thru", "heads", { count: 4 }), c("swing-thru"), c("run", "boys"), c("wheel-and-deal"));

describe("keeping chains", () => {
  beforeEach(() => { localStorage.clear(); });
  it("comes back as it went in", () => {
    const all = withDanced([], SQUARE_THRU, 124, 1000);
    expect(storeChains(all)).toBe(true);
    expect(savedChains()).toEqual(all);
  });
  it("counts the same calls again instead of keeping them twice, and keeps their star", () => {
    const first = withDanced([], SQUARE_THRU, 124, 1000).map((x) => ({ ...x, star: true }));
    const again = withDanced(withDanced(first, home(c("star-thru", "heads")), 124, 2000), SQUARE_THRU, 120, 3000);
    expect(again).toHaveLength(2);
    expect(again[0]).toMatchObject({ id: 1000, at: 3000, times: 2, star: true, bpm: 120 });
  });
  it("lets the oldest go, but never a starred one", () => {
    let all: readonly Chain[] = withDanced([], [c("pass-thru", "heads")], 124, 1).map((x) => ({ ...x, star: true }));
    for (let i = 0; i < MOST + 5; i++) all = withDanced(all, Array.from({ length: i + 1 }, () => c("dosado")), 124, 10 + i);
    expect(all).toHaveLength(MOST + 1);
    expect(all.at(-1)).toMatchObject({ id: 1, star: true });
  });
  it("leaves out anything that isn't a chain", () => {
    localStorage.setItem("square-dance-chains", JSON.stringify([{ id: 1 }, { id: 1, at: 1, times: 1, bpm: 120, star: false, calls: [{ call: "swing-thru", who: "nobody" }] }]));
    expect(savedChains()).toEqual([]);
  });
  it("keeps every hand of an Eight Chain Thru there is to call", () => {
    const four: SquareCall = { call: "square-thru", who: "heads", count: 4 };
    const box = danceChain(SQUARED_SET, [four])?.[0]?.after ?? SQUARED_SET;
    const eights = legalNow(box).map((d) => d.call).filter((c) => c.call === "eight-chain-thru");
    expect(eights.length).toBeGreaterThan(5);
    for (const eight of eights) { storeChains(withDanced([], [four, eight], 120, 1)); expect(savedChains()[0]?.calls).toEqual([four, eight]); }
  });
  it("keeps how far a thar's star turned before a call, which is how that chain gets home, and doesn't take it for another chain", () => {
    const turned: SquareCall[] = [c("allemande-thar"), c("slip-the-clutch", "all", { on: 3 }), c("allemande-left", "all", { on: 1 }), c("promenade")];
    const still = turned.map(({ call, who }) => ({ call, who }));
    storeChains(withDanced([], turned, 120, 1));
    expect(savedChains()[0]?.calls).toEqual(turned);
    expect(isHome(danceChain(SQUARED_SET, turned)?.at(-1)?.after ?? { ...SQUARED_SET, "1b": SQUARED_SET["3b"] })).toBe(true);
    const twice = withDanced(savedChains(), still, 120, 2);
    expect(twice.map(({ calls, times }) => [calls, times])).toEqual([[still, 2]]);
    localStorage.setItem("square-dance-chains", JSON.stringify([{ ...twice[0], calls: [{ call: "slip-the-clutch", who: "all", on: 4 }] }]));
    expect(savedChains()).toEqual([]);
  });
  it("keeps a promenade that walked on, and what was called to people who were, and gets home by it", () => {
    const walk = { into: "walking" } as const;
    for (const calls of [
      [c("promenade", "all", walk), c("wheel-around", "all", { on: 2 }), c("wrong-way-promenade")],
      [c("wrong-way-promenade", "all", walk), c("reverse-wheel-around"), c("promenade", "all", { on: 3 })],
      [c("single-file-promenade", "all", walk), c("backtrack", "all", { on: 1 }), c("backtrack"), c("single-file-promenade")],
      [c("promenade", "all", walk), c("backtrack", "girls", { on: 1 }), c("right-and-left-grand", "all", { on: 1.5 }), c("promenade")],
    ]) {
      storeChains(withDanced([], calls, 120, 1));
      expect(savedChains()[0]?.calls).toEqual(calls);
      expect(isHome(danceChain(SQUARED_SET, calls)?.at(-1)?.after ?? { ...SQUARED_SET, "1b": SQUARED_SET["3b"] })).toBe(true);
    }
  });
  it("keeps which way everybody rolled, and nothing else in its place", () => {
    const rolled = c("and-roll", "all", { rolls: "rrrrrrrr" });
    storeChains(withDanced([], [HEADS_4, c("touch-a-quarter"), rolled], 120, 1));
    expect(savedChains()[0]?.calls.at(-1)).toEqual(rolled);
    expect(danceChain(SQUARED_SET, savedChains()[0]?.calls ?? [])?.at(-1)?.formation).toBe("eight-chain-thru");
    localStorage.setItem("square-dance-chains", JSON.stringify([{ ...savedChains()[0], calls: [{ ...rolled, rolls: "sideways" }] }]));
    expect(savedChains()).toEqual([]);
  });
  it("dances from home to home, and says so when a call doesn't fit", () => {
    expect(isHome(danceChain(SQUARED_SET, SQUARE_THRU)?.at(-1)?.after ?? { ...SQUARED_SET, "1b": SQUARED_SET["3b"] })).toBe(true);
    expect(danceChain(SQUARED_SET, [c("swing-thru")])).toBeNull();
  });
});

const dancedOf = (calls: readonly SquareCall[]) => { const all = danceChain(SQUARED_SET, calls); if (all === null) throw new Error("can't be danced"); return all; };
const related = (...calls: readonly SquareCall[]) => relations(dancedOf(calls), formationName);
const HEADS_4 = c("square-thru", "heads", { count: 4 });

describe("how each call follows", () => {
  it("starts from home, and says nothing more about a call that follows smoothly", () => {
    expect(related(HEADS_4, c("swing-thru"))).toEqual([{ join: "start", tone: "plain", why: [] }, { join: "smooth", tone: "plain", why: [] }]);
  });
  it("lets a call come twice, and marks it the third time", () => {
    const all = related(HEADS_4, c("swing-thru"), c("circulate"), c("swing-thru"), c("circulate"), c("swing-thru"));
    expect(all[3]).toMatchObject({ join: "again", tone: "plain" });
    expect(all[5]).toMatchObject({ join: "again", tone: "change" });
    expect(all[5]?.why).toContain("Third time in this chain.");
  });
  it("marks a longer run over again where it starts, and all along it", () => {
    const run = [c("swing-thru"), c("run", "boys"), c("circulate", "couples"), c("wheel-and-deal")];
    const all = related(HEADS_4, ...run, c("pass-thru"), c("trade-by"), ...run);
    expect(all[7]?.why).toContain("Calls 2 to 5 over again.");
    expect(all.slice(7).map((r) => r.tone)).toEqual(["change", "change", "change", "change"]);
    expect(all.slice(0, 5).every((r) => r.tone === "plain")).toBe(true);
  });
  it("marks the fourth call in a row to end in one formation", () => {
    const all = related(HEADS_4, c("swing-thru"), c("circulate"), c("swing-thru"), c("circulate"));
    expect(all[3]?.tone).toBe("plain");
    expect(all[4]?.why).toContain("Fourth in a row to end in right-hand waves.");
  });
  it("lets two rough spots go as fun, and marks the ones after them", () => {
    const twice = [c("right-and-left-thru"), c("star-thru")];
    const all = related(HEADS_4, ...twice, ...twice, ...twice);
    const rough = all.filter((r) => r.join === "rough");
    expect(rough.length).toBeGreaterThan(FOR_FUN);
    expect(rough[0]?.tone).toBe("fun");
    expect(rough.slice(FOR_FUN).every((r) => r.tone === "change")).toBe(true);
    expect(inShort(all)).toMatch(/^\d+ rough spots, and only 2 are for fun\. \d+ calls worth changing\.$/);
  });
  it("finds runs that come again, the longest first, without overlapping", () => {
    const runs = (s: string) => runsAgain(s.split(" ")).map((r) => [r.from, r.first, r.long]);
    expect(runs("a b c d x a b c d")).toEqual([[5, 0, 4]]);
    expect(runs("a b x a b c y a b c")).toEqual([[3, 0, 2], [7, 3, 3]]);
    expect(runs("a a a")).toEqual([]);
  });
});

describe("the whole chain", () => {
  it("knows the three ways of getting home", () => {
    expect(endingOf([c("allemande-left"), c("right-and-left-grand"), c("promenade")])).toBe("allemande");
    expect(endingOf([c("pass-thru"), c("right-and-left-grand"), c("promenade")])).toBe("grand");
    expect(endingOf([c("star-thru", "heads"), c("california-twirl")])).toBe("straight");
  });
  it("sees the sides standing while the heads square thru", () => {
    const danced = dancedOf([HEADS_4]);
    expect(workOf(danced)["1b"].busy).toBe(danced[0]?.beats);
    expect(workOf(danced)["2b"]).toMatchObject({ busy: 0, stood: danced[0]?.beats });
  });
  it("notices the same start and the same ending as the chains before", () => {
    const says = (n: number) => wholeChain(dancedOf(SQUARE_THRU), Array.from({ length: n }, () => SQUARE_THRU)).filter((s) => /^It (opens|ends)/.test(s)).length;
    expect([says(0), says(1), says(3)]).toEqual([0, 1, 2]);
  });
});
