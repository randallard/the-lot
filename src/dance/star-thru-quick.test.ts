import { describe, expect, it } from "vitest";
import { samplePair } from "./body-sample";
import library from "./library/star-thru.json";
import { insideHisLine, nearest, packLibrary, quickStarThru, readLibrary } from "./star-thru-quick";
import { measureStarThru, starThruProblem } from "./star-thru-solve";
import { features } from "./twirl-model";
import { PER } from "./whole-move";

const lib = readLibrary(library);
if (lib === null) throw new Error("the library doesn't read");

describe("a Star Thru from the library", () => {
  it("packs and reads back within a step", () => {
    const v = Float64Array.from({ length: PER * 2 }, (_, k) => Math.sin(k) * 7);
    const back = readLibrary(JSON.parse(JSON.stringify(packLibrary([{ x: [1, 2.5], v }]))))?.examples[0];
    expect(back?.x).toEqual([1, 2.5]);
    v.forEach((x, k) => { expect(Math.abs((back?.v[k] ?? Infinity) - x)).toBeLessThanOrEqual(0.00026); });
  });

  it("won't pack a number that doesn't fit, or read a file cut short", () => {
    expect(() => packLibrary([{ x: [1], v: Float64Array.of(17) }])).toThrow(RangeError);
    expect(readLibrary({ ...library, v: library.v.slice(0, -8) })).toBeNull();
    expect(readLibrary({})).toBeNull();
  });

  it("finds a couple it holds as their own nearest", () => {
    const p = starThruProblem({ pairing: "x", shapes: samplePair(7).shapes, steers: [] });
    expect(nearest(lib, features(p.bodies, p.paths), 3)[0]).toBe(lib.examples[7]);
  });

  it("gives a couple nobody solved a dance inside Ryan's line", () => {
    const { shapes } = samplePair(1000);
    const { bake, ok } = quickStarThru(lib, shapes);
    expect(ok).toBe(true);
    expect(insideHisLine(measureStarThru(bake, shapes))).toBe(true);
  }, 30_000);
});
