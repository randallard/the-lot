import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { getBodyShape } from "../services/body-shapes";
import { steadyHold } from "./steady-hold";
import { armPoints, bodyOf, toFloor, wornBody, type Arm, type Frame, type Vec } from "./whole-move";

const bodies = [bodyOf(getBodyShape("sprout")), bodyOf(getBodyShape("ember"))] as const;
const num = (min: number, max: number) => fc.double({ min, max, noNaN: true });
const arm: fc.Arbitrary<Arm> = fc.record({ raise: num(0.1, 3), toward: num(-3, 3), ulen: num(0.1, 0.6), pitch: num(-1.4, 1.4), heading: num(-3, 3), flen: num(0.1, 1) });
const dancer = fc.record({ x: num(-1, 1), z: num(-1, 1), yaw: num(-3, 3), arms: fc.tuple(arm, arm) });
const frames: fc.Arbitrary<Frame[]> = fc.array(fc.tuple(dancer, dancer), { minLength: 2, maxLength: 20 });
const hold = { from: 0.5, beau: 1, belle: 0 } as const;

const points = (f: Frame, d: 0 | 1, side: 0 | 1) => {
  const p = armPoints(wornBody(bodies[d], f[d].grow ?? 0), side, f[d].arms[side]);
  return { elbow: toFloor(p.e, f[d]), hand: toFloor(p.h, f[d]) };
};
const near = (a: Vec, b: Vec) => { a.forEach((x, k) => { expect(x).toBeCloseTo(b[k] ?? Number.NaN, 5); }); };
const middle = (a: Vec, b: Vec): Vec => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
const gap = (a: Vec, b: Vec) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

describe("steadying a hold", () => {
  it("moves only the two held hands: not the point between them, an elbow, a free arm, or a frame before the hold", async () => {
    await fc.assert(fc.property(frames, (before) => {
      const after = steadyHold(before, [bodies[0], bodies[1]], hold);
      before.forEach((f, i) => {
        const g = after[i];
        if (g === undefined) throw new Error("a frame went missing");
        if (i / (before.length - 1) < hold.from) { expect(g).toBe(f); return; }
        expect(g[0].arms[0]).toBe(f[0].arms[0]);
        expect(g[1].arms[1]).toBe(f[1].arms[1]);
        const [b0, g0, b1, g1] = [points(f, 0, 1), points(f, 1, 0), points(g, 0, 1), points(g, 1, 0)];
        near(b1.elbow, b0.elbow);
        near(g1.elbow, g0.elbow);
        near(middle(b1.hand, g1.hand), middle(b0.hand, g0.hand));
        expect(gap(b1.hand, g1.hand)).toBeLessThanOrEqual(gap(b0.hand, g0.hand) + 1e-6);
      });
    }));
  });
});
