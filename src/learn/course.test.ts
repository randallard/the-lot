import { describe, expect, it } from "vitest";
import { dance, DANCERS, partsIn, SQUARED_SET, type SquareSet } from "square-one";
import { cornerOf, danceOne, finishedOne, LESSONS, nextLesson, partnerOf, placeOf, readReached, whoWith, type Where } from "./course";
import { ME } from "./lesson";

const same = (a: SquareSet, b: SquareSet): boolean => DANCERS.every((k) => a[k].x === b[k].x && a[k].y === b[k].y && (a[k].facing - b[k].facing) % 360 === 0);
const PARTNER = danceOne(SQUARED_SET, { call: "allemande-left", who: "all" }).after;
const AT: Readonly<Record<Where, SquareSet>> = { home: SQUARED_SET, partner: PARTNER, corner: danceOne(PARTNER, { call: "allemande-right", who: "all" }).after };
const all = LESSONS.flatMap(({ focus, mix }) => [...focus, ...mix]);

describe("the lessons", () => {
  it("can be danced, each stretch from where it says to where it says, home being home or facing the right one", () => {
    for (const { from, to, calls } of all) {
      const end = calls.reduce((s, k) => danceOne(s, k).after, AT[from]);
      const name = calls.map((k) => `${k.who} ${k.call}`).join(", ");
      if (to === "home") expect(same(end, SQUARED_SET), name).toBe(true);
      else {
        expect(whoWith(danceOne(end, { call: "dosado", who: "all" }), "1b"), name).toMatchObject({ is: to });
        if (to === "partner") expect(same(danceOne(end, { call: "promenade", who: "all" }).after, SQUARED_SET), name).toBe(true);
        else expect(dance(end, { call: "allemande-left", who: "all" }), name).not.toBeNull();
      }
    }
  });
  it("never leave the player standing", () => {
    for (const me of Object.values(ME)) for (const { from, calls } of all) {
      let at = AT[from];
      for (const k of calls) { const d = danceOne(at, k); expect(partsIn(at, d, me).some((p) => p.turns.length > 0 || p.flow.start !== "still"), `${me} ${k.call}`).toBe(true); at = d.after; }
    }
  });
  it("teach every move before it's called, one or two at a time, and begin from home", () => {
    const met = new Set<string>();
    for (const { name, teach, focus, mix } of LESSONS) {
      expect([1, 2], name).toContain(new Set(teach.map((t) => t.id)).size);
      for (const t of teach) { met.add(t.id); for (const k of t.before) expect(met.has(k.call), `${name}: ${k.call}`).toBe(true); expect(placeOf(t).danced.call).toEqual(t.call); }
      for (const k of [...focus, ...mix].flatMap((b) => b.calls)) expect(met.has(k.call), `${name}: ${k.call}`).toBe(true);
      expect(focus[0]?.from).toBe("home");
      focus.slice(1).forEach((b, i) => { expect(b.from, name).toBe(focus[i]?.to); });
      for (const t of teach) expect([...focus, ...mix].some((b) => b.calls.some((k) => k.call === t.id)), t.id).toBe(true);
    }
  });
  it("start as Ryan set them out: the Allemandes, a Dosado in between, then the Promenade, then Pass Thru and U-Turn Back", () => {
    expect(LESSONS.slice(0, 4).map((l) => l.teach.map((t) => t.id))).toEqual([["allemande-left", "allemande-right"], ["dosado"], ["promenade"], ["pass-thru", "u-turn-back", "u-turn-back"]]);
    expect(LESSONS[1]?.focus[0]?.calls.map((k) => k.call)).toEqual(["allemande-left", "dosado", "allemande-right", "dosado", "allemande-left", "dosado"]);
  });
});

describe("who's who", () => {
  it("has a partner beside them and a corner on the other side", () => {
    expect(DANCERS.map((k) => `${k} ${partnerOf(k)} ${cornerOf(k)}`)).toEqual(["1b 1g 4g", "1g 1b 2b", "2b 2g 1g", "2g 2b 3b", "3b 3g 2g", "3g 3b 4b", "4b 4g 3g", "4g 4b 1b"]);
    for (const k of DANCERS) for (const other of [partnerOf(k), cornerOf(k)]) expect(Math.hypot(SQUARED_SET[k].x - SQUARED_SET[other].x, SQUARED_SET[k].y - SQUARED_SET[other].y)).toBeLessThan(3);
  });
});

describe("how far they've got", () => {
  it("only goes up, in each part, and makes sense of whatever was kept", () => {
    const r = finishedOne({ boy: 3, girl: 0 }, "boy", 1);
    expect([r, nextLesson(r, "boy"), nextLesson(r, "girl")]).toEqual([{ boy: 3, girl: 0 }, 3, 0]);
    expect(finishedOne(r, "girl", 0)).toEqual({ boy: 3, girl: 1 });
    expect(nextLesson({ boy: LESSONS.length, girl: 0 }, "boy")).toBe(LESSONS.length - 1);
    expect([readReached(null), readReached({ boy: 99, girl: "x" }), readReached({ boy: -2, girl: 1.5 })]).toEqual([{ boy: 0, girl: 0 }, { boy: LESSONS.length, girl: 0 }, { boy: 0, girl: 1 }]);
  });
});
