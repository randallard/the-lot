import { describe, expect, it } from "vitest";
import { samplePair } from "./body-sample";
import { cornerOf, floorOf, oneMore, setOut } from "./floor-plan";
import { squareOf } from "./square-set";
import { sizeOf } from "./squaring-up";

const sets = Array.from({ length: 5 }, (_, s) => squareOf([0, 1, 2, 3].flatMap((c) => samplePair(9000 + 4 * s + c).shapes)));

describe("where squares are in the hall", () => {
  it("adds one without moving any that are there, clear of them, however many it began with", () => {
    const size = sizeOf(sets);
    for (let began = 1; began < 5; began++) {
      let plan = setOut(began);
      for (let n = began + 1; n <= 5; n++) {
        const before = floorOf(sets.slice(0, n - 1), plan, 3.8, size);
        plan = oneMore(plan);
        const after = floorOf(sets.slice(0, n), plan, 3.8, size);
        const [a, b] = [cornerOf(before), cornerOf(after)];
        before.places.forEach((p, i) => {
          expect((after.places[i]?.x ?? 0) - b.x).toBeCloseTo(p.x - a.x, 9);
          expect((after.places[i]?.z ?? 0) - b.z).toBeCloseTo(p.z - a.z, 9);
        });
        const added = after.places[n - 1];
        for (const p of after.places.slice(0, n - 1)) expect(Math.max(Math.abs(p.x - (added?.x ?? 0)), Math.abs(p.z - (added?.z ?? 0)))).toBeGreaterThan(2 * size + 3.7);
      }
      // Never so wide a phone can't see it.
      const xs = plan.map((p) => p.x);
      expect(Math.max(...xs) - Math.min(...xs)).toBeLessThanOrEqual(1.5);
    }
  });
});
