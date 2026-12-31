import { dance, DANCERS, legalNow, SQUARED_SET, type Danced, type SquareCall, type SquareSet as Placements } from "square-one";
import { describe, expect, it } from "vitest";
import { samplePair } from "./body-sample";
import { called } from "./called";
import { danceAt } from "./party";
import { rollingInto, rollsOn, type Rolling } from "./rolling";
import { squareOf } from "./square-set";

const must = (d: Danced | null | undefined): Danced => { if (d == null) throw new Error("nothing"); return d; };
const go = (at: Placements, call: SquareCall) => must(dance(at, call));
const box = go(SQUARED_SET, { call: "square-thru", who: "heads", count: 4 }).after;
const s = squareOf([0, 1, 2, 3].flatMap((c) => samplePair(9000 + c).shapes));
const STEP = 0.05;
const off = (a: number, b: number) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

describe("& Roll", () => {
  /** Everybody's way of facing, a twentieth of a beat at a time, through a call and the roll after it. */
  const through = (call: SquareCall, told: number) => {
    const first = go(box, call);
    const roll = must(legalNow(first.after, first).find((d) => d.call.call === "and-roll"));
    const beats = called(s, box, first).beats;
    let rolling: Rolling | null = null;
    const seen: number[][] = [];
    for (let beat = 0; beat <= beats; beat += STEP) {
      rolling = rollsOn(rolling, STEP, beats - beat, beat >= told ? roll : undefined);
      seen.push(DANCERS.map((_, d) => danceAt(s, { stand: box, call: first, beat, rolling }, d).yaw));
    }
    const on = rollingInto(rolling, roll);
    // Its first moment is the last one's end.
    for (let beat = STEP; beat <= 2 + STEP / 2; beat += STEP) seen.push(DANCERS.map((_, d) => danceAt(s, { stand: first.after, call: roll, beat, rolling: on }, d).yaw));
    return { seen, last: DANCERS.map((_, d) => danceAt(s, { stand: roll.after, call: null, beat: 0 }, d).yaw), at: Math.floor(beats / STEP) };
  };
  it("never stops between the turn and the roll, and ends where it should", () => {
    for (const call of [{ call: "touch-a-quarter", who: "all" }, { call: "slide-thru", who: "all" }, { call: "right-and-left-thru", who: "all" }] as const) {
      const { seen, last, at } = through(call, 0);
      for (const [d] of DANCERS.entries()) {
        const by = seen.slice(1).map((now, i) => off(now[d] ?? 0, seen[i]?.[d] ?? 0));
        // Turning all the while, from half a beat before to a beat after.
        expect(Math.min(...by.slice(at - 10, at + 20)), `${call.call} ${String(d)}`).toBeGreaterThan(0.004);
        expect(Math.max(...by.slice(at - 10))).toBeLessThan(0.16);
        expect(off(seen.at(-1)?.[d] ?? 0, last[d] ?? 0)).toBeLessThan(0.02);
      }
    }
  });
  it("rolls from standing when it's told too late, and nobody jumps", () => {
    for (const told of [Infinity, 3]) {
      const { seen, last } = through({ call: "touch-a-quarter", who: "all" }, told);
      for (const [d] of DANCERS.entries()) {
        seen.slice(1).forEach((now, i) => { expect(off(now[d] ?? 0, seen[i]?.[d] ?? 0)).toBeLessThan(0.16); });
        expect(off(seen.at(-1)?.[d] ?? 0, last[d] ?? 0)).toBeLessThan(0.02);
      }
    }
  });
  it("comes undone when it's taken out of the line, and is nothing to any other call", () => {
    const first = go(box, { call: "touch-a-quarter", who: "all" });
    const roll = must(legalNow(first.after, first).find((d) => d.call.call === "and-roll"));
    const begun = rollsOn(rollsOn(null, 0.4, 0.5, roll), 0.3, 0.1, roll);
    expect(begun?.beats).toBeCloseTo(0.7);
    expect(rollsOn(begun, 0.3, 0, undefined)?.beats).toBeCloseTo(0.4);
    expect(rollsOn(begun, 1, 0, undefined)).toBeNull();
    expect(begun && rollingInto(begun, first)).toBeNull();
    // However long they wait, there's some of it left to do.
    expect(rollsOn(begun, 50, -50, roll)?.beats).toBe(1.2);
  });
});
