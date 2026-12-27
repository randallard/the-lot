import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { getBodyShape } from "../services/body-shapes";
import { BAKED_TRACKS, findBake } from "./baked-tracks";
import { fullChange, growOf, measureStarThru, SOLVE_WEIGHTS, starThruBake, starThruProblem } from "./star-thru-solve";
import { bodyMeshScale } from "./dancer-mesh";
import { SCHEDULE, solve } from "./whole-move";

const shapes = [getBodyShape("sprout"), getBodyShape("ember")] as const;
const bake = findBake(BAKED_TRACKS, "star-thru", shapes, "meet");
if (bake === undefined) throw new Error("no sprout → ember bake");
const full = fullChange(bake);
const ask = { pairing: "sprout-ember", shapes, steers: [] };

describe("a Star Thru solved from #review2", () => {
  it("measures the bake as the script that wrote it did", () => {
    const m = measureStarThru(bake, shapes);
    const most = (d: 0 | 1) => Math.max(...bake.keyframes.map((k) => Math.abs(k.values[`${String(d)}.torso.grow`] ?? 0)));
    expect(m.stretch).toBeCloseTo(bake.stretch ?? 0, 1);
    expect(Math.abs(m.grow[0]) * 100).toBeCloseTo(most(0), 1);
    expect(Math.abs(m.grow[1]) * 100).toBeCloseTo(most(1), 1);
    // The note is in cm to a tenth, and so are the lengths the bake keeps.
    expect(m.holdGap * 100).toBeCloseTo(Number(/hands ([\d.]+) cm/.exec(bake.note)?.[1]), 0);
  });

  it("has no stutter in sprout → ember's held arms (it was 44 cm at beat 2.9)", () => {
    expect(measureStarThru(bake, shapes).jerk).toBeLessThan(0.2);
  });

  it("reads a torso length as the growth that draws it", async () => {
    await fc.assert(fc.property(fc.constantFrom(...shapes), fc.double({ min: -0.1, max: 1, noNaN: true }), (shape, grow) => {
      const worn = { ...shape, body: { ...shape.body, height: shape.body.height + grow } };
      expect(growOf(bodyMeshScale(shape, worn).height * shape.body.height * 100, shape)).toBeCloseTo(grow, 9);
    }));
  });

  it("goes to a torso length he set, at the moment he set it", () => {
    const want = 0.54;
    const { height, radius } = shapes[0].body;
    const length = (1 + want / (height + 2 * radius)) * height * 100;
    const key = "0.torso.length";
    const p = starThruProblem({ ...ask, steers: [{ t: 0.525, values: { [key]: length }, setKeys: [key], weight: 1 }] });
    expect(p.unused).toEqual([]);
    const { frames } = solve(p.move, { ...SCHEDULE, iterations: 1500, weights: SOLVE_WEIGHTS });
    expect(Math.abs((frames[21]?.[0].grow ?? 0) - want)).toBeLessThan(0.05);
  });

  // The limit is a steep cost, not a wall, so a solve sits up to 2 cm past it (12-26, at 600 and 6000 steps).
  it("neither torso goes past its share, and the bake remembers what the share was of", async () => {
    await fc.assert(fc.property(fc.double({ min: 0, max: 0.99, noNaN: true }), (share) => {
      const p = starThruProblem({ ...ask, torso: { share, full } });
      const made = starThruBake(p, solve(p.move, { ...SCHEDULE, iterations: 600, weights: SOLVE_WEIGHTS }), "test");
      expect(Math.abs(made.m.grow[0]) * 100).toBeLessThanOrEqual(full[0] * share + 2);
      expect(Math.abs(made.m.grow[1]) * 100).toBeLessThanOrEqual(full[1] * share + 2);
      expect(fullChange(made.bake)).toEqual(full);
    }), { numRuns: 10 });
  });
});
