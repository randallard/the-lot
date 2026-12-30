import { callsNow, formationOf, SQUARED_SET, type SquareSet as Placements } from "square-one";
import { describe, expect, it } from "vitest";
import { samplePair } from "./body-sample";
import { homeOf, squareOf, squarePlaces, standing } from "./square-set";

const eight = (first: number) => [0, 1, 2, 3].flatMap((c) => samplePair(first + c).shapes);
const need = <T>(x: T | null | undefined): T => { if (x === undefined || x === null) throw new Error("missing"); return x; };

describe("a square of eight", () => {
  const sets = Array.from({ length: 6 }, (_, i) => squareOf(eight(9000 + 4 * i)));

  it("stands everyone facing the middle, each belle on her partner's right", () => {
    for (const s of sets) for (const c of [0, 1, 2, 3]) {
      const [a, b] = [homeOf(s, 2 * c), homeOf(s, 2 * c + 1)];
      const mid = { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 };
      const ahead = { x: Math.sin(a.yaw), z: Math.cos(a.yaw) };
      expect(ahead.x * mid.x + ahead.z * mid.z).toBeCloseTo(-s.home, 6);
      expect(Math.cos(a.yaw - b.yaw)).toBeCloseTo(1, 6);
      // Right of someone facing `ahead` is (−ahead.z, ahead.x).
      expect((b.x - a.x) * -ahead.z + (b.z - a.z) * ahead.x).toBeGreaterThan(0.3);
    }
    // Couple 1 has their back to the caller, and 2 is on their right.
    const s = need(sets[0]);
    expect(homeOf(s, 0).z).toBeCloseTo(s.home, 6);
    expect(homeOf(s, 2).x).toBeCloseTo(s.home, 6);
  });

  it("has room for whoever they are to stand in every formation they can get to", { timeout: 30000 }, () => {
    const seen = new Map<string, Placements>([[JSON.stringify(SQUARED_SET), SQUARED_SET]]);
    // The calls reach 20,000 now. The first few thousand have every formation in them.
    for (const at of seen.values()) for (const { after } of seen.size > 4000 ? [] : callsNow(at)) { const k = JSON.stringify(after); if (!seen.has(k)) seen.set(k, after); }
    expect(seen.size).toBeGreaterThan(200);
    // Every pair in every position is a lot to `expect` one at a time, so what's wrong is gathered and expected once.
    const wrong: string[] = [];
    for (const at of seen.values()) {
      const formation = need(formationOf(at));
      for (const s of sets) {
        const spots = s.shapes.map((_, d) => standing(s, at, formation, d));
        spots.forEach((p, i) => { spots.slice(i + 1).forEach((q, k) => {
          const j = i + 1 + k;
          const apart = Math.hypot(p.x - q.x, p.z - q.z);
          // Couples at home stand as close as holding hands has them.
          if (!(apart > 0.3) || (apart < need(s.need[i]?.[j]) && !formation.includes("squar"))) wrong.push(`${String(i)} and ${String(j)} in ${formation}: ${apart.toFixed(2)} m`);
        }); });
      }
    }
    expect(wrong).toEqual([]);
  });

  it("places one to five squares, none on another", () => {
    for (const n of [1, 2, 3, 4, 5]) {
      const at = squarePlaces(n, 6);
      expect(at).toHaveLength(n);
      at.forEach((p, i) => { at.forEach((q, j) => { if (j > i) expect(Math.hypot(p.x - q.x, p.z - q.z)).toBeGreaterThan(5.9); }); });
    }
  });
});
