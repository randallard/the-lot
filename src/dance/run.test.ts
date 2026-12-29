import { describe, expect, it } from "vitest";
import { lateralClearance, rigidParts } from "../services/body-shapes";
import { turnPoints } from "./arm-turn";
import { samplePair } from "./body-sample";
import { ALLEMANDE, cornerFor, JOIN, RELEASE, RUN, sayingAt, THEN_GRAND } from "./run";
import { LENGTHS, spotAt, squareOf, type SquareSet } from "./square-set";
import { squareThruPulls, turnOfDancer } from "./square-thru";
import { grandPulls, OUT, pullsOf } from "./grand";
import { bodyOf, segSeg, type Vec } from "./whole-move";

const sets = Array.from({ length: 8 }, (_, i) => squareOf([0, 1, 2, 3].flatMap((c) => samplePair(9000 + 4 * i + c).shapes)));
const at = (s: SquareSet, d: number, beat: number) => spotAt(s, d, beat, "run");
const need = <T>(x: T | null | undefined): T => { if (x === undefined || x === null) throw new Error("missing"); return x; };
const floor = (v: Vec, p: { x: number; z: number; yaw: number }): Vec => [p.x + v[0] * Math.cos(p.yaw) + v[2] * Math.sin(p.yaw), v[1], p.z + v[2] * Math.cos(p.yaw) - v[0] * Math.sin(p.yaw)];
const facing = (p: { x: number; z: number; yaw: number }, q: { x: number; z: number }) => ((q.x - p.x) * Math.sin(p.yaw) + (q.z - p.z) * Math.cos(p.yaw)) / Math.hypot(q.x - p.x, q.z - p.z);

describe("square thru, allemande left, right and left grand", () => {
  it("starts and ends each run at home", () => {
    for (const s of sets) for (let d = 0; d < 8; d++) for (const beat of [0, RUN - 0.01, RUN, 2 * RUN - 0.01]) {
      const [a, b] = [at(s, d, beat), spotAt(s, d, 0)];
      expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeLessThan(0.01);
      expect(Math.cos(a.yaw - b.yaw)).toBeCloseTo(1, 3);
    }
  });

  it("faces everyone their corner for the allemande, and their partner after it", () => {
    for (let d = 0; d < 8; d++) expect(cornerFor(cornerFor(d))).toBe(d);
    for (const s of sets) for (const run of [0, RUN]) for (let d = 0; d < 8; d++) {
      expect(facing(at(s, d, run + ALLEMANDE), at(s, cornerFor(d), run + ALLEMANDE))).toBeGreaterThan(0.75);
      const partner = d % 2 === 0 ? d + 1 : d - 1;
      // Just as the Grand has them when it sets off: weaving, so their partner's ahead of them (within 60°) but not straight ahead.
      const [p, own] = [at(s, d, run + THEN_GRAND - 1e-6), spotAt(s, d, OUT, "grand")];
      expect(Math.hypot(p.x - own.x, p.z - own.z)).toBeLessThan(1e-3);
      expect(Math.cos(p.yaw - own.yaw)).toBeCloseTo(1, 6);
      expect(facing(own, spotAt(s, partner, OUT, "grand"))).toBeGreaterThan(0.5);
    }
  });

  it("turns with the corner on their left, all the way through the hold", () => {
    for (const s of sets) for (let d = 0; d < 8; d++) for (let beat = JOIN; beat < RELEASE; beat += 0.25) {
      const [p, q] = [at(s, d, beat), at(s, cornerFor(d), beat)];
      expect(((q.x - p.x) * Math.cos(p.yaw) - (q.z - p.z) * Math.sin(p.yaw)) / Math.hypot(q.x - p.x, q.z - p.z)).toBeGreaterThan(0.99);
    }
  });

  it("never walks anyone through anyone, or jumps, from one call to the next", () => {
    for (const s of sets) {
      const parts = s.shapes.map((b) => rigidParts(b));
      for (let beat = 0; beat < LENGTHS.run.round; beat += 0.1) {
        const now = s.shapes.map((_, d) => at(s, d, beat));
        now.forEach((p, i) => {
          const then = at(s, i, beat + 0.1);
          expect(Math.hypot(p.x - then.x, p.z - then.z)).toBeLessThan(0.25);
          expect(Math.cos(p.yaw - then.yaw)).toBeGreaterThan(0.9);
          now.forEach((q, j) => { if (j > i) expect(Math.hypot(p.x - q.x, p.z - q.z)).toBeGreaterThan(lateralClearance(need(parts[i]), need(parts[j])) - 1e-6); });
        });
      }
    }
  });

  it("holds forearms with each hand on the other's arm, and no arm in anyone", () => {
    for (const s of sets) s.run.turns.forEach((turn, c) => {
      const who = [2 * c, cornerFor(2 * c)] as const;
      const points = turn.halves.map((h) => turnPoints(h, JOIN, RELEASE));
      expect(turn.stretch).toBeLessThan(1.5);
      for (const run of [0, RUN]) for (let beat = JOIN - 0.8; beat < RELEASE + 0.6; beat += 0.1) {
        const spots = s.shapes.map((_, i) => at(s, i, run + beat));
        const arms = points.map((f, k) => { const p = f(beat); const spot = need(spots[need(who[k])]); return p && { e: floor(p.e, spot), h: floor(p.h, spot) }; });
        arms.forEach((arm, k) => {
          if (!arm) return;
          const me = bodyOf(need(s.shapes[need(who[k])]));
          const other = need(arms[1 - k]);
          const them = bodyOf(need(s.shapes[need(who[1 - k])]));
          if (beat >= JOIN && beat <= RELEASE) expect(segSeg(arm.h, arm.h, other.e, other.h)).toBeLessThan(me.handR + them.forearmR + 0.06);
          s.shapes.forEach((shape, i) => {
            if (i === who[k]) return;
            const [b, spot] = [bodyOf(shape), need(spots[i])];
            expect(b.torso.r + me.forearmR - segSeg(arm.e, arm.h, floor(b.torso.a, spot), floor(b.torso.b, spot))).toBeLessThan(0.01);
            expect(b.head.r + me.forearmR - segSeg(arm.e, arm.h, floor(b.head.c, spot), floor(b.head.c, spot))).toBeLessThan(0.01);
          });
        });
      }
    });
  });

  it("has the left arm down between a pull by and the forearm hold", () => {
    for (const s of sets) {
      const grand = grandPulls(s.grand, s, s.shapes);
      for (let d = 0; d < 8; d++) {
        const last = need(squareThruPulls(s.squareThru, s, s.shapes, d)[3]).pull;
        expect(last.side).toBe(0);
        expect(last.release + 0.7).toBeLessThanOrEqual(JOIN - 0.9);
        const second = need(pullsOf(grand, d)[1]).pull;
        expect(RELEASE + 0.7).toBeLessThan(second.join - 0.6 + THEN_GRAND - OUT);
        expect([0, 1]).toContain(turnOfDancer(d));
      }
    }
  });

  it("says each call as it comes", () => {
    expect([0, 9.9, 10, 18, RUN, RUN + 12].map(sayingAt)).toEqual(["Heads Square Thru Four", "Heads Square Thru Four", "Allemande Left", "Right and Left Grand", "Sides Square Thru Four", "Allemande Left"]);
  });
});
