import { SQUARED_SET, type SquareCall } from "square-one";
import { describe, expect, it } from "vitest";
import { beatsOf } from "../dance/called";
import { offersFrom } from "../dance/offers";
import { momentOf } from "../timing/call-moment";
import { hasStar, INTRO, layOut, wordsOn, type Step } from "../timing/timing";
import { calling, NOT_CALLING, speakingSince, type Calling } from "./calling-session";
import { early, leadOf, onTheBeat, STANDING, tappedOnTheBeat, timeFor, type Floor } from "./lead";

const c = (call: SquareCall["call"]): SquareCall => ({ call, who: "all" });
const floor = (left: number, more: Partial<Floor> = {}): Floor => ({ left, waiting: 0, idle: false, home: false, beat: 0.5, ...more });
const tapped = (call: SquareCall["call"], lefts: readonly number[]) => lefts.map((left) => tappedOnTheBeat(floor(left), momentOf(c(call))));

describe("a star for a button", () => {
  it("goes by how long the call takes to say, and what's harder comes sooner", () => {
    expect(tapped("pass-thru", [1.4, 1.5, 2, 3.5, 3.6])).toEqual([false, true, true, true, false]);
    expect(tapped("right-and-left-thru", [2.4, 2.5, 3, 4.5, 4.6])).toEqual([false, true, true, true, false]);
    expect(tapped("track-2", [1.4, 1.5, 4, 5.5, 5.6])).toEqual([false, true, true, true, false]);
  });
  it("isn't for a call to dancers with nothing to do", () => { expect(tappedOnTheBeat(STANDING, momentOf(c("pass-thru")))).toBe(false); });
  it("lights the button so that pressing it half a beat later is still in time", () => {
    for (const call of ["pass-thru", "right-and-left-thru", "track-2"] as const) for (let left = 0; left < 8; left += 0.05) if (timeFor(floor(left + 0.05), momentOf(c(call))) && !timeFor(floor(left + 0.6), momentOf(c(call)))) expect(tappedOnTheBeat(floor(left - 0.6), momentOf(c(call)))).toBe(true);
  });
  it("is the same on the floor as on the timing page", () => {
    const step = (name: string, hard = false): Step => ({ name, words: wordsOn(name), beats: 8, auto: false, hard });
    for (const [name, call] of [["Pass Thru", "pass-thru"], ["Right and Left Thru", "right-and-left-thru"], ["Track 2", "track-2"]] as const) {
      const steps = [step("Heads Star Thru"), step(name, call === "track-2")];
      for (let left = 0.5; left < 7; left += 0.3) {
        const placed = layOut(steps, [INTRO - 3, INTRO + 8 - left], 0, 0)[1];
        expect(placed !== undefined && hasStar(placed), `${name}, ${String(left)} to go`).toBe(tappedOnTheBeat(floor(left), momentOf(c(call))));
      }
    }
  });
});

describe("a star for a voice", () => {
  const step = calling({ offers: offersFrom, length: beatsOf, lag: 400, moment: momentOf });
  const first = step(step(NOT_CALLING, { type: "start" }), { type: "heard", text: "heads square thru four", final: true, at: 0, stand: SQUARED_SET, floor: STANDING });
  const stand = first.taken[0]?.after ?? SQUARED_SET;
  const leadIn = (s: Calling) => { const was = s.log.at(-1)?.became; return was?.kind === "taken" ? was.lead : null; };
  /** Right and Left Thru, a word every half a second from 1000, written 400 ms after each. `left` is what they had to go when they began. */
  const spoken = (left: number) => {
    let s = first;
    for (const [at, text] of [[1400, "right"], [1900, "right and left"], [2400, "right and left through"]] as const) s = step(s, { type: "heard", text, final: false, at, stand, floor: floor(left - (at - 1000) / 500) });
    expect(speakingSince(s)).toBe(1400);
    return step(s, { type: "still", at: 2850, stand, floor: floor(left - 3.7) });
  };
  it("counts from when they began to say it, however long the phone takes", () => {
    expect(leadIn(spoken(8))?.ahead).toBeCloseTo(8);
    expect(speakingSince(spoken(8))).toBeNull();
    const got = [2.2, 3, 4.4, 6].map((left) => leadOf(floor(left), { calls: 0, beats: 0 }, 0, momentOf(c("right-and-left-thru")))).map(onTheBeat);
    expect(got).toEqual([false, true, true, false]);
  });
  it("allows a beat a word for one that's written all at once", () => {
    const s = step(first, { type: "heard", text: "right and left through", final: true, at: 2900, stand, floor: floor(4) });
    // Written 0.8 of a beat after its last word, and three beats to say.
    expect(leadIn(s)?.ahead).toBeCloseTo(7.8);
  });
  it("gives one on the tall mark, which leaves time for the phone, and never calls that early", () => {
    const on = leadOf(floor(6, { cue: 6 }), { calls: 0, beats: 0 }, 0, momentOf(c("pass-thru")));
    expect([onTheBeat(on), early(on)]).toEqual([true, "no"]);
    const over = leadOf(floor(8, { cue: 6 }), { calls: 0, beats: 0 }, 0, momentOf(c("pass-thru")));
    expect([onTheBeat(over), early(over)]).toEqual([false, "early"]);
  });
});

describe("a star when the dancers stopped before the phone had it written down", () => {
  const stopped = (stood: number, ago: number) => leadOf(floor(0, { idle: true, stood }), { calls: 0, beats: 0 }, ago, momentOf(c("pass-thru")));
  it("goes by when they started to say it", () => {
    expect(onTheBeat(stopped(1, 1.5))).toBe(true);
    expect(onTheBeat(stopped(1, 3.5))).toBe(true);
    expect(onTheBeat(stopped(1, 1))).toBe(false);
    expect(onTheBeat(stopped(3, 1))).toBe(false);
    expect(stopped(3, 1).ahead).toBe(-1);
  });
});
