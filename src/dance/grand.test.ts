import { describe, expect, it } from "vitest";
import { lateralClearance, rigidParts } from "../services/body-shapes";
import { samplePair } from "./body-sample";
import { GRAND, grandPulls, HANDS, handTo, levelAt, pullsOf } from "./grand";
import { pullArm, pullPoints } from "./pull-by";
import { ROUND, spotAt, squareOf, type SquareSet } from "./square-set";
import { bodyOf, segSeg, type Vec } from "./whole-move";

const sets = Array.from({ length: 8 }, (_, i) => squareOf([0, 1, 2, 3].flatMap((c) => samplePair(9000 + 4 * i + c).shapes)));
const at = (s: SquareSet, d: number, beat: number) => spotAt(s, d, beat, "grand");
const need = <T>(x: T | null | undefined): T => { if (x === undefined || x === null) throw new Error("missing"); return x; };

describe("a right and left grand, all the way round", () => {
  it("starts and ends at home, where a Star Thru does, and fits the round", () => {
    expect(GRAND).toBeLessThanOrEqual(ROUND);
    for (const s of sets) for (let d = 0; d < 8; d++) for (const beat of [0, GRAND, ROUND - 0.01]) {
      const [a, b] = [at(s, d, beat), spotAt(s, d, 0)];
      expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeLessThan(1e-6);
      expect(Math.cos(a.yaw - b.yaw)).toBeCloseTo(1, 6);
    }
  });

  it("gives a hand to partner, then to each in turn, passing that shoulder", () => {
    for (let d = 0; d < 8; d++) for (let n = 0; n < HANDS; n++) expect(handTo(handTo(d, n), n)).toBe(d);
    expect([0, 1, 2, 3, 4].map((n) => handTo(0, n))).toEqual([1, 3, 5, 7, 1]);
    for (const s of sets) for (let d = 0; d < 8; d++) for (let n = 0; n < HANDS; n++) {
      const [p, q] = [at(s, d, levelAt(n)), at(s, handTo(d, n), levelAt(n))];
      // Level, near enough to give a hand, and on the right side: left of someone facing `yaw` is (cos, −sin).
      expect(Math.hypot(p.x - q.x, p.z - q.z)).toBeLessThan(1.3);
      const left = (q.x - p.x) * Math.cos(p.yaw) - (q.z - p.z) * Math.sin(p.yaw);
      expect(Math.sign(left)).toBe(n % 2 === 0 ? -1 : 1);
    }
  });

  it("never walks anyone through anyone, or jumps", () => {
    for (const s of sets) {
      const parts = s.shapes.map((b) => rigidParts(b));
      for (let beat = 0; beat < ROUND; beat += 0.1) {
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
});

describe("a pull by, for any two", () => {
  const floor = (v: Vec, p: { x: number; z: number; yaw: number }): Vec => [p.x + v[0] * Math.cos(p.yaw) + v[2] * Math.sin(p.yaw), v[1], p.z + v[2] * Math.cos(p.yaw) - v[0] * Math.sin(p.yaw)];

  it("holds hands in front of them both, lets go before they're level, and puts no arm in the other", () => {
    for (const s of sets) grandPulls(s.grand, s, s.shapes).forEach((row, c) => { row.forEach((pull, n) => {
      const who = [2 * c, handTo(2 * c, n)] as const;
      const bodies = who.map((d) => bodyOf(need(s.shapes[d])));
      const points = ([0, 1] as const).map((k) => pullPoints(pull, k, need(s.shapes[who[k]])));
      expect(pull.release).toBeLessThan(levelAt(n));
      expect(pull.release - pull.join).toBeGreaterThan(0.29);
      expect(pull.stretch).toBeLessThan(1.5);
      for (let beat = pull.join - 0.5; beat < pull.release + 0.6; beat += 0.05) {
        const spots = who.map((d) => at(s, d, beat));
        const arms = points.map((f) => f(beat));
        const onFloor = (k: 0 | 1, v: Vec) => floor(v, need(spots[k]));
        if (beat >= pull.join && beat <= pull.release) {
          const [a, b] = [onFloor(0, need(arms[0]).h), onFloor(1, need(arms[1]).h)];
          expect(Math.hypot(a[0] - b[0], a[2] - b[2])).toBeLessThan(0.07);
          for (const arm of arms) expect(need(arm).h[2]).toBeGreaterThan(0);
        }
        ([0, 1] as const).forEach((k) => {
          const arm = arms[k];
          if (!arm) return;
          const [me, them] = [need(bodies[k]), need(bodies[1 - k])];
          const other = k === 0 ? 1 : 0;
          expect(them.torso.r + me.forearmR - segSeg(onFloor(k, arm.e), onFloor(k, arm.h), onFloor(other, them.torso.a), onFloor(other, them.torso.b))).toBeLessThan(0.02);
        });
      }
    }); });
  });

  it("never jumps, and one arm is down before it's wanted again", () => {
    for (const s of sets) {
      const pulls = grandPulls(s.grand, s, s.shapes);
      for (let d = 0; d < 8; d++) {
        const mine = pullsOf(pulls, d);
        mine.forEach(({ pull }, n) => { const later = mine[n + 2]; if (later) expect(later.pull.join - pull.release).toBeGreaterThan(1.3); });
        for (const { pull, who } of mine) {
          const f = pullPoints(pull, who, need(s.shapes[d]));
          for (let beat = pull.join - 1; beat < pull.release + 1; beat += 0.02) {
            const [a, b] = [f(beat), f(beat + 0.02)];
            if (a && b) expect(Math.hypot(a.h[0] - b.h[0], a.h[1] - b.h[1], a.h[2] - b.h[2])).toBeLessThan(0.13);
          }
          expect(pullArm(pull, who, need(s.shapes[d]))(pull.release + 1, 0)).toEqual({});
        }
      }
    }
  });
});
