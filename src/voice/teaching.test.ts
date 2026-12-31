import * as fc from "fast-check";
import { SQUARED_SET, type Danced, type SquareSet } from "square-one";
import { describe, expect, it } from "vitest";
import { saying } from "../dance/called";
import { offersFrom } from "../dance/offers";
import { taughtSays } from "./calling-words";
import { hearForFloor, onOffer, type Offers } from "./floor-calls";
import { asking, NOT_TAUGHT, score, spelling, teach, TEN, voiceOf, type Teaching, type TeachingAction } from "./teaching";
import { forget, inUse, keep, NO_VOICES, readVoices, type Voice } from "./voice-profile";

const ask = (id: string) => { const p = TEN.find((x) => x.id === id); if (p === undefined) throw new Error(id); return p; };
const known = new WeakMap<SquareSet, readonly Danced[]>();
/** Worked out once for each set: the tests that say every call ask for the same ones over and over. */
const offers: Offers = (at) => { const list = known.get(at) ?? offersFrom(at); known.set(at, list); return list; };
/** Says each thing, final and all, with this long between. */
const says = (s: Teaching, ...texts: string[]) => texts.reduce((t, text, i) => teach(t, { type: "wrote", text, final: true, at: 2000 * (t.tries.length + i + 1) }), s);

describe("spelling", () => {
  it("learns what a phone wrote for a call, without who or how many", () => {
    expect(spelling(ask("dosado"), "Dodo")).toEqual({ id: "dosado", words: ["dodo"] });
    expect(spelling(ask("wheel-and-deal"), "Wheeland wheel")).toEqual({ id: "wheel-and-deal", words: ["wheeland", "wheel"] });
    expect(spelling(ask("square-thru"), "heads squash route three")).toEqual({ id: "square-thru", words: ["squash", "route"] });
  });
  it("won't learn another call, a call inside it, talk, or one that lost its who or its number", () => {
    for (const [id, text] of [["swing-thru", "star through"], ["dosado", "pass through"], ["star-thru", "good evening everybody how are you all"], ["dosado", "okay"], ["square-thru", "heads squash route"], ["square-thru", "squash route three"], ["run", "voice ran"], ["dosado", ""], ["bend-the-line", "bend the line swing through"]] as const) expect(spelling(ask(id), text), text).toBeNull();
  });
  it("never spoils a call that's said as the page says it, whatever it's been taught", { timeout: 180_000 }, async () => {
    const word = fc.constantFrom("star", "swing", "thru", "left", "right", "line", "the", "dodo", "wheel", "deal", "boys", "heads", "three", "on", "a", "man", "touch", "order", "run", "bend", "square", "pass", "trade", "circulate", "ocean", "grand");
    await fc.assert(fc.property(fc.array(fc.tuple(fc.constantFrom(...TEN), fc.array(word, { minLength: 1, maxLength: 5 })), { maxLength: 12 }), fc.array(fc.nat(), { maxLength: 5 }), (taught, picks) => {
      const learned = taught.flatMap(([p, words]) => spelling(p, words.join(" ")) ?? []);
      let at: SquareSet = SQUARED_SET;
      for (const n of picks) { const now = offers(at); at = now[n % Math.max(1, now.length)]?.after ?? at; }
      for (const d of offers(at)) {
        const heard = hearForFloor(saying(d.call), at, offers, learned);
        expect(heard, saying(d.call)).toHaveLength(1);
        expect(heard[0] === undefined ? null : onOffer(heard[0], offers(at))?.call, saying(d.call)).toEqual(d.call);
      }
    }), { numRuns: 40 });
  });
});

describe("teach", () => {
  it("goes on when a call's heard, and asks once more when it isn't", () => {
    let s = says(NOT_TAUGHT, "star through");
    expect(asking(s)?.id).toBe("allemande-left");
    s = says(s, "all the men laughed");
    expect([asking(s)?.id, s.again]).toEqual(["allemande-left", true]);
    s = says(s, "all the men laughed");
    expect(s.tries.at(-1)?.heard).toBe(true);
    expect(asking(s)?.id).toBe("swing-thru");
    expect(score(s)).toEqual({ first: 1, now: 2, asked: 2 });
    expect(taughtSays(s)).toContain("Allemande Left");
  });
  it("moves on after a second miss", () => {
    const s = says(NOT_TAUGHT, "good evening", "good evening");
    expect([asking(s)?.id, s.learned.length, s.again]).toEqual(["allemande-left", 0, false]);
  });
  it("isn't put off by the final coming after it's moved on, put another way", () => {
    let s = teach(NOT_TAUGHT, { type: "wrote", text: "star through", final: false, at: 0 });
    s = teach(s, { type: "still", at: 1200 });
    s = teach(s, { type: "wrote", text: "Starred through", final: true, at: 1500 });
    expect([asking(s)?.id, s.tries.length]).toEqual(["allemande-left", 1]);
    s = teach(s, { type: "wrote", text: "Allemande left", final: true, at: 4000 });
    expect(asking(s)?.id).toBe("swing-thru");
  });
  it("hears the next call after it in the same result", () => {
    let s = teach(NOT_TAUGHT, { type: "wrote", text: "star through", final: false, at: 0 });
    s = teach(s, { type: "still", at: 1200 });
    s = teach(s, { type: "wrote", text: "star through allemande left", final: true, at: 3000 });
    expect(s.tries.map((t) => [t.text, t.heard])).toEqual([["star through", true], ["allemande left", true]]);
  });
  it("times the lag, and waits longer for somebody who stops at another call on the way", () => {
    let s = teach(NOT_TAUGHT, { type: "wrote", text: "star through", final: false, at: 900 });
    s = teach(teach(s, { type: "quiet", at: 500 }), { type: "still", at: 2100 });
    expect(voiceOf(s, "Me")).toMatchObject({ lag: 400, pause: 450 });
    s = { ...NOT_TAUGHT, at: TEN.indexOf(ask("square-thru")) };
    for (const [text, at] of [["heads square through two", 0], ["heads square through three", 600]] as const) s = teach(s, { type: "wrote", text, final: false, at });
    expect(voiceOf(teach(s, { type: "still", at: 2000 }), "Me").pause).toBe(720);
  });
  it("always gets to the end, never asks a third time, and its numbers stay in bounds", async () => {
    const action: fc.Arbitrary<TeachingAction> = fc.oneof(
      fc.record({ type: fc.constant("wrote" as const), text: fc.oneof(fc.constantFrom(...TEN.map((p) => p.say)), fc.constantFrom("dodo", "good evening", "", "wheeland wheel")), final: fc.boolean(), at: fc.nat(60_000) }),
      fc.record({ type: fc.constant("quiet" as const), at: fc.nat(60_000) }), fc.record({ type: fc.constant("still" as const), at: fc.nat(60_000) }), fc.constant({ type: "skip" as const }),
    );
    await fc.assert(fc.property(fc.array(action, { maxLength: 60 }), (actions) => {
      const s = actions.reduce(teach, NOT_TAUGHT);
      expect(s.at).toBeLessThanOrEqual(TEN.length);
      for (const p of TEN) expect(s.tries.filter((t) => t.prompt === p).length).toBeLessThanOrEqual(2);
      const v = voiceOf(s, "x");
      expect(v.pause).toBeGreaterThanOrEqual(450);
      expect(v.pause).toBeLessThanOrEqual(900);
      expect(v.lag === null || v.lag >= 0).toBe(true);
      const { first, now, asked } = score(s);
      expect(first <= now && now <= asked).toBe(true);
    }));
  });
});

describe("voices", () => {
  const v = (name: string): Voice => ({ name, learned: [{ id: "dosado", words: ["dodo"] }], lag: 400, pause: 450 });
  it("keeps one of each name, uses the newest, and forgets", () => {
    const two = keep(keep(keep(NO_VOICES, v("A")), v("B")), { ...v("A"), pause: 600 });
    expect(two.all).toHaveLength(2);
    expect(inUse(two)).toMatchObject({ name: "A", pause: 600 });
    expect(inUse(forget(two, "A"))).toBeNull();
    expect(forget(two, "B").using).toBe("A");
  });
  it("reads back what it stored, and never trips on anything else", async () => {
    const two = keep(keep(NO_VOICES, v("A")), v("B"));
    expect(readVoices(JSON.parse(JSON.stringify(two)))).toEqual(two);
    expect(readVoices({ all: [{ name: "A" }, v("B")], using: "A" })).toEqual({ all: [v("B")], using: null });
    await fc.assert(fc.property(fc.jsonValue(), (x) => { expect(Array.isArray(readVoices(x).all)).toBe(true); }));
  });
});
