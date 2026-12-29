import { expect, it } from "vitest";
import { SQUARED_SET, type Danced, type SquareCall } from "square-one";
import { saying } from "../dance/called";
import { flowNotes, snagsIn, spinsIn, turnedIn, whoAre } from "./flow";
import { danceChain } from "./saved-chains";

const c = (call: SquareCall["call"], who: SquareCall["who"] = "all", rest: Partial<SquareCall> = {}): SquareCall => ({ call, who, ...rest });
const HEADS_4 = c("square-thru", "heads", { count: 4 });
function danced(...calls: readonly SquareCall[]): readonly Danced[] {
  const all = danceChain(SQUARED_SET, calls);
  if (all === null) throw new Error("can't be danced");
  return all;
}
const looks = (...calls: readonly SquareCall[]) => flowNotes(danced(...calls), saying).filter((n) => n.look);
const busy = (at: number, all: readonly Danced[]) => whoAre(snagsIn(all).filter((s) => s.call === at).map((s) => s.dancer));

it("finds CALLERLAB's example of too much turning, for the heads", () => {
  const all = danced(c("lead-right", "heads"), c("veer-left"), c("circulate", "couples"), c("wheel-and-deal"), c("veer-left"), c("circulate", "couples"));
  // The 540 they give is after the Lead Right, which is a quarter itself.
  expect(spinsIn(all).filter((s) => s.by === -630).map((s) => s.dancer)).toEqual(["1b", "1g", "3b", "3g"]);
  expect(flowNotes(all, saying).find((n) => n.about === "turning")).toMatchObject({ look: true, says: "The heads make 1¾ turns to the right with no rest from it.", at: [0, 1, 2, 3, 4, 5] });
});
it("finds Smooth Body Flow's example, for the sides", () => {
  const all = danced(HEADS_4, c("swing-thru"), c("run", "boys"), c("circulate", "couples"), c("wheel-and-deal"), c("pass-thru"), c("trade-by"));
  expect(whoAre(spinsIn(all).filter((s) => Math.abs(s.by) >= 630).map((s) => s.dancer))).toMatch(/^the side/);
});
it("knows his right hand's free after a Star Thru, and not after a Right and Left Thru", () => {
  expect(busy(2, danced(HEADS_4, c("star-thru"), c("right-and-left-thru")))).not.toContain("boys");
  expect(looks(HEADS_4, c("right-and-left-thru"), c("star-thru")).map((n) => n.says)).toContain("The boys need the right hand for Star Thru, just after using it in Right and Left Thru.");
});
it("likes a Partner Trade before a Reverse Flutterwheel, and not a Right and Left Thru", () => {
  expect(busy(3, danced(HEADS_4, c("slide-thru"), c("right-and-left-thru"), c("reverse-flutterwheel")))).toBe("the boys");
  expect(snagsIn(danced(HEADS_4, c("slide-thru"), c("pass-thru"), c("partner-trade"), c("reverse-flutterwheel")))).toEqual([]);
});
it("has nothing to say against Rich Reel's example of good hands", () => {
  expect(looks(HEADS_4, c("swing-thru"), c("run", "boys"), c("bend-the-line"), c("reverse-flutterwheel"))).toEqual([]);
});
it("counts nothing for a Dosado", () => {
  expect(turnedIn(danced(c("dosado", "heads"))).every((t) => t.left === 0 && t.right === 0)).toBe(true);
});
it("says who, the way a caller would", () => {
  expect(whoAre(["1b", "1g", "3b", "3g"])).toBe("the heads");
  expect(whoAre(["2g", "4g"])).toBe("the side girls");
  expect(whoAre(["1b", "2b", "3b", "4b"])).toBe("the boys");
  expect(whoAre(["1b"])).toBe("one of the boys");
  expect(whoAre(["1b", "2g", "3b"])).toBe("3 of the dancers");
});
