import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { getBodyShape } from "../services/body-shapes";
import { BAKED_TRACKS } from "./all-bakes";
import { findBake } from "./baked-tracks";
import { fullChange, growOf, heldBetween, measureStarThru, SOLVE_WEIGHTS, starThruBake, starThruProblem } from "./star-thru-solve";
import { bodyMeshScale } from "./dancer-mesh";
import { armPoints, SCHEDULE, solve, solveUntwisted, wornBody } from "./whole-move";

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

  it("holds a dial between two keyframes within a beat, and lets go of it further apart", () => {
    const key = "1.forearm-left.heading";
    const at = (t: number, value: number) => ({ t, values: { [key]: value }, setKeys: [key], weight: 1 });
    // Out of order, as they're kept.
    const steers = [at(1, 71), at(0.71, -39), at(0.543, -49)];
    const added = heldBetween(steers, 41).slice(steers.length);
    expect(added.map((k) => Math.round(k.t * 40))).toEqual([22, 23, 24, 25, 26, 27, 28]);
    for (const k of added) {
      expect(k.weight).toBeLessThan(1);
      expect(k.values[key]).toBeGreaterThan(-49);
      expect(k.values[key]).toBeLessThan(-39);
    }
    // 170° to −170° is 20° through straight behind, not 340° round the front.
    for (const k of heldBetween([at(0.5, 170), at(0.6, -170)], 41).slice(2)) expect(Math.abs(k.values[key] ?? 0)).toBeGreaterThanOrEqual(170);
  });

  it("doesn't bounce her forearm between two keyframes (sprout → ember, beats 2.2 to 2.8)", () => {
    const key = "1.forearm-left.heading";
    const steers = [[0.543, -49], [0.71, -39]].map(([t = 0, v = 0]) => ({ t, values: { [key]: v }, setKeys: [key], weight: 1 }));
    const p = starThruProblem({ ...ask, steers, torso: { share: 0.75, full } });
    const { bake: made } = starThruBake(p, solveUntwisted(p.move, { ...SCHEDULE, iterations: 1500, weights: SOLVE_WEIGHTS }), "test");
    // −91° between them before.
    for (const k of made.keyframes.slice(22, 29)) expect(Math.abs((k.values[key] ?? 0) + 45)).toBeLessThan(15);
    // A whole solve, and CI's runner takes twice as long over it as a desktop.
  }, 30_000);

  it("keeps a held arm bent, evenly stretched and in front (ADR-1037)", () => {
    const p = starThruProblem(ask);
    const { frames } = solveUntwisted(p.move, { ...SCHEDULE, iterations: 1500, weights: SOLVE_WEIGHTS });
    for (const f of frames) for (const [d, side] of [[0, 1], [1, 0]] as const) {
      const arm = f[d].arms[side];
      const { s, e, h } = armPoints(wornBody(p.bodies[d], f[d].grow ?? 0), side, arm);
      const [ux, uy, uz] = [e[0] - s[0], e[1] - s[1], e[2] - s[2]];
      const [fx, fy, fz] = [h[0] - e[0], h[1] - e[1], h[2] - e[2]];
      const bend = Math.acos((ux * fx + uy * fy + uz * fz) / (Math.hypot(ux, uy, uz) * Math.hypot(fx, fy, fz)));
      expect((bend * 180) / Math.PI).toBeGreaterThan(50);
      expect(h[2] - s[2]).toBeGreaterThan(-0.03);
      expect(Math.abs(Math.max(1, arm.ulen / p.bodies[d].upper0) - Math.max(1, arm.flen / p.bodies[d].fore0))).toBeLessThan(0.25);
    }
  }, 30_000);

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
