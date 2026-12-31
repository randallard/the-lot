import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { beatAt, behind, heardAgain, LOST, sooner, startAt, timeOf, type Heard } from "./beat-clock";

describe("a band the phone stops for a moment", () => {
  const clock = startAt(0, 120);
  it("isn't behind while it's playing, whatever it's looked at with", () => {
    expect(behind({ wall: 5, audio: 2 }, { wall: 5.05, audio: 2 })).toBe(0);
    expect(heardAgain(clock, { wall: 5, audio: 2 }, { wall: 5.05, audio: 2.05 }).clock).toEqual(clock);
  });
  it("goes on from where it stopped, if it was away too long", () => {
    const back = heardAgain(clock, { wall: 0, audio: 0 }, { wall: LOST + 1, audio: 0.1 });
    expect(beatAt(back.clock, 0.1)).toBeCloseTo(beatAt(clock, 0.1));
  });
  it("never goes back, and is on the wall's beat before and after, however often it stops", async () => {
    const stops = fc.array(fc.record({ plays: fc.double({ min: 0.3, max: 3, noNaN: true }), stops: fc.double({ min: 0.3, max: LOST - 0.5, noNaN: true }) }), { minLength: 1, maxLength: 6 });
    await fc.assert(fc.property(stops, (all) => {
      let [c, heard, now]: [typeof clock, Heard, Heard] = [clock, { wall: 0, audio: 0 }, { wall: 0, audio: 0 }];
      let was = 0;
      for (const { plays, stops: quiet } of all) for (const [long, sounds] of [[plays, true], [quiet, false]] as const) for (let t = 0; t < long; t += 0.05) {
        now = { wall: now.wall + 0.05, audio: now.audio + (sounds ? 0.05 : 0) };
        ({ clock: c, heard } = heardAgain(c, heard, now));
        const beat = beatAt(c, now.audio + behind(heard, now));
        expect(beat).toBeGreaterThanOrEqual(was - 1e-6);
        expect(Math.abs(beat - now.wall * 2)).toBeLessThan(0.45 * all.length + 0.01);
        was = beat;
      }
    }));
  });
  it("moves every beat by the same", () => { expect(timeOf(sooner(clock, 0.5), 8)).toBeCloseTo(timeOf(clock, 8) - 0.5); });
});
