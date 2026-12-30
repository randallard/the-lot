import { dance, DANCERS, formationOf, legalNow, SQUARED_SET, toAllemande, type Danced, type SquareCall, type SquareSet as Placements } from "square-one";
import { describe, expect, it } from "vitest";
import { danceChain } from "../chains/saved-chains";
import { samplePair } from "./body-sample";
import { beatsOf } from "./called";
import { danceAt, type Clock } from "./party";
import { allStanding, squareOf } from "./square-set";
import { targetsFrom } from "./towards";
import { A_QUARTER, arriving, aQuarterOn, asPicked, asTheyCame, fromHere, isSameStar, NO_TURN, settled, starsLeft, startsAt, starWay, turnsOn, type Turn } from "./star-turns";

const lots = Array.from({ length: 4 }, (_, i) => squareOf([0, 1, 2, 3].flatMap((c) => samplePair(8800 + 4 * i + c).shapes)));
const all = (call: SquareCall["call"], more: Partial<SquareCall> = {}): SquareCall => ({ call, who: "all", ...more });
const danced = (at: Placements, call: SquareCall): Danced => { const d = dance(at, call); if (d === null) throw new Error(call.call); return d; };
const THARS = ["allemande-thar", "wrong-way-thar"] as const;
const thar = (which: (typeof THARS)[number]) => danced(SQUARED_SET, all(which)).after;
const now = (stand: Placements, call: Danced | null, beat: number, turn: Turn): Pick<Clock, "stand" | "call" | "beat" | "turned" | "turning"> => ({ stand, call, beat, ...turn });
/** Waiting for so many beats, a sixtieth of a second at a time or so. */
const waited = (from: Placements, beats: number) => {
  let [stand, turn, on] = [from, NO_TURN, 0];
  for (let b = 0; b < beats - 1e-9; b += 0.03) { turn = turnsOn(turn, 0.03, stand); const next = settled(stand, turn); if (next !== null) { ({ stand, turn } = next); on++; } }
  return { stand, turn, on };
};

describe("a thar's star, while they wait", () => {
  it("backs up a quarter in so many beats, the boys backwards, and stops where there's no star", () => {
    for (const which of THARS) {
      const at = thar(which);
      expect(starWay(at)).toBe(which === "allemande-thar" ? 1 : -1);
      const { on } = waited(at, 4 * A_QUARTER + 1);
      expect(on).toBe(4);
      for (const s of lots) for (const d of DANCERS.keys()) {
        const [p, q] = [0.2, 0.25].map((turned) => danceAt(s, now(at, null, 0, { turned: turned * starWay(at), turning: 0.3 }), d));
        if (p === undefined || q === undefined) throw new Error("nobody there");
        const ahead = (q.x - p.x) * Math.sin(p.yaw) + (q.z - p.z) * Math.cos(p.yaw);
        // The boys have their backs to the way it goes.
        expect(Math.sign(ahead)).toBe(d % 2 === 0 ? -1 : 1);
      }
    }
    expect(turnsOn(NO_TURN, 1, SQUARED_SET)).toEqual(NO_TURN);
  });
  it("stands them in the nearest quarter, without moving anybody, and round to the very same set", () => {
    for (const which of THARS) for (const s of lots) {
      const at = thar(which);
      const turn: Turn = { turned: starWay(at) * 0.8, turning: starWay(at) * 0.39 };
      const next = settled(at, turn);
      if (next === null) throw new Error("not settled");
      for (const d of DANCERS.keys()) {
        const [p, q] = [danceAt(s, now(at, null, 0, turn), d), danceAt(s, now(next.stand, null, 0, next.turn), d)];
        expect(Math.hypot(p.x - q.x, p.z - q.z)).toBeLessThan(1e-6);
        expect(Math.cos(p.yaw - q.yaw)).toBeCloseTo(1);
      }
      expect(settled(at, { ...turn, turned: 0.7 * starWay(at) })).toBeNull();
      expect(aQuarterOn(aQuarterOn(aQuarterOn(aQuarterOn(at))))).toBe(at);
      expect([isSameStar(at, next.stand), isSameStar(at, SQUARED_SET)]).toEqual([true, false]);
    }
  });
  it("goes on into any call from wherever it's got to: from where they are, no faster than they can walk, to where they should be", { timeout: 60000 }, () => {
    const walks = (["promenade", "wrong-way-promenade", "single-file-promenade"] as const).map((call) => danced(SQUARED_SET, all(call, { into: "walking" })).after);
    const going: { readonly which: string; readonly at: Placements }[] = [...THARS.map((which) => ({ which, at: thar(which) })), ...walks.map((at) => ({ which: formationOf(at) ?? "", at })), { which: "clockwise", at: danced(walks[2] ?? SQUARED_SET, all("backtrack")).after },
      ...walks.slice(0, 2).flatMap((at) => (["boys", "girls"] as const).map((who) => ({ which: `${who} back`, at: danced(at, { call: "backtrack", who }).after })))];
    for (const { which, at } of going) for (const wait of [0.5, 1.5, 2.4, 2.6, 3.5, 5]) {
      const { stand, turn } = waited(at, wait);
      for (const call of legalNow(stand)) for (const s of lots) {
        const beats = beatsOf(stand, call);
        for (const d of DANCERS.keys()) {
          const name = `${which} ${call.call.call} after ${String(wait)}`;
          const [p, q] = [danceAt(s, now(stand, null, 0, turn), d), danceAt(s, now(stand, call, 0, turn), d)];
          expect(Math.hypot(p.x - q.x, p.z - q.z), name).toBeLessThan(0.01);
          const [r, end] = [danceAt(s, now(stand, call, beats, turn), d), danceAt(s, now(stand, call, beats, NO_TURN), d)];
          expect(Math.hypot(r.x - end.x, r.z - end.z), name).toBeLessThan(1e-6);
          for (let b = 0; b < beats; b += 0.1) { const [u, v] = [danceAt(s, now(stand, call, b, turn), d), danceAt(s, now(stand, call, b + 0.1, turn), d)]; expect(Math.hypot(u.x - v.x, u.z - v.z), name).toBeLessThan(0.3); }
        }
      }
    }
  });
  it("doesn't break step from a promenade that's told to keep walking, and goes round no faster outside than they can walk", () => {
    for (const call of ["promenade", "wrong-way-promenade", "single-file-promenade"] as const) for (const s of lots) {
      const d = danced(SQUARED_SET, all(call, { into: "walking" }));
      const beats = beatsOf(SQUARED_SET, d);
      const turn = arriving(d.call, d.after);
      for (const k of DANCERS.keys()) {
        const far = (p: { x: number; z: number }, q: { x: number; z: number }) => Math.hypot(p.x - q.x, p.z - q.z);
        const last = far(danceAt(s, now(SQUARED_SET, d, beats - 0.1, NO_TURN), k), danceAt(s, now(SQUARED_SET, d, beats, NO_TURN), k));
        const next = turnsOn(turn, 0.1, d.after);
        const then = far(danceAt(s, now(d.after, null, 0, turn), k), danceAt(s, now(d.after, null, 0, next), k));
        expect(Math.abs(last - then), call).toBeLessThan(0.03);
        expect(then).toBeLessThan(0.12);
      }
    }
  });
  it("takes no more floor for a promenade or two circles than couples at home do, so there's as much between one square and the next", () => {
    const walks = (["promenade", "wrong-way-promenade", "single-file-promenade"] as const).map((call) => danced(SQUARED_SET, all(call, { into: "walking" })).after);
    const far = (s: (typeof lots)[number], at: Placements) => Math.max(...allStanding(s, at).map(({ x, z }) => Math.hypot(x, z)));
    for (const s of lots) for (const at of [...walks, ...walks.slice(0, 2).flatMap((from) => (["boys", "girls"] as const).map((who) => danced(from, { call: "backtrack", who }).after))]) expect(far(s, at)).toBeLessThanOrEqual(far(s, SQUARED_SET));
  });
  it("has two circles go opposite ways, standing in the nearest eighth, and not the same as they were from one to the next", () => {
    const two = danced(danced(SQUARED_SET, all("promenade", { into: "walking" })).after, { call: "backtrack", who: "girls" }).after;
    const { on } = waited(two, A_QUARTER + 0.6);
    expect(on).toBe(2);
    for (const s of lots) for (const d of DANCERS.keys()) {
      const [p, q] = [0.1, 0.15].map((turned) => danceAt(s, now(two, null, 0, { turned, turning: 0.3 }), d));
      if (p === undefined || q === undefined) throw new Error("nobody there");
      // Everybody's going forward, the boys counterclockwise.
      expect((q.x - p.x) * Math.sin(p.yaw) + (q.z - p.z) * Math.cos(p.yaw)).toBeGreaterThan(0.03);
      expect(Math.sign(Math.atan2(q.x, q.z) - Math.atan2(p.x, p.z)) * (Math.abs(Math.atan2(q.x, q.z) - Math.atan2(p.x, p.z)) > 3 ? -1 : 1)).toBe(d % 2 === 0 ? 1 : -1);
      const next = settled(two, { turned: 0.5, turning: 0.3 });
      if (next === null) throw new Error("not settled");
      const [u, v] = [danceAt(s, now(two, null, 0, { turned: 0.5, turning: 0.3 }), d), danceAt(s, now(next.stand, null, 0, next.turn), d)];
      expect(Math.hypot(u.x - v.x, u.z - v.z)).toBeLessThan(1e-6);
    }
    expect(asTheyCame(aQuarterOn(two))).toBe(aQuarterOn(two));
    let at = two;
    for (let i = 0; i < 8; i++) at = aQuarterOn(at);
    expect(at).toBe(two);
  });
  it("comes out the same when it's danced again, however long they waited", () => {
    for (const which of THARS) for (const wait of [1, 5, 9, 14, 17]) {
      const { stand, on } = waited(thar(which), wait);
      const then = danced(stand, all("shoot-the-star"));
      const kept = all("shoot-the-star", on % 4 === 0 ? {} : { on: (on % 4) as 1 | 2 | 3 });
      const again = danceChain(SQUARED_SET, [all(which), kept])?.at(-1);
      for (const key of DANCERS) expect([again?.after[key].x, again?.after[key].y]).toEqual([then.after[key].x, then.after[key].y]);
    }
  });
  it("waits for the star to get as far as a call danced again wants it, and starts from there", () => {
    const at = thar("allemande-thar");
    const next = all("shoot-the-star", { on: 2 });
    expect([starsLeft(NO_TURN, at, next), starsLeft(NO_TURN, at, all("shoot-the-star")), starsLeft(NO_TURN, SQUARED_SET, next)]).toEqual([2 * A_QUARTER, 0, 0]);
    let turn: Turn = NO_TURN;
    let beats = 0;
    while (starsLeft(turn, at, next) > 0.05) { turn = turnsOn(turn, 0.05, at); beats += 0.05; }
    // Half a beat longer than two quarters, for getting going.
    expect(beats).toBeCloseTo(2 * A_QUARTER + 0.5, 0);
    const from = startsAt(at, next, turn);
    expect(from.stand).toEqual(aQuarterOn(aQuarterOn(at)));
    expect(Math.abs(from.turn.turned)).toBeLessThan(0.05);
  });
  it("takes calls picked just before the star got to the next quarter from where it is now", () => {
    const at = thar("allemande-thar");
    const picked = [danced(at, all("slip-the-clutch"))];
    picked.push(danced(picked[0]?.after ?? at, all("allemande-left")));
    expect(fromHere(at, picked)).toBe(picked);
    const now = fromHere(aQuarterOn(at), picked);
    expect(now.map(({ call }) => call.call)).toEqual(["slip-the-clutch", "allemande-left"]);
    expect(now.at(-1)?.after["1b"]).not.toEqual(picked.at(-1)?.after["1b"]);
    expect(fromHere(SQUARED_SET, picked)).toBe(picked);
  });
  it("is as far from an Allemande Left, with the same sets nearer to one, wherever its star is", { timeout: 30_000 }, () => {
    const near = (at: Placements) => [toAllemande(at)?.length, targetsFrom(at).map(({ facts, left, finish }) => [...facts, left, finish].join())];
    for (const which of THARS) {
      const at = thar(which);
      let on = at;
      for (let n = 0; n < 4; n++) { expect(asTheyCame(on)).toBe(at); expect(near(on)).toEqual(near(at)); on = aQuarterOn(on); }
    }
  });
  it("knows a call that was worked out again for the one that was picked", () => {
    const at = thar("allemande-thar");
    const picked = [danced(at, all("slip-the-clutch"))];
    expect(fromHere(aQuarterOn(at), picked).map(asPicked)).toEqual(picked);
    expect(picked.map(asPicked)).toEqual(picked);
  });
});
