import { beforeEach, describe, expect, it } from "vitest";
import { isHome, SQUARED_SET, wayHome, type SquareCall } from "square-one";
import { beatsOf, callName, saying } from "../dance/called";
import { formationName } from "../dance/fasr-words";
import { offered } from "../dance/offers";
import { endingOf, review, runsAgain, workOf, type Note } from "./review";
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
function notesOf(calls: readonly SquareCall[], others: readonly (readonly SquareCall[])[] = []): readonly Note[] {
  const danced = danceChain(SQUARED_SET, calls);
  if (danced === null) throw new Error("can't be danced");
  const beats = danced.reduce((sum, d, i) => sum + beatsOf(danced[i - 1]?.after ?? SQUARED_SET, d), 0);
  return review(danced, beats, 120, others, { call: callName, saying, formation: formationName });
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
  it("dances from home to home, and says so when a call doesn't fit", () => {
    expect(isHome(danceChain(SQUARED_SET, SQUARE_THRU)?.at(-1)?.after ?? { ...SQUARED_SET, "1b": SQUARED_SET["3b"] })).toBe(true);
    expect(danceChain(SQUARED_SET, [c("swing-thru")])).toBeNull();
  });
});

describe("reviewing a chain", () => {
  it("knows the three ways of getting home", () => {
    expect(endingOf([c("allemande-left"), c("right-and-left-grand"), c("promenade")])).toBe("allemande");
    expect(endingOf([c("pass-thru"), c("right-and-left-grand"), c("promenade")])).toBe("grand");
    expect(endingOf([c("star-thru", "heads"), c("california-twirl")])).toBe("straight");
  });
  it("finds a run that comes again once, at its longest", () => {
    expect(runsAgain("a b c d x a b c d".split(" "))).toEqual([{ long: 4, at: [0, 5] }]);
    expect(runsAgain("a b x a b c y a b c".split(" "))).toEqual([{ long: 3, at: [3, 7] }, { long: 2, at: [0, 3, 7] }]);
    expect(runsAgain("a a a".split(" "))).toEqual([]);
    expect(runsAgain("a b c d e f".split(" "))).toEqual([]);
  });
  it("points at a call that comes three times", () => {
    const calls = home(c("square-thru", "heads", { count: 4 }), c("swing-thru"), c("swing-thru"), c("swing-thru"));
    const looks = notesOf(calls).filter((n) => n.look && n.about === "calls");
    expect(looks.find((n) => n.says === "Swing Thru comes 3 times.")?.at).toEqual([1, 2, 3]);
  });
  it("says how long they stay in one shape", () => {
    const calls = home(c("square-thru", "heads", { count: 4 }), c("swing-thru"), c("swing-thru"), c("circulate"), c("swing-thru"));
    expect(notesOf(calls).find((n) => n.look && n.about === "shapes")).toMatchObject({ says: "4 calls in a row end in right-hand waves.", at: [1, 2, 3, 4] });
  });
  it("sees the sides standing while the heads square thru", () => {
    const danced = danceChain(SQUARED_SET, [c("square-thru", "heads", { count: 4 })]) ?? [];
    const work = workOf(danced);
    expect(work["1b"].busy).toBe(danced[0]?.beats);
    expect(work["2b"]).toMatchObject({ busy: 0, stood: danced[0]?.beats });
  });
  it("notices the same start and the same ending as the chains before", () => {
    const same = [SQUARE_THRU, SQUARE_THRU, SQUARE_THRU];
    const looks = (others: readonly (readonly SquareCall[])[]) => notesOf(SQUARE_THRU, others).filter((n) => n.look).map((n) => n.about);
    expect(looks([])).not.toContain("opening");
    expect(looks(same)).toEqual(expect.arrayContaining(["opening", "ending"]));
  });
  it("only points at calls that are there, and says each thing once, for any chain", () => {
    for (const calls of [SQUARE_THRU, home(c("star-thru", "heads")), home(c("lead-right", "heads"), c("veer-left"), c("circulate", "couples"), c("wheel-and-deal"))]) {
      const notes = notesOf(calls);
      expect(notes.every((n) => n.at.every((i) => i >= 0 && i < calls.length))).toBe(true);
      expect(new Set(notes.map((n) => n.says)).size).toBe(notes.length);
    }
  });
});
