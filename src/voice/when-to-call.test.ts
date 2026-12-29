import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { callOn, lead, MOST } from "./when-to-call";

describe("the beat to call the next one on", () => {
  it("is four from the end for most, further back for a slower phone, and the first of a short call", () => {
    expect(callOn(10, null, 0.5)).toBe(6);
    expect(callOn(10, { lag: 900, pause: 450 }, 0.5)).toBe(5);
    expect(callOn(3, null, 0.5)).toBe(0);
  });
  it("is always a beat of the call, and never so late that they'd have to stop, if the call's long enough", async () => {
    await fc.assert(fc.property(fc.integer({ min: 1, max: 32 }), fc.integer({ min: 0, max: 4000 }), fc.integer({ min: 200, max: 2000 }), fc.double({ min: 0.44, max: 0.55, noNaN: true }), (beats, lag, pause, beat) => {
      const on = callOn(beats, { lag, pause }, beat);
      const takes = lead({ lag, pause }, beat);
      expect(on).toBeGreaterThanOrEqual(0);
      expect(on).toBeLessThan(beats);
      if (takes <= Math.min(beats, MOST)) {
        expect(on + takes).toBeLessThanOrEqual(beats + 1e-6);
        expect(on + takes).toBeGreaterThan(beats - 1 - 1e-6);
      }
    }));
  });
});
