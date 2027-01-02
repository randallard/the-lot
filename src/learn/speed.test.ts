import { describe, expect, it } from "vitest";
import * as fc from "fast-check";
import { SQUARED_SET } from "square-one";
import { LESSONS } from "./course";
import type { Role } from "./lesson";
import { calledNow, fromTheTop, hintAt, LOST, newSpeed, onSpeed, wentWell, type Speed } from "./speed";
import type { Point, Side, Stroke } from "./thumbs";
import type { Want } from "./wants";

function drawn(w: Want, beat: number): Stroke | null {
  if (w.act === "wait") return null;
  const side: Side = w.hands[0] ?? "right";
  const s = w.way === "right" ? 1 : -1;
  const points = Array.from({ length: 25 }, (_, k): Point => {
    const [u, a] = [k / 24, ((k / 24) * 170 * Math.PI) / 180];
    const at = beat + u * 0.6;
    return w.act === "give" ? { x: 100, y: 300, beat: at } : w.act === "ahead" || w.act === "back" ? { x: 100, y: 300 + (w.act === "back" ? 80 : -80) * u, beat: at } : w.half ? { x: 100 + s * 50 * (1 - Math.cos(a)), y: 300 - 50 * Math.sin(a), beat: at } : { x: 100 + s * 70 * u, y: 300, beat: at };
  });
  return { side, points, up: beat + 0.7 };
}
interface Called { readonly name: string; readonly words: number; readonly start: number; readonly beats: number; readonly how: string }
/** Somebody who does as each piece wants, `late` beats after it starts, or doesn't if `does` says so. */
function play(from: Speed, late: number, does: (n: number) => boolean = () => true, holdAt: (now: number) => boolean = () => false): { readonly s: Speed; readonly calls: readonly Called[] } {
  let s = from;
  const calls: Called[] = [];
  const made: Stroke[] = [];
  const seen = new Set<string>();
  let n = 0;
  for (let now = 0; now < 1500; now += 0.1) {
    for (const r of [s.round, s.next]) r?.steps.forEach((p, k) => {
      const key = `${String(r.start)} ${String(k)}`;
      if (now < r.start + p.from + late || seen.has(key)) return;
      seen.add(key);
      const t = does(n) ? drawn(p.want, r.start + p.from + late) : null;
      if (t !== null) made.push(t);
    });
    const was = s.round;
    s = onSpeed(s, now, made.filter((t) => t.points.some((q) => q.beat <= now)).map((t) => ({ ...t, points: t.points.filter((q) => q.beat <= now), up: t.up !== null && t.up <= now ? t.up : null })).filter((t) => (t.up ?? now) > now - 6), holdAt(now));
    if (was !== null && s.round !== was && s.last !== null && s.danced > calls.length) { calls.push({ name: was.danced.call.call, words: was.words.length, start: was.start, beats: was.beats, how: s.last.how }); n++; }
    if (s.phase === "over" && s.round === null) return { s, calls };
  }
  throw new Error("it never ends");
}
const EACH = LESSONS.map((l, n) => [l.name, n] as const);

describe("a lesson at speed", () => {
  it.each(EACH)("goes through %s on the beat, in both parts, with nobody stopping", (_, n) => {
    for (const role of ["boy", "girl"] as const) {
      const { s, calls } = play(newSpeed(role, n, 7), 0.2);
      expect(calls.filter((k) => k.how !== "star")).toEqual([]);
      expect([s.stars, wentWell(s)]).toEqual([calls.length, true]);
      calls.slice(1).forEach((k, i) => {
        const was = calls[i];
        if (was === undefined) return;
        const end = was.start + was.beats;
        // Straight on, or as soon as it can be said after the one before's begun.
        expect(k.start).toBeGreaterThanOrEqual(end);
        expect(k.start - end).toBeLessThan(1 + Math.max(0, k.words - was.beats));
        expect(k.start - k.words).toBeGreaterThanOrEqual(was.start - 0.001);
      });
      // The new ones are most of what's called to begin with.
      const fresh = new Set<string>(LESSONS[n]?.teach.map((t) => t.id));
      expect(calls.filter((k) => fresh.has(k.name)).length).toBeGreaterThanOrEqual(3);
    }
  });
  it("starts with the two Allemandes, turn about, and is short; and after that mixes them", () => {
    expect(play(newSpeed("boy", 0, 1), 0.2).calls.map((k) => k.name)).toEqual(Array.from({ length: 10 }, (_, k) => (k % 2 === 0 ? "allemande-left" : "allemande-right")));
    const dances = [1, 2, 3].map((seed) => play(newSpeed("boy", 2, seed), 0.2).calls.map((k) => k.name).join());
    expect(new Set(dances).size).toBeGreaterThan(1);
    for (const d of dances) expect(d.endsWith("promenade")).toBe(true);
  });
  it("never joins two stretches with the same call", () => {
    for (let seed = 0; seed < 12; seed++) for (const n of [1, 2, 5]) {
      const names = play(newSpeed("girl", n, seed), 0.2).calls.map((k) => k.name);
      names.slice(1).forEach((k, i) => { expect(k === names[i], `${String(seed)}: ${names.join()}`).toBe(false); });
    }
  });
  it("shows what the next one wants as it's said, even if they never did this one", () => {
    let s = onSpeed(newSpeed("boy", 1, 1), 0, [], false);
    const next = s.next;
    if (next === null) throw new Error("nothing's next");
    for (let now = 0; now < next.start - 1; now += 0.1) s = onSpeed(s, now, [], false);
    expect(hintAt(s, next.start - 1)?.round.danced).toBe(next.danced);
  });
  it("has the next call said while they're still dancing, and shows a thumb what it's for", () => {
    let s = onSpeed(newSpeed("boy", 1, 1), 0, [], false);
    const { round, next } = s;
    if (round === null || next === null) throw new Error("nothing's called");
    expect([round.words, next.words]).toEqual([["Allemande", "Left", "your corner"], ["Dosado", "your partner"]]);
    expect([calledNow(s, round.start), calledNow(s, next.start - 2)]).toEqual([round, next]);
    expect(hintAt(s, round.start - 1)?.round).toBe(round);
    const left = drawn(round.steps[0]?.want ?? { act: "wait", hands: [], way: "left", half: false }, round.start);
    for (let now = 0; now < next.start - 1; now += 0.1) s = onSpeed(s, now, left === null || now < round.start + 1 ? [] : [left], false);
    expect(hintAt(s, next.start - 1)?.round).toBe(s.next ?? s.round);
  });
  it("goes on past a mistake, without going back or calling it again", () => {
    const { s, calls } = play(newSpeed("girl", 2, 3), 0.2, (n) => n !== 2);
    const right = play(newSpeed("girl", 2, 3), 0.2).calls;
    expect(calls.map((k) => [k.name, k.start])).toEqual(right.map((k) => [k.name, k.start]));
    expect(calls.map((k) => k.how).filter((h) => h === "missed").length).toBe(1);
    expect(s.stars).toBe(calls.length - 1);
  });
  it("squares everybody up when it's all got away from them, and goes on from there", () => {
    let s = newSpeed("boy", 1, 1);
    let now = 0;
    for (; !s.squaredUp; now += 0.1) s = onSpeed(s, now, [], false);
    expect([s.danced, s.at, s.round]).toEqual([LOST, SQUARED_SET, null]);
    s = onSpeed(s, now, [], false);
    expect((s.round?.start ?? 0) - now).toBeGreaterThan(12);
    expect([s.round?.danced.call.call, s.phase]).toEqual(["allemande-left", "focus"]);
    expect(play(newSpeed("boy", 1, 1), 0.2, (n) => n > 5).s.phase).toBe("over");
  });
  it("finishes what's been called and waits, if they're looking at something else, and goes on with the same call", () => {
    const plain = play(newSpeed("boy", 3, 5), 0.2).calls.map((k) => k.name);
    expect(play(newSpeed("boy", 3, 5), 0.2, undefined, (now) => now > 50 && now < 90).calls.map((k) => k.name)).toEqual(plain);
  });
  it("counts somebody a beat and a half behind as late, and not as on the beat", () => {
    const { s, calls } = play(newSpeed("boy", 2, 2), 1.4);
    expect(calls.every((k) => k.how !== "missed")).toBe(true);
    expect([s.stars, wentWell(s)]).toEqual([0, false]);
  });
  it("holds together whatever anybody does", async () => {
    const act = fc.oneof(
      fc.record({ do: fc.constant("wait" as const), long: fc.double({ min: 0.05, max: 9, noNaN: true }), hold: fc.boolean() }),
      fc.record({ do: fc.constant("thumb" as const), act: fc.constantFrom("ahead" as const, "back" as const, "give" as const, "turn" as const, "slide" as const), way: fc.constantFrom("left" as const, "right" as const), side: fc.constantFrom("left" as const, "right" as const), half: fc.boolean() }),
      fc.record({ do: fc.constant("again" as const) }),
    );
    await fc.assert(fc.property(fc.constantFrom<Role>("boy", "girl"), fc.integer({ min: 0, max: LESSONS.length - 1 }), fc.integer({ min: 0 }), fc.array(act, { maxLength: 60 }), (role, n, seed, acts) => {
      let [s, now, strokes] = [newSpeed(role, n, seed), 0, [] as Stroke[]];
      for (const a of acts) {
        const was = s;
        if (a.do === "again") { s = fromTheTop(s); expect(s.danced).toBe(was.danced); continue; }
        if (a.do === "thumb") { const t = drawn({ act: a.act, way: a.way, hands: [a.side], half: a.half }, now); if (t !== null) strokes = [...strokes.slice(-5), t]; now += 0.8; s = onSpeed(s, now, strokes, false); }
        else { now += a.long; s = onSpeed(s, now, strokes, a.hold); }
        expect(s.stars).toBeLessThanOrEqual(s.danced);
        expect(s.danced - was.danced).toBeLessThanOrEqual(1);
        expect(s.misses).toBeLessThan(LOST);
        if (s.round === null) expect(s.next).toBeNull();
        else if (s.next !== null) { expect(s.next.start).toBeGreaterThanOrEqual(s.round.start + s.round.beats); expect(s.next.start - s.next.words.length).toBeGreaterThanOrEqual(s.round.start); }
        for (const known of Object.values(s.known)) expect(known).toBeGreaterThanOrEqual(0);
      }
    }), { numRuns: 60 });
  });
});
