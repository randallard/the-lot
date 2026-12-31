import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { isHome } from "square-one";
import { DANCES, movesOf } from "./dances";
import { countOf, howWas, INTRO, layOut, leadOf, maySay, pieces, saysHow, upNext, wordsOn, type Step } from "./timing";

const step = (name: string, beats: number, more: Partial<Step> = {}): Step => ({ name, words: wordsOn(name), beats, auto: false, hard: false, ...more });
const TWO = [step("Heads Square Thru 4", 10), step("Swing Thru", 6), step("Boys Run", 4)];
/** Said just when it's best, `n` times. */
const best = (steps: readonly Step[], n: number, off = 0): readonly number[] => { const said: number[] = []; for (let k = 0; k < n; k++) said.push((upNext(layOut(steps, said, 0, 500))?.target ?? 0) + (k === 0 ? 0 : off)); return said; };

describe("the words, a beat to each", () => {
  it("are as CALLERLAB's chart sets them out", () => {
    const chart = { "Heads Lead Right": 3, "Veer Left": 2, "Chain Down the Line": 3, "Two Ladies Chain": 3, "Forward and Back": 2, "Star Thru": 2, "Pass Thru": 2, "Allemande Left": 2, "Right and Left Grand": 3 };
    for (const [name, n] of Object.entries(chart)) expect(wordsOn(name), name).toHaveLength(n);
    expect(wordsOn("Chain Down the Line")).toEqual(["Chain", "Down", "the Line"]);
  });
  it("lose none, and are never more than four", () => { for (const name of ["Left Hand Star Three Quarters", "Spin Chain and Exchange the Gears", "Hinge"]) { expect(wordsOn(name).join(" ")).toBe(name); expect(wordsOn(name).length).toBeLessThanOrEqual(4); } });
});
describe("where a call goes", () => {
  it("has the last word on the beat before they step, and the first call for beat 1", () => {
    const [heads, swing] = layOut(TWO, best(TWO, 3), 0, 60);
    expect(heads).toMatchObject({ target: INTRO - 4, start: INTRO, end: INTRO + 10 });
    // The handout's own case: Heads Square Thru takes 10, and Swing Thru's said on beats 1 and 2 of the next phrase, not on 7 and 8.
    expect([countOf(swing?.target ?? 0), swing?.start, swing?.wait]).toEqual([1, INTRO + 10, 0]);
  });
  it("starts a harder one two beats sooner", () => { const steps = [step("Heads Star Thru", 8), step("Track 2", 8, { hard: true })]; const p = layOut(steps, best(steps, 1), 0, 60)[1]; expect((p?.start ?? 0) - (p?.target ?? 0)).toBe(4); });
  it("keeps them standing for one that's late, and everything after it's later too", () => {
    const placed = layOut(TWO, best(TWO, 2, 2), 0, 60);
    expect(placed[1]).toMatchObject({ wait: 2, start: INTRO + 12 });
    expect(placed.slice(1, 2).map((p) => saysHow(p, null))).toEqual(["They waited 2 beats. Start sooner."]);
  });
  it("goes on keeping them while nothing's said", () => { const said = best(TWO, 1); expect([26, 28, 31].map((now) => layOut(TWO, said, now, 60)[1]?.wait)).toEqual([2, 4, 7]); });
  it("lets a missed first call go to the next phrase", () => { expect(layOut(TWO, [], INTRO, 60)[0]).toMatchObject({ target: INTRO + 4, start: INTRO + 8 }); expect(layOut(TWO, [INTRO - 3], INTRO, 60).map(howWas)[0]).toBe("off"); });
  it("takes a beat and a half early as in time, and more as early", () => { expect([0, -1.5, -2, 0.5, 0.6].map((off) => layOut(TWO, best(TWO, 2, off), 0, 60).map(howWas)[1])).toEqual(["on", "on", "early", "on", "late"]); });
  it("isn't ready for the next one until this one's been said", () => { const said = best(TWO, 1); const at = said[0] ?? 0; expect([at + 1, at + 4].map((now) => maySay(layOut(TWO, said, now, 60), now))).toEqual([false, true]); });
  it("never has them in two calls at once, or in one before it's said", async () => {
    await fc.assert(fc.property(fc.array(fc.double({ min: 0, max: 9, noNaN: true }), { maxLength: 12 }), fc.double({ min: 0, max: 200, noNaN: true }), (gaps, now) => {
      let t = 0;
      const placed = layOut([...TWO, step("Promenade Home", 10, { auto: true })], gaps.map((g) => (t += g)), now, 120);
      placed.forEach((p, k) => {
        expect(p.start).toBeGreaterThanOrEqual(placed[k - 1]?.end ?? INTRO);
        if (p.at !== null) expect(p.start).toBeGreaterThanOrEqual(p.at + leadOf(p.step) - 0.5 - 1e-6);
        expect(Number.isInteger(p.start)).toBe(true);
      });
    }));
  });
});
it("breaks a call where a line of the page ends", () => { expect(pieces(6, 18)).toEqual([{ row: 0, from: 6, to: 8, opens: true, closes: false }, { row: 1, from: 0, to: 8, opens: false, closes: false }, { row: 2, from: 0, to: 2, opens: false, closes: true }]); });
describe.each(DANCES.map((d) => [d.name, d] as const))("%s", (_, d) => {
  const moves = movesOf(d.calls) ?? [];
  it("can be danced, and gets them home", () => { const last = moves.at(-1); expect(last?.auto).toBe(true); expect(last !== undefined && isHome(last.after)).toBe(true); });
  it("can be called with nobody waiting", () => { expect(layOut(moves, best(moves, moves.length - 1), 0, 0).map((p) => p.wait)).toEqual(moves.slice(1).map(() => 0)); });
});
