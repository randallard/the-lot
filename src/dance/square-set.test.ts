import { describe, expect, it } from "vitest";
import { lateralClearance, rigidParts } from "../services/body-shapes";
import { samplePair } from "./body-sample";
import { callAt, CALL, danceOf, FIGURE, pairOf, ROUND, spotAt, squareOf, squarePlaces, WALK_IN } from "./square-set";

const eight = (first: number) => [0, 1, 2, 3].flatMap((c) => samplePair(first + c).shapes);

describe("a square of eight", () => {
  const sets = Array.from({ length: 6 }, (_, i) => squareOf(eight(9000 + 4 * i)));

  it("pairs everyone with the dancer opposite, once each", () => {
    expect([0, 1, 2, 3].flatMap((k) => pairOf(k)).sort((a, b) => a - b)).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
    for (const k of [0, 1, 2, 3]) {
      const [beau, belle] = pairOf(k);
      expect(danceOf(beau)).toEqual({ pair: k, belle: false });
      expect(danceOf(belle)).toEqual({ pair: k, belle: true });
    }
  });

  it("stands everyone facing the middle, each belle on her partner's right", () => {
    for (const s of sets) for (const c of [0, 1, 2, 3]) {
      const a = spotAt(s, 2 * c, 0);
      const b = spotAt(s, 2 * c + 1, 0);
      const mid = { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 };
      const ahead = { x: Math.sin(a.yaw), z: Math.cos(a.yaw) };
      expect(ahead.x * mid.x + ahead.z * mid.z).toBeCloseTo(-s.home, 6);
      expect(Math.cos(a.yaw - b.yaw)).toBeCloseTo(1, 6);
      // Right of someone facing `ahead` is (−ahead.z, ahead.x).
      expect((b.x - a.x) * -ahead.z + (b.z - a.z) * ahead.x).toBeGreaterThan(0.3);
    }
  });

  it("keeps bodies apart all the way round, whoever they are", () => {
    for (const s of sets) {
      const parts = s.shapes.map((b) => rigidParts(b));
      for (let beat = 0; beat < ROUND; beat += 0.1) {
        const at = s.shapes.map((_, i) => spotAt(s, i, beat));
        at.forEach((p, i) => { at.forEach((q, j) => {
          const [a, b] = [parts[i], parts[j]];
          // The pair in the call pass under their own arch, which is the engine's and the solve's to keep clear.
          if (j <= i || a === undefined || b === undefined || danceOf(i).pair === danceOf(j).pair) return;
          expect(Math.hypot(p.x - q.x, p.z - q.z), `${String(i)} and ${String(j)} at ${beat.toFixed(1)}`).toBeGreaterThan(lateralClearance(a, b));
        }); });
      }
    }
  });

  it("never jumps: nobody moves more than 40 cm, or turns more than 60°, in a tenth of a beat", () => {
    for (const s of sets) for (let i = 0; i < 8; i++) for (let beat = 0; beat < ROUND; beat += 0.1) {
      const a = spotAt(s, i, beat);
      const b = spotAt(s, i, beat + 0.1);
      expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeLessThan(0.4);
      expect(Math.cos(a.yaw - b.yaw)).toBeGreaterThan(0.5);
    }
  });

  it("dances the heads and then the sides, and holds still between", () => {
    expect(callAt(0, WALK_IN)).toBe(0);
    expect(callAt(2, WALK_IN + CALL)).toBe(1);
    expect(callAt(1, FIGURE + WALK_IN)).toBe(0);
    for (const s of sets) for (let i = 0; i < 8; i++) expect(spotAt(s, i, FIGURE)).toEqual(spotAt(s, i, FIGURE - 1));
  });

  it("places one to five squares, none on another", () => {
    for (const n of [1, 2, 3, 4, 5]) {
      const at = squarePlaces(n, 6);
      expect(at).toHaveLength(n);
      at.forEach((p, i) => { at.forEach((q, j) => { if (j > i) expect(Math.hypot(p.x - q.x, p.z - q.z)).toBeGreaterThan(5.9); }); });
    }
  });
});
