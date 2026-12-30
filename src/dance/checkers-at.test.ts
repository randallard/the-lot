import { dance, DANCERS, SQUARED_SET, type SquareCall } from "square-one";
import { describe, expect, it } from "vitest";
import { checkersAt } from "./checkers-at";
import { aQuarterOn } from "./star-turns";

const after = (call: SquareCall["call"]) => dance(SQUARED_SET, { call, who: "all" })?.after ?? SQUARED_SET;
describe("checkersAt", () => {
  it("leaves a set where it stands", () => { for (const key of DANCERS) expect(checkersAt(SQUARED_SET)(key)).toEqual({ x: SQUARED_SET[key].x, y: SQUARED_SET[key].y }); });
  const walking = (call: "promenade" | "wrong-way-promenade" | "single-file-promenade") => dance(SQUARED_SET, { call, who: "all", into: "walking" })?.after ?? SQUARED_SET;
  const two = dance(walking("promenade"), { call: "backtrack", who: "girls" })?.after ?? SQUARED_SET;
  it.each([["a thar", after("allemande-thar")], ["a wrong way thar", after("wrong-way-thar")], ["a promenade", walking("promenade")], ["a wrong way promenade", walking("wrong-way-promenade")], ["single file", walking("single-file-promenade")],
    ["two circles", two], ["two circles, an eighth on", aQuarterOn(two)]])("%s: no checker's on another, off the picture, or under the question mark", (_, set) => {
    const at = checkersAt(set);
    for (const a of DANCERS) {
      expect(Math.max(Math.abs(at(a).x), Math.abs(at(a).y)) + 0.82).toBeLessThanOrEqual(4.1);
      // A 20 px circle in the corner of 116 px, which are 8.2 across.
      expect(Math.hypot(at(a).x - 3.39, at(a).y + 3.39)).toBeGreaterThan(0.82 + 0.7);
      for (const b of DANCERS) if (a !== b) expect(Math.hypot(at(a).x - at(b).x, at(a).y - at(b).y)).toBeGreaterThan(0.76 + 0.82);
    }
  });
});
