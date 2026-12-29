import { describe, expect, it } from "vitest";
import { VOICE_CALLS } from "../voice/call-vocabulary";
import { callNow, NOT_STARTED, reduceBeatTest, TEN, type BeatTest, type BeatTestAction } from "./beat-test";

const run = (...all: readonly BeatTestAction[]): BeatTest => all.reduce(reduceBeatTest, NOT_STARTED);
const start = { type: "start", music: "speaker", bpm: 126, at: 0 } as const;
const say = (id: string) => VOICE_CALLS.find((c) => c.id === id)?.say ?? "";

describe("calling over music", () => {
  it("hears every one of the ten, and is done after the last", () => {
    const s = run(start, ...TEN.map((id, i) => ({ type: "wrote", text: say(id), at: 1000 * (i + 1) }) as const));
    expect(s.now).toBeNull();
    expect(s.rounds.map((r) => r.said.map((x) => x.call))).toEqual([[...TEN]]);
    expect(s.rounds[0]?.said.every((x) => x.named !== null)).toBe(true);
  });
  it("isn't moved on by what's left over from the call before, or by anything else", () => {
    const s = run(start, { type: "wrote", text: "star thru", at: 1 }, { type: "wrote", text: "star thru", at: 2 }, { type: "wrote", text: "la la la", at: 3 });
    expect(callNow(s)).toBe(TEN[1]);
    expect(reduceBeatTest(s, { type: "wrote", text: "star thru swing thru", at: 4 }).now?.said).toHaveLength(2);
  });
  it("counts a miss when he says so, keeping what it wrote", () => {
    const s = run(start, { type: "wrote", text: "stark blue", at: 1 }, { type: "missed", at: 5 });
    expect(s.now?.said).toEqual([{ call: TEN[0], shown: 0, named: null, quiet: null, wrote: ["stark blue"] }]);
  });
  it("keeps the latest go at a round, and forgets one that's stopped", () => {
    const go = TEN.map(() => ({ type: "missed", at: 1 }) as const);
    const s = run(start, ...go, { ...start, bpm: 130 }, ...go);
    expect(s.rounds.map((r) => r.bpm)).toEqual([130]);
    expect([start, { type: "stop" } as const].reduce(reduceBeatTest, s).rounds).toEqual(s.rounds);
  });
});
