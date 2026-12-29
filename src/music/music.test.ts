import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { atTempo, beatAt, inBounds, startAt, TEMPO, timeOf, type BeatClock } from "./beat-clock";
import { notesBetween, TUNE, TUNE_BEATS } from "./tune";

describe("the tune", () => {
  it("is 64 beats: a step on each, the bass on every other, and the melody in its chord on the first of every bar", () => {
    const of = (part: string) => TUNE.filter((n) => n.part === part);
    expect(of("boom").map((n) => n.beat)).toEqual(Array.from({ length: TUNE_BEATS }, (_, b) => b));
    expect(of("bass").map((n) => n.beat)).toEqual(Array.from({ length: TUNE_BEATS / 2 }, (_, b) => 2 * b));
    // With the seventh on the D, which wants to go home.
    const chord = { 43: [7, 11, 2], 48: [0, 4, 7], 38: [2, 6, 9, 0] } as const;
    for (let bar = 0; bar < 16; bar++) {
      const root = of("bass").find((n) => n.beat === 4 * bar)?.pitch;
      const tune = of("melody").find((n) => n.beat === 4 * bar)?.pitch;
      expect((chord as Readonly<Record<number, readonly number[]>>)[root ?? 0], `bar ${String(bar)}`).toContain((tune ?? -1) % 12);
    }
    // It ends at home, and never plays a note that isn't in G.
    expect(of("melody").at(-1)?.pitch).toBe(67);
    for (const n of of("melody")) expect([7, 9, 11, 0, 2, 4, 6]).toContain((n.pitch ?? -1) % 12);
    for (const n of TUNE) expect(n.beat).toBeLessThan(TUNE_BEATS);
  });

  it("plays every note once, however the beats are cut up", async () => {
    await fc.assert(fc.property(fc.array(fc.double({ min: 0.01, max: 40, noNaN: true }), { minLength: 1, maxLength: 12 }), fc.double({ min: 0, max: 200, noNaN: true }), async (cuts, from) => {
      let at = from;
      const pieces = cuts.flatMap((by) => { const some = notesBetween(at, at + by); at += by; return some; });
      expect(pieces).toEqual(notesBetween(from, at));
      await Promise.resolve();
    }));
  });
});

describe("the beat clock", () => {
  const changes = fc.array(fc.record({ after: fc.double({ min: 0.01, max: 20, noNaN: true }), bpm: fc.double({ min: 60, max: 200, noNaN: true }) }), { maxLength: 8 });
  it("goes on without a jump through any changes of tempo, and there and back is the same", async () => {
    await fc.assert(fc.property(changes, async (all) => {
      let clock: BeatClock = startAt(3, TEMPO.start);
      let now = 3;
      for (const { after, bpm } of all) {
        now += after;
        const before = beatAt(clock, now);
        clock = atTempo(clock, now, bpm);
        expect(beatAt(clock, now)).toBeCloseTo(before, 6);
        expect(beatAt(clock, now + 1) - before).toBeCloseTo(inBounds(bpm) / 60, 6);
        expect(timeOf(clock, beatAt(clock, now + 2.5))).toBeCloseTo(now + 2.5, 6);
      }
      await Promise.resolve();
    }));
  });
  it("keeps the old tempo until a change that's still to come", () => {
    const clock = atTempo(startAt(0, 120), 10, 130);
    expect(beatAt(clock, 9)).toBeCloseTo(18, 9);
    expect(timeOf(clock, 18)).toBeCloseTo(9, 9);
    expect(beatAt(clock, 16)).toBeCloseTo(20 + 13, 9);
  });
  it("stays inside what dancers can do", () => {
    expect([0, 110, 128, 500, Number.NaN].map(inBounds)).toEqual([TEMPO.least, 110, 128, TEMPO.most, TEMPO.start]);
  });
});
