import { SQUARED_SET, type Danced } from "square-one";
import { expect, it } from "vitest";
import { saying } from "../dance/called";
import { sayingAfter } from "../dance/get-in";
import { offersFrom, turnOf } from "../dance/offers";
import { calling, NOT_CALLING } from "./calling-session";
import { leadOf, onTheBeat, STANDING, tappedOnTheBeat, type Floor } from "./lead";

const step = calling({ offers: offersFrom, turn: turnOf });
const say = (texts: readonly string[], floor?: Floor) => texts.reduce((s, text) => step(s, { type: "heard", text, final: true, at: 0, stand: s.taken.at(-1)?.after ?? SQUARED_SET, ...(floor === undefined ? {} : { floor }) }), step(NOT_CALLING, { type: "start" })).taken;
const names = (taken: readonly Danced[]) => taken.map((d) => saying(d.call));

it("takes it that a call's still for the sides, in one breath or two", () => {
  expect(names(say(["sides box the gnat slide thru"]))).toEqual(["Sides Box the Gnat", "Sides Slide Thru"]);
  expect(names(say(["sides box the gnat", "slide thru"]))).toEqual(["Sides Box the Gnat", "Sides Slide Thru"]);
  expect(names(say(["heads box the gnat", "sides box the gnat", "slide thru"]))).toEqual(["Heads Box the Gnat", "Sides Box the Gnat", "Sides Slide Thru"]);
});
it("still asks who, from home, when nobody's been named", () => { expect(say(["slide thru"])).toEqual([]); });
it("writes who once", () => {
  const [box, slide] = say(["sides box the gnat slide thru"]);
  if (box === undefined || slide === undefined) throw new Error("not taken");
  expect([sayingAfter(undefined, box.call), sayingAfter(box.call, slide.call)]).toEqual(["Sides Box the Gnat", "Slide Thru"]);
});
it("lets a promenade that's said go by when they're promenading already", () => {
  const home = say(["heads star thru"]).at(-1);
  expect(home).toBeDefined();
  expect(step({ ...step(NOT_CALLING, { type: "start" }) }, { type: "heard", text: "promenade home", final: true, at: 0, stand: SQUARED_SET, floor: { ...STANDING, idle: false, left: 8 } }).taken).toEqual([]);
});
it("gives a star for the call said on the mark, and not for one early, late, or behind another", () => {
  const floor = (left: number, waiting = 0): Floor => ({ left, waiting, idle: false, home: false, beat: 0.5, cue: 4 });
  const got = (f: Floor) => onTheBeat(leadOf(f, { calls: 0, beats: 0 }, 0));
  expect([4, 4.5, 2.5].map((left) => got(floor(left)))).toEqual([true, true, true]);
  expect([got(floor(6)), got(floor(1)), got(floor(4, 1)), got(STANDING)]).toEqual([false, false, false, false]);
  expect([3, 6, 1].map((left) => tappedOnTheBeat(floor(left)))).toEqual([true, false, false]);
});
it("takes a promenade when it's the caller who has them home, and still dancing", () => {
  const said = step({ ...step(NOT_CALLING, { type: "start" }) }, { type: "heard", text: "forward and back promenade", final: true, at: 0, stand: SQUARED_SET, floor: { ...STANDING, idle: false } });
  expect(said.taken.map((d) => d.call.call)).toEqual(["forward-and-back", "promenade"]);
});
