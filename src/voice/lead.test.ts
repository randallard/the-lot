import * as fc from "fast-check";
import { callsNow, SQUARED_SET, type Danced, type SquareSet } from "square-one";
import { describe, expect, it } from "vitest";
import { beatsOf, drawn, saying } from "../dance/called";
import { calling, everything, NOT_CALLING, tooEarly, type Calling, type CallingAction } from "./calling-session";
import { becameSays, missSays, tallySays } from "./calling-words";
import type { Offers } from "./floor-calls";
import { early, leadOf, STANDING, type Floor } from "./lead";

const offers: Offers = (at) => callsNow(at).filter((d) => drawn(d.call) && d.call.count !== 1);
const step = calling({ offers, length: beatsOf, lag: 400 });
const on = step(NOT_CALLING, { type: "start" });
const dancing = (left: number, waiting: number): Floor => ({ left, waiting, idle: false, home: false, beat: 0.5 });
const stand = (s: Calling): SquareSet => s.taken.at(-1)?.after ?? SQUARED_SET;
/** Said and written down at once, and finished with. */
const say = (s: Calling, text: string, floor: Floor, at = 0) => step(s, { type: "heard", text, final: true, at, stand: stand(s), floor });
const kinds = (s: Calling) => everything(s).map((x) => x.became.kind);

describe("leadOf", () => {
  it("counts from when it was said, not from when it was taken", () => {
    expect(leadOf(dancing(3, 0), { calls: 0, beats: 0 }, 1)).toEqual({ ahead: 5, waiting: 1 });
    // Standing still, there's nothing for them to have got on with.
    expect(leadOf({ ...STANDING, home: false }, { calls: 0, beats: 0 }, 1)).toEqual({ ahead: 0, waiting: 0 });
  });
  it("minds more than one waiting, but not a call in good time", () => {
    expect(early({ ahead: 4, waiting: 1 })).toBe("no");
    expect(early({ ahead: 6, waiting: 1 })).toBe("early");
    expect(early({ ahead: 14, waiting: 2 })).toBe("stacked");
    expect(early({ ahead: 0, waiting: 0 })).toBe("no");
  });
});

describe("the log", () => {
  const first = say(on, "heads square thru two", STANDING);
  it("doesn't mind the first ones from home, however many", () => {
    const s = say(on, "heads square thru two step to a wave boys run", STANDING);
    expect(s.taken).toHaveLength(3);
    expect(tooEarly(s)).toBeNull();
  });
  it("says how far ahead the last was, once, for a run in one breath", () => {
    const s = say(first, "step to a wave boys run", dancing(4, 0), 5000);
    // 4 beats left, 0.4 s since it was said, and the wave to step to before it.
    expect(tooEarly(s)).toMatchObject({ early: "stacked" });
    expect(tooEarly(say(first, "step to a wave", dancing(2, 0), 5000))).toBeNull();
    expect(tooEarly(say(first, "step to a wave", dancing(6, 0), 5000))).toMatchObject({ early: "early", by: 7 });
  });
  it("counts from when a call was first written down, though it's taken later", () => {
    let s = step(first, { type: "heard", text: "step to a wave", final: false, at: 5000, stand: stand(first), floor: dancing(5, 0) });
    s = step(s, { type: "still", at: 6000, stand: stand(s), floor: dancing(3, 0) });
    expect(everything(s).at(-1)?.became).toMatchObject({ kind: "taken", lead: { ahead: 5.8, waiting: 1 } });
  });
  it("keeps what became of everything said", () => {
    let s = say(first, "star through through", dancing(1, 0), 1000);
    s = say(s, "flutter wheel", dancing(1, 0), 3000);
    s = say(s, "good evening", dancing(1, 0), 5000);
    s = say(s, "touch order", dancing(1, 0), 7000);
    expect(kinds(s)[0]).toBe("taken");
    expect(kinds(s)).toEqual(expect.arrayContaining(["not-danced", "talk", "nearly"]));
    expect(new Set(everything(s).map((x) => x.n)).size).toBe(everything(s).length);
  });
  it("names the formation a call doesn't fit", () => {
    const waves = say(first, "step to a wave", dancing(1, 0), 1000);
    const x = everything(say(waves, "star through", dancing(1, 0), 3000)).at(-1);
    expect(x === undefined ? "" : missSays(x, saying)).toBe("Star Thru doesn't fit right-hand waves");
  });
  it("drops a miss that turned out to be the start of a call", () => {
    const waves = say(first, "step to a wave", dancing(1, 0), 1000);
    let s = step(waves, { type: "heard", text: "swing", final: false, at: 3000, stand: stand(waves) });
    s = step(s, { type: "still", at: 3500, stand: stand(s) });
    expect(kinds(s).at(-1)).toBe("not-danced");
    s = step(s, { type: "heard", text: "swing thru", final: true, at: 3700, stand: stand(s) });
    expect(kinds(s)).toEqual(["taken", "taken", "taken"]);
  });
  it("outlives the microphone, marks what was taken back, and clears", () => {
    const danced = first.taken[0];
    if (danced === undefined) throw new Error("nothing taken");
    const s = step(step(first, { type: "back", calls: [danced] }), { type: "stop" });
    expect(everything(s).map(becameSays)).toEqual(["Taken back."]);
    expect(step(first, { type: "back", calls: [danced] }).taken).toEqual([]);
    expect(tallySays(everything(step(s, { type: "start" })))).toBe("1 taken, 0 missed.");
    expect(everything(step(s, { type: "clear-log" }))).toEqual([]);
  });
  it("logs each call taken once, in order, and never two with a number, whatever's said", async () => {
    const words = fc.constantFrom("heads", "boys", "square thru", "two", "swing", "thru", "run", "step to a wave", "circulate", "star thru", "allemande left", "hello", "flutterwheel", "pass thru", "touch order");
    const action = fc.oneof(
      { weight: 5, arbitrary: fc.record({ type: fc.constant("heard" as const), text: fc.array(words, { maxLength: 6 }).map((w) => w.join(" ")), final: fc.boolean() }) },
      { weight: 2, arbitrary: fc.constant({ type: "still" as const }) }, { weight: 1, arbitrary: fc.constantFrom({ type: "start" as const }, { type: "stop" as const }) },
    );
    await fc.assert(fc.property(fc.array(action, { maxLength: 20 }), (actions) => {
      let s = on;
      const all: Danced[] = [];
      let at = 0;
      for (const a of actions) {
        at += 1000;
        const where = all.at(-1)?.after ?? SQUARED_SET;
        const full: CallingAction = a.type === "heard" ? { ...a, at, stand: where, floor: dancing(3, 1) } : a.type === "still" ? { ...a, at, stand: where, floor: dancing(3, 1) } : a;
        const next = step(s, full);
        if (a.type === "heard" || a.type === "still") all.push(...next.taken.slice(s.taken.length));
        s = next;
      }
      expect(everything(s).flatMap((x) => (x.became.kind === "taken" ? [x.became.danced] : []))).toEqual(all);
      const ns = everything(s).map((x) => x.n);
      expect(ns).toEqual([...new Set(ns)].sort((a, b) => a - b));
      for (const x of everything(s)) if (x.became.kind === "taken" && x.became.lead !== null) expect(x.became.lead.ahead).toBeGreaterThanOrEqual(3);
    }), { numRuns: 60 });
  });
});
