import { describe, expect, it } from "vitest";
import { lateralClearance, rigidParts } from "../services/body-shapes";
import { arrival, eveningAt, LAPSE } from "./arrival";
import { samplePair } from "./body-sample";
import { DOOR, doorOf, floorOf, setOut } from "./floor-plan";
import { squareOf } from "./square-set";
import { gathering } from "./squaring-up";
import { STEP, walkAt } from "./walking";

const evening = (count: number, first: number, watching = first + 500) => {
  const sets = Array.from({ length: count }, (_, s) => squareOf([0, 1, 2, 3].flatMap((c) => samplePair(first + 4 * s + c).shapes)));
  const floor = floorOf(sets, setOut(count), 3.8);
  const watchers = Array.from({ length: 2 + count }, (_, i) => samplePair(watching + i).shapes[0]);
  const crowd = gathering(floor, watchers, first);
  return { floor, watchers, crowd, come: arrival(floor, watchers, crowd, first) };
};
const evenings = ([[1, 9000], [1, 9100], [2, 9200], [3, 9300], [5, 9500]] as const).map(([n, first]) => evening(n, first));

describe("the arrival", () => {
  it("ends with everyone standing exactly where squaring up starts", () => {
    for (const { crowd, come } of evenings) {
      expect(come.stuck).toBe(0);
      come.walks.forEach((w, i) => {
        const [a, b] = [walkAt(w, come.long), crowd.spots[i]];
        if (b === undefined) throw new Error("no place");
        expect(a.x).toBeCloseTo(b.x, 6);
        expect(a.z).toBeCloseTo(b.z, 6);
        expect(Math.cos(a.yaw - b.yaw)).toBeCloseTo(1, 6);
        expect(a.speed).toBeLessThan(0.5);
      });
    }
  });

  // Someone squeezing between two who'd stopped to talk took a minute and a half longer than everyone else.
  it("finds another way round people who've stopped", () => {
    expect(evening(4, 11160, 31160).come.long).toBeLessThan(160);
  });

  // Two groups 2 cm too close at a corner, so the last one in could never stand in their place.
  it("gives everyone a place they can stand in", () => {
    expect(evening(5, 21180, 41180).come.stuck).toBe(0);
  });

  // Boxed in by a group the first time it's drawn.
  it("draws again when somebody gets stuck", () => {
    const { come } = evening(2, 36720, 56720);
    expect(come.stuck).toBe(0);
    expect(come.long).toBeLessThan(130);
  });

  it("starts empty, brings everyone in by the door, and couples together", () => {
    for (const { floor, come } of evenings) {
      const door = doorOf(floor);
      expect(Math.min(...come.enters)).toBeGreaterThan(0.4);
      come.walks.forEach((w, i) => {
        for (let t = come.enters[i] ?? 0; t < come.long; t += STEP) {
          const p = walkAt(w, t);
          if (p.z < door.z + 0.2) expect(Math.abs(p.x - door.x)).toBeLessThan(DOOR.wide / 2);
        }
      });
      for (let i = 0; i < 8 * floor.sets.length; i += 2) expect(Math.abs((come.enters[i] ?? 0) - (come.enters[i + 1] ?? 0))).toBeLessThan(5);
    }
  });

  it("never walks anyone through anyone", () => {
    for (const { floor, watchers, come } of evenings) {
      const parts = [...floor.sets.flatMap((s) => s.shapes), ...watchers].map((b) => rigidParts(b));
      const touch = parts.map((a) => parts.map((b) => lateralClearance(a, b)));
      let least = Infinity;
      for (let t = 0; t <= come.long; t += STEP) {
        const here = come.walks.flatMap((w, i) => (t >= (come.enters[i] ?? 0) ? [{ i, p: walkAt(w, t) }] : []));
        here.forEach(({ i, p }, k) => { for (const { i: j, p: q } of here.slice(k + 1)) least = Math.min(least, Math.hypot(p.x - q.x, p.z - q.z) - (touch[i]?.[j] ?? 0)); });
      }
      expect(least).toBeGreaterThan(0);
    }
  });

  it("has some stop by another group first", () => {
    // Standing still for a while, twice.
    const stops = evenings.flatMap(({ come }) => come.walks.map((w) => {
      let n = 0;
      let still = 0;
      w.at.forEach((p, k) => {
        const was = w.at[k - 1];
        still = was !== undefined && p[3] > 0 && p[3] === was[3] ? still + STEP : 0;
        if (Math.abs(still - 5) < STEP / 2) n += 1;
      });
      return n;
    }));
    expect(stops.filter((n) => n > 1).length / stops.length).toBeGreaterThan(0.1);
  });

  it("goes by fast, never backwards, and slows to real time", () => {
    for (const long of [76, 160]) {
      expect(eveningAt(0, long).at).toBe(0);
      expect(eveningAt(LAPSE, long)).toEqual({ at: long, rate: 1 });
      let was = 0;
      for (let t = 0.05; t <= LAPSE; t += 0.05) {
        const { at, rate } = eveningAt(t, long);
        expect(at).toBeGreaterThan(was);
        expect((at - was) / 0.05).toBeLessThan(rate + 0.3);
        was = at;
      }
      expect(eveningAt(LAPSE - 0.001, long).at).toBeCloseTo(long, 2);
    }
  });
});
