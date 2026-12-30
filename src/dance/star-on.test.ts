import { dance, DANCERS, isHome, SQUARED_SET, type Danced, type SquareCall, type SquareSet as Placements } from "square-one";
import { describe, expect, it } from "vitest";
import { danceChain } from "../chains/saved-chains";
import { samplePair } from "./body-sample";
import { beatsOf, called, saying } from "./called";
import { drawnFrom, OUT } from "./get-in";
import { offersFrom, remember, whenItComesTo } from "./offers";
import { danceAt, type Clock } from "./party";
import { squareOf } from "./square-set";
import { isStarOn, quartersTo, starOn, waitsFor } from "./star-on";
import { fromHere, isSameStar, NO_TURN, starGone, turnsOn, type Turn } from "./star-turns";

const lots = Array.from({ length: 4 }, (_, i) => squareOf([0, 1, 2, 3].flatMap((c) => samplePair(8200 + 4 * i + c).shapes)));
const STARS = [["boys", "left-hand-star", 1], ["girls", "right-hand-star", -1]] as const;
const starBy = (who: "boys" | "girls", count: NonNullable<SquareCall["count"]> = 4): Danced => { const d = offersFrom(SQUARED_SET).find(({ call }) => call.call === (who === "boys" ? "left-hand-star" : "right-hand-star") && call.who === who && call.count === count); if (d === undefined) throw new Error("no star"); return d; };
const promenade = (at: Placements): Danced => { const d = offersFrom(at).find(({ call }) => call.call === "star-promenade"); if (d === undefined) throw new Error("no Star Promenade"); return d; };
const now = (stand: Placements, who: "boys" | "girls", turn: Turn, more: Partial<Clock> = {}) => ({ stand, call: null, beat: 0, in: who, ...turn, ...more });
const far = (p: { x: number; z: number }, q: { x: number; z: number }) => Math.hypot(p.x - q.x, p.z - q.z);

describe("a star that goes on turning", () => {
  it("is a quarter longer each time, by the next one to pick up, and comes round to the very same set", () => {
    for (const [who] of STARS) {
      let star = starBy(who);
      const met: (string | undefined)[] = [];
      for (let n = 0; n < 4; n++) { met.push(promenade(star.after).picksUp); const next = starOn(star); expect([isStarOn(star.after, next.after), isSameStar(star.after, next.after)]).toEqual([true, true]); remember([next]); star = next; }
      // Their partners, somebody, somebody else, their corners.
      expect(met).toEqual(["partner", undefined, undefined, "corner"]);
      expect(isHome(star.after)).toBe(true);
      expect(star.call.count).toBe(8);
      expect(starOn(star).call.count).toBe(5);
      expect([5, 6, 7, 8].map((count) => saying({ ...star.call, count: count as 5 | 6 | 7 | 8 /* cast: from a list of them (ADR-0071) */ }).replace(/^.*Star/, ""))).toEqual([" Once and a Quarter", " Once and a Half", " Once and Three Quarters", " Twice"]);
    }
    expect(isStarOn(SQUARED_SET, SQUARED_SET)).toBe(false);
  });
  it("waits for whoever's named, and no longer than it has to", () => {
    for (const [who] of STARS) for (const [count, partner, corner] of [[4, 0, 3], [3, 1, 0], [2, 2, 1]] as const) {
      const star = starBy(who, count);
      const plain = promenade(star.after);
      for (const [whom, quarters] of [["partner", partner], ["corner", corner]] as const) {
        const named = whenItComesTo(plain, whom);
        if (named === null) throw new Error("never");
        expect(named.picksUp).toBe(whom);
        expect(quartersTo(star.after, waitsFor(named) ?? star.after), `${who} ${String(count)} ${whom}`).toBe(quarters);
        expect(named.formation).toBe("squared-set");
        // It really is them they've come to, and he's at home with her.
        const pairs = named.steps[0]?.pairs ?? [];
        expect(pairs.every(([a, b]) => (Number(b[0]) - Number(a[0]) + 4) % 4 === (whom === "partner" ? 0 : 3))).toBe(true);
        // Made to wait, it isn't made again from somewhere else.
        expect(fromHere(star.after, [named], who)).toEqual([named]);
      }
    }
  });
  it("only turns those who are in it, no faster than they walk, and settles without moving anybody", () => {
    for (const [who, , way] of STARS) for (const s of lots) {
      const star = starBy(who);
      const next = starOn(star);
      const { left } = drawnFrom(SQUARED_SET, star, null);
      expect(left).toBe(who);
      let turn: Turn = NO_TURN;
      let beats = 0;
      while (starGone(turn, who) === null) { turn = turnsOn(turn, 0.05, star.after, who); beats += 0.05; }
      // An eighth of the way round, with getting going.
      expect(beats).toBeGreaterThan(1);
      expect(beats).toBeLessThan(2);
      const gone = starGone(turn, who) ?? NO_TURN;
      expect(Math.sign(turn.turned)).toBe(way);
      for (const d of DANCERS.keys()) {
        const mine = (d % 2 === 0) === (who === "boys");
        const [p, q] = [danceAt(s, now(star.after, who, NO_TURN), d), danceAt(s, now(star.after, who, turn), d)];
        expect(far(p, q) > 0.1).toBe(mine);
        expect(far(q, danceAt(s, now(next.after, who, gone), d))).toBeLessThan(mine ? 0.02 : 1e-6);
        expect(far(q, danceAt(s, now(star.after, who, turnsOn(turn, 0.1, star.after, who)), d))).toBeLessThan(0.12);
      }
    }
  });
  it("goes on into a Star Promenade, or back out, from wherever it is", () => {
    for (const [who] of STARS) for (const s of lots) for (const turned of [-0.7, 0, 0.4, 0.7]) {
      const star = starBy(who);
      const turn: Turn = { turned, turning: (who === "boys" ? 1 : -1) * 0.7 };
      const on = promenade(star.after);
      const drawn = drawnFrom(star.after, on, who);
      const beats = beatsOf(drawn.from, drawn.danced);
      expect(called(s, drawn.from, drawn.danced).beats).toBeCloseTo(beats);
      for (const d of DANCERS.keys()) {
        const here = danceAt(s, now(star.after, who, turn), d);
        expect(far(here, danceAt(s, now(star.after, who, turn, { call: on }), d))).toBeLessThan(0.01);
        expect(far(here, danceAt(s, now(star.after, who, turn, { out: true }), d))).toBeLessThan(0.01);
        expect(far(danceAt(s, now(star.after, who, turn, { out: true, beat: OUT }), d), danceAt(s, now(star.after, who, NO_TURN, { out: true, beat: OUT }), d))).toBeLessThan(1e-6);
        for (let b = 0; b < beats; b += 0.1) expect(far(danceAt(s, now(star.after, who, turn, { call: on, beat: b }), d), danceAt(s, now(star.after, who, turn, { call: on, beat: b + 0.1 }), d))).toBeLessThan(0.3);
      }
    }
  });
  it("is kept as the longer star, which gets them to the same place when it's danced again", () => {
    for (const [who] of STARS) {
      let star = starBy(who, 2);
      for (let n = 0; n < 5; n++) {
        star = starOn(star);
        remember([star]);
        const again = danceChain(SQUARED_SET, [star.call, { call: "star-promenade", who }]);
        const first = dance(star.after, { call: "star-promenade", who });
        for (const key of DANCERS) expect([again?.at(-1)?.after[key].x, again?.at(-1)?.after[key].y]).toEqual([first?.after[key].x, first?.after[key].y]);
      }
    }
  });
});
