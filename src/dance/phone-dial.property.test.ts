import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { dragDial, PX_PER, snapTo } from "./phone-dial";
import { PARTS } from "./pose-dials";

const aspects = Object.values(PARTS).flatMap((p) => p.aspects).filter((a) => a.readOnly !== true);
const dial = fc.constantFrom(...aspects).chain((a) => fc.record({ a: fc.constant(a), from: fc.double({ min: a.min, max: a.max, noNaN: true }) }));
const px = fc.double({ min: -2000, max: 2000, noNaN: true });
const unit = fc.double({ min: 0, max: 1, noNaN: true });

describe("dragging a dial", () => {
  it("stays in the dial's range, and a touch that doesn't move changes nothing", async () => {
    await fc.assert(fc.property(dial, px, ({ a, from }, dx) => {
      const v = dragDial(from, dx, a);
      expect(v >= a.min && v <= a.max).toBe(true);
      expect(dragDial(from, 0, a)).toBe(from);
    }));
  });

  it("goes the way the thumb goes, and further for a longer drag", async () => {
    await fc.assert(fc.property(dial, px, px, ({ a, from }, d1, d2) => {
      const [lo, hi] = d1 <= d2 ? [d1, d2] : [d2, d1];
      expect(dragDial(from, lo, a)).toBeLessThanOrEqual(dragDial(from, hi, a) + 0.01);
    }));
  });
});

describe("a dial already past its end", () => {
  it("is never snapped back by a touch: it moves by about what the thumb did, and no further out", async () => {
    await fc.assert(fc.property(fc.constantFrom(...aspects), fc.double({ min: 0.5, max: 100, noNaN: true }), px, (a, past, dx) => {
      const from = a.max + past;
      const v = dragDial(from, dx, a);
      expect(v).toBeLessThanOrEqual(from);
      expect(v).toBeGreaterThanOrEqual(Math.max(a.min, from - Math.abs(dx) / PX_PER[a.unit] - a.step));
    }));
  });
});

describe("snapping the timeline", () => {
  it("lands on a target closer than the catch, and otherwise stays put", async () => {
    await fc.assert(fc.property(unit, fc.array(unit, { maxLength: 12 }), (x, targets) => {
      const got = snapTo(x, targets, 0.02);
      const near = targets.filter((m) => Math.abs(m - x) < 0.02);
      if (near.length === 0) expect(got).toBe(x);
      else expect(Math.abs(got - x)).toBe(Math.min(...near.map((m) => Math.abs(m - x))));
    }));
  });
});
