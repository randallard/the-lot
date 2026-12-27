import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { BAKED_TRACKS, sampleBaked } from "./baked-tracks";
import type { DialKey } from "./pose-events";

const R = Math.PI / 180;
type Values = Readonly<Record<DialKey, number>>;

/** The hand from its shoulder, in the dancer's frame (cm). */
function handOf(v: Values, d: number, side: string): readonly [number, number, number] {
  const g = (part: string, aspect: string) => v[`${String(d)}.${part}-${side}.${aspect}`] ?? Number.NaN;
  const raise = g("upper-arm", "raise") * R, toward = g("upper-arm", "toward") * R, ulen = g("upper-arm", "length");
  const pitch = g("forearm", "pitch") * R, heading = g("forearm", "heading") * R, flen = g("forearm", "length");
  return [
    Math.sin(raise) * Math.sin(toward) * ulen + Math.cos(pitch) * Math.sin(heading) * flen,
    -Math.cos(raise) * ulen + Math.sin(pitch) * flen,
    Math.sin(raise) * Math.cos(toward) * ulen + Math.cos(pitch) * Math.cos(heading) * flen,
  ];
}

describe("a baked arm between two solved samples", () => {
  it("takes the hand straight from one to the next, on every couple's bake", async () => {
    const where = fc.record({
      track: fc.constantFrom(...BAKED_TRACKS), at: fc.double({ min: 0, max: 1, noNaN: true }), u: fc.double({ min: 0, max: 1, noNaN: true }),
      d: fc.constantFrom(0, 1), side: fc.constantFrom("left", "right"),
    });
    await fc.assert(fc.property(where, ({ track, at, u, d, side }) => {
      const i = Math.min(track.keyframes.length - 2, Math.floor(at * (track.keyframes.length - 1)));
      const a = track.keyframes[i];
      const b = track.keyframes[i + 1];
      if (a === undefined || b === undefined) return;
      const p = handOf(a.values, d, side);
      const q = handOf(b.values, d, side);
      const h = handOf(sampleBaked(track, a.t + (b.t - a.t) * u), d, side);
      h.forEach((x, k) => { expect(x).toBeCloseTo((p[k] ?? 0) + ((q[k] ?? 0) - (p[k] ?? 0)) * u, 4); });
    }), { numRuns: 1000 });
  });
});
