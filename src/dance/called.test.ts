import { callsNow, dance, formationOf, isHome, SQUARED_SET, type Danced, type SquareCall, type SquareSet as Placements } from "square-one";
import { describe, expect, it } from "vitest";
import { lateralClearance, rigidParts } from "../services/body-shapes";
import { samplePair } from "./body-sample";
import { beatsOf, called, drawn, saying, STAR, type Called } from "./called";
import { homeOf, squareOf, standing, type SquareSet } from "./square-set";

const need = <T>(x: T | null | undefined): T => { if (x === undefined || x === null) throw new Error("missing"); return x; };
const sets = Array.from({ length: 6 }, (_, i) => squareOf([0, 1, 2, 3].flatMap((c) => samplePair(9000 + 4 * i + c).shapes)));

interface Step { readonly s: SquareSet; readonly from: Placements; readonly d: Danced; readonly c: Called; readonly name: string }
const one = (s: SquareSet, from: Placements, d: Danced): Step => ({ s, from, d, c: called(s, from, d), name: `${saying(d.call)} from ${formationOf(from) ?? ""}` });
/** Calls picked out of whatever fits, one after another, a different way for each square. */
const evenings: readonly (readonly Step[])[] = sets.map((s, q) => {
  let from = SQUARED_SET;
  let r = 31 * q + 7;
  return Array.from({ length: 30 }, () => {
    const can = callsNow(from).filter((d) => drawn(d.call));
    r = (r * 1103515245 + 12345) % 2147483648;
    const step = one(s, from, need(can[Math.floor(r / 65536) % can.length]));
    from = step.d.after;
    return step;
  });
});
const run = (s: SquareSet, ...calls: readonly SquareCall[]): readonly Step[] => {
  let from = SQUARED_SET;
  return calls.map((call) => { const step = one(s, from, need(dance(from, call))); from = step.d.after; return step; });
};
const FULL: readonly SquareCall[] = [{ call: "square-thru", who: "heads" }, { call: "allemande-left", who: "all" }, { call: "right-and-left-grand", who: "all" }, { call: "promenade", who: "all" }];

describe("any call after any other", () => {
  it("starts each call where the last one left them, and ends where square-one says", () => {
    for (const steps of evenings) for (const { s, from, d, c, name } of steps) for (let i = 0; i < 8; i++) {
      expect(c.beats).toBeCloseTo(beatsOf(from, d), 9);
      for (const [beat, at, formation] of [[0, from, need(formationOf(from))], [c.beats, d.after, d.formation]] as const) {
        const [p, q] = [c.spot(i, beat), standing(s, at, formation, i)];
        expect(Math.hypot(p.x - q.x, p.z - q.z), `${name}, dancer ${String(i)} at ${String(beat)}`).toBeLessThan(1e-6);
        expect(Math.cos(p.yaw - q.yaw), `${name}, dancer ${String(i)} at ${String(beat)}`).toBeCloseTo(1, 6);
      }
    }
  });

  it("never walks anyone through anyone", () => {
    for (const steps of evenings) for (const { s, from, d, c, name } of steps) {
      const parts = s.shapes.map((b) => rigidParts(b));
      const away = (i: number, j: number, beat: number) => { const [p, q] = [c.spot(i, beat), c.spot(j, beat)]; return Math.hypot(p.x - q.x, p.z - q.z); };
      for (let i = 0; i < 8; i++) for (let j = i + 1; j < 8; j++) {
        // Two in a Star Thru go under their own arch, which is the solve's to keep clear.
        if (c.stars.some(({ pair }) => pair.includes(i) && pair.includes(j))) continue;
        const room = Math.min(lateralClearance(need(parts[i]), need(parts[j])), away(i, j, 0), away(i, j, c.beats)) - 0.01;
        for (let beat = 0; beat < c.beats; beat += 0.2) expect(away(i, j, beat), `${name}, ${String(i)} and ${String(j)} at ${beat.toFixed(1)}`).toBeGreaterThan(room);
      }
      expect([from, d]).toBeDefined();
    }
  });

  it("never jumps: nobody moves more than 40 cm, or turns more than 30°, in a tenth of a beat", () => {
    for (const steps of evenings) for (const { c, name } of steps) for (let i = 0; i < 8; i++) for (let beat = 0; beat < c.beats; beat += 0.1) {
      const [a, b] = [c.spot(i, beat), c.spot(i, beat + 0.1)];
      expect(Math.hypot(a.x - b.x, a.z - b.z), name).toBeLessThan(0.4);
      expect(Math.cos(a.yaw - b.yaw), name).toBeGreaterThan(Math.cos(Math.PI / 6));
    }
  });

  it("has every hand down by the end of a call and not up before the next, and nobody's arm stretched far", () => {
    for (const steps of evenings) for (const { c, name } of steps) {
      for (const { pull } of c.pulls) {
        expect(pull.stretch, name).toBeLessThan(1.5);
        expect(pull.join - 0.6, name).toBeGreaterThan(-0.01);
        expect(pull.release + 0.7, name).toBeLessThan(c.beats + 0.01);
      }
      c.uses.forEach((uses) => { for (const u of uses) for (const beat of [0, c.beats]) for (const [key, v] of Object.entries(u.dials(beat, 0))) if (key.endsWith(".raise")) expect(Math.abs(v), `${name} at ${String(beat)}`).toBeLessThan(3); });
      for (const { from } of c.stars) expect(from + STAR).toBeLessThan(c.beats);
    }
  });

  it("dances Heads Square Thru 4, Allemande Left, Grand, Promenade, and that's everybody home", () => {
    for (const s of sets) {
      const steps = run(s, ...FULL);
      const last = need(steps.at(-1));
      expect(isHome(last.d.after)).toBe(true);
      for (let i = 0; i < 8; i++) { const [p, q] = [last.c.spot(i, last.c.beats), homeOf(s, i)]; expect(Math.hypot(p.x - q.x, p.z - q.z)).toBeLessThan(1e-6); }
      // Near CALLERLAB's 10, 8 and 10; and 8 round to home, with two more to get together.
      expect(steps.map(({ c }) => c.beats)).toEqual([10, 8, 10, 10]);
    }
  });

  it("turns an allemande with the corner on the left", () => {
    for (const s of sets) {
      const c = need(run(s, ...FULL.slice(0, 2))[1]).c;
      for (const [beau, corner] of [[0, 7], [2, 1], [4, 3], [6, 5]] as const) for (let beat = 1.5; beat < 6.3; beat += 0.25) for (const [me, you] of [[beau, corner], [corner, beau]] as const) {
        const [p, q] = [c.spot(me, beat), c.spot(you, beat)];
        expect(((q.x - p.x) * Math.cos(p.yaw) - (q.z - p.z) * Math.sin(p.yaw)) / Math.hypot(q.x - p.x, q.z - p.z)).toBeGreaterThan(0.99);
      }
    }
  });

  it("promenades him on the inside, side by side", () => {
    for (const s of sets) {
      const c = need(run(s, ...FULL)[3]).c;
      for (const b of [0, 2, 4, 6]) for (let beat = 2; beat < c.beats - 2.6; beat += 0.25) {
        const [p, q] = [c.spot(b, beat), c.spot(b + 1, beat)];
        expect(Math.hypot(p.x, p.z)).toBeLessThan(Math.hypot(q.x, q.z));
        expect(Math.cos(p.yaw - q.yaw)).toBeCloseTo(1, 6);
      }
    }
  });

  it("says a call the way a caller does", () => {
    expect(FULL.map(saying)).toEqual(["Heads Square Thru 4", "Allemande Left", "Right and Left Grand", "Promenade Home"]);
    expect(saying({ call: "pass-thru", who: "centers" })).toBe("Centers Pass Thru");
  });
});
