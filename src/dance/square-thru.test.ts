import { describe, expect, it } from "vitest";
import { lateralClearance, rigidParts } from "../services/body-shapes";
import { samplePair } from "./body-sample";
import { pullPoints } from "./pull-by";
import { FIGURE, ROUND, spotAt, squareOf, type SquareSet } from "./square-set";
import { HANDS, handTo, levelAt, SQUARE_THRU, squareThruPulls, turnOfDancer } from "./square-thru";
import { bodyOf, segSeg, type Vec } from "./whole-move";

const sets = Array.from({ length: 8 }, (_, i) => squareOf([0, 1, 2, 3].flatMap((c) => samplePair(9000 + 4 * i + c).shapes)));
const at = (s: SquareSet, d: number, beat: number) => spotAt(s, d, beat, "square-thru");
const need = <T>(x: T | null | undefined): T => { if (x === undefined || x === null) throw new Error("missing"); return x; };
const floor = (v: Vec, p: { x: number; z: number; yaw: number }): Vec => [p.x + v[0] * Math.cos(p.yaw) + v[2] * Math.sin(p.yaw), v[1], p.z + v[2] * Math.cos(p.yaw) - v[0] * Math.sin(p.yaw)];

describe("square thru four", () => {
  it("fits a figure, and starts and ends at home", () => {
    expect(SQUARE_THRU).toBeLessThanOrEqual(FIGURE);
    for (const s of sets) for (let d = 0; d < 8; d++) for (const beat of [0, FIGURE, ROUND - 0.001]) {
      const [a, b] = [at(s, d, beat), spotAt(s, d, 0)];
      expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeLessThan(0.01);
      expect(Math.cos(a.yaw - b.yaw)).toBeCloseTo(1, 3);
    }
  });

  it("goes opposite, partner, opposite, partner, passing the shoulder of the hand they give", () => {
    expect([0, 1, 2, 3].map((n) => handTo(0, n))).toEqual([5, 1, 5, 1]);
    for (const s of sets) for (let d = 0; d < 8; d++) for (let n = 0; n < HANDS; n++) {
      const beat = levelAt(n) + turnOfDancer(d) * FIGURE;
      const [p, q] = [at(s, d, beat), at(s, handTo(d, n), beat)];
      expect(Math.hypot(p.x - q.x, p.z - q.z)).toBeLessThan(1.3);
      expect(Math.sign((q.x - p.x) * Math.cos(p.yaw) - (q.z - p.z) * Math.sin(p.yaw))).toBe(n % 2 === 0 ? -1 : 1);
    }
  });

  it("ends the last hand facing their corner", () => {
    for (const s of sets) for (let d = 0; d < 8; d++) {
      const p = at(s, d, 10 + turnOfDancer(d) * FIGURE);
      const corner = spotAt(s, d % 2 === 0 ? (d + 7) % 8 : (d + 1) % 8, 0);
      const long = Math.hypot(corner.x - p.x, corner.z - p.z);
      expect(((corner.x - p.x) * Math.sin(p.yaw) + (corner.z - p.z) * Math.cos(p.yaw)) / long).toBeGreaterThan(0.75);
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

  it("holds hands in front of them both, hardly ever brushes anyone's body, and has an arm down before it's wanted again", () => {
    let [arms, brushed] = [0, 0];
    for (const s of sets) for (let d = 0; d < 8; d += 2) {
      const mine = squareThruPulls(s.squareThru, s, s.shapes, d);
      mine.forEach(({ pull }, n) => {
        const later = mine[n + 2];
        if (later) expect(later.pull.join - pull.release).toBeGreaterThan(1.3);
        const who = [d, handTo(d, n)] as const;
        const points = ([0, 1] as const).map((k) => pullPoints(pull, k, need(s.shapes[who[k]])));
        expect(pull.release).toBeLessThan(levelAt(n));
        expect(pull.stretch).toBeLessThan(1.2);
        let deepest = 0;
        for (let beat = pull.join - 0.5; beat < pull.release + 0.6; beat += 0.05) {
          const spots = s.shapes.map((_, i) => at(s, i, beat + turnOfDancer(d) * FIGURE));
          const arms = points.map((f) => f(beat));
          if (beat >= pull.join && beat <= pull.release) {
            const [a, b] = [floor(need(arms[0]).h, need(spots[who[0]])), floor(need(arms[1]).h, need(spots[who[1]]))];
            expect(Math.hypot(a[0] - b[0], a[2] - b[2])).toBeLessThan(0.07);
            for (const arm of arms) expect(need(arm).h[2]).toBeGreaterThan(0);
          }
          ([0, 1] as const).forEach((k) => {
            const arm = arms[k];
            if (!arm) return;
            const me = bodyOf(need(s.shapes[who[k]]));
            s.shapes.forEach((shape, i) => {
              if (i === who[k]) return;
              const them = bodyOf(shape);
              const spot = need(spots[i]);
              const mineAt = need(spots[who[k]]);
              deepest = Math.max(deepest, them.torso.r + me.forearmR - segSeg(floor(arm.e, mineAt), floor(arm.h, mineAt), floor(them.torso.a, spot), floor(them.torso.b, spot)));
            });
          });
        }
        arms += 1;
        if (deepest > 0.02) brushed += 1;
        expect(deepest).toBeLessThan(0.15);
      });
    }
    expect(brushed / arms).toBeLessThan(0.05);
  });
});
