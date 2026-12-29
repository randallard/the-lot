import { describe, expect, it } from "vitest";
import { lateralClearance, rigidParts } from "../services/body-shapes";
import { rng, samplePair } from "./body-sample";
import { seenAt } from "./floor-camera";
import { HUG_SKEW } from "./greeting";
import { fade, fidget, idleDials, STILL, stride, wave, WAVE } from "./idle";
import { floorOf, setOut } from "./floor-plan";
import { spotAt, squareOf } from "./square-set";
import { halfFloor, squaringUp, watcherGroups, wavesOf } from "./squaring-up";
import { STEP, walkAt } from "./walking";

const evening = (count: number, first: number, watching = first + 500) => {
  const sets = Array.from({ length: count }, (_, s) => squareOf([0, 1, 2, 3].flatMap((c) => samplePair(first + 4 * s + c).shapes)));
  const floor = floorOf(sets, setOut(count), 0.8);
  const watchers = Array.from({ length: 2 + count }, (_, i) => samplePair(watching + i).shapes[0]);
  return { sets, floor, places: floor.places, up: squaringUp(floor, watchers, first) };
};

describe("squaring up", () => {
  const nights = [[1, 9000], [1, 9100], [2, 9200], [3, 9300], [4, 9400], [5, 9000], [5, 9500]] as const;
  const evenings = nights.map(([n, first]) => evening(n, first));

  it("gets everyone home by themselves, in good time", () => {
    for (const { up } of evenings) {
      expect(up.stuck).toBe(0);
      expect(up.done).toBeLessThan(35);
      expect(up.over).toBeLessThan(80);
    }
  });

  // Two dancers waiting for each other forever: 6 of 120 evenings before they learned to step aside, these among them.
  it("gets past a standoff", () => {
    for (const [n, first] of [[4, 9060], [3, 9440], [2, 10720]] as const) expect(evening(n, first, 20000 + first).up.stuck).toBe(0);
  });

  it("ends each walk exactly where the square stands them", () => {
    for (const { sets, places, up } of evenings) sets.forEach((s, k) => { s.shapes.forEach((_, i) => {
      const walk = up.walks[8 * k + i];
      const place = places[k];
      if (walk === undefined || place === undefined) throw new Error("no walk");
      const end = walkAt(walk, up.over + 1);
      const home = spotAt(s, i, 0);
      expect(end.x).toBeCloseTo(home.x + place.x, 3);
      expect(end.z).toBeCloseTo(home.z + place.z, 3);
      expect(Math.cos(end.yaw - home.yaw)).toBeCloseTo(1, 3);
    }); });
  });

  it("never walks anyone through anyone, watchers included", () => {
    for (const { sets, up } of evenings) {
      const parts = [...sets.flatMap((s) => s.shapes), ...up.watchers].map((b) => rigidParts(b));
      const touch = parts.map((a) => parts.map((b) => lateralClearance(a, b)));
      let least = Infinity;
      for (let t = 0; t <= up.over; t += STEP) {
        const at = up.walks.map((w) => walkAt(w, t));
        at.forEach((p, i) => { for (let j = i + 1; j < at.length; j++) { const q = at[j]; if (q !== undefined) least = Math.min(least, Math.hypot(p.x - q.x, p.z - q.z) - (touch[i]?.[j] ?? 0)); } });
      }
      expect(least).toBeGreaterThan(0);
    }
  });

  it("leaves the watchers at the edge, and is the same walk every time", () => {
    for (const { sets, up } of evenings) for (const w of up.walks.slice(8 * sets.length)) expect(walkAt(w, 20)).toEqual(walkAt(w, 0));
    expect(evening(2, 9200).up).toEqual(evenings[2]?.up);
  });
});

describe("saying hello", () => {
  const evenings = [[1, 9000], [2, 9200], [5, 9000], [5, 9500], [5, 9700]].map(([n, first]) => evening(n ?? 1, first ?? 0));
  const all = evenings.flatMap(({ up }) => up.greetings);

  it("is one person going round in each square, to both of a couple or neither", () => {
    expect(new Set(all.map((g) => g.kind)).size).toBe(2);
    for (const { sets, up } of evenings) for (let q = 0; q < sets.length; q++) {
      const here = up.greetings.filter((g) => Math.floor(g.a / 8) === q);
      expect(new Set(here.map((g) => g.a)).size).toBeLessThanOrEqual(1);
      const met = here.map((g) => g.b);
      expect(new Set(met).size).toBe(met.length);
      for (const g of here) {
        expect(Math.floor(g.b / 8)).toBe(q);
        expect(Math.floor(g.a / 2)).not.toBe(Math.floor(g.b / 2));
        expect(met).toContain(g.b % 2 === 0 ? g.b + 1 : g.b - 1);
      }
      // A couple at a time: the two of a couple come one after the other.
      for (let k = 0; k < met.length; k += 2) expect(Math.floor((met[k] ?? 0) / 2)).toBe(Math.floor((met[k + 1] ?? 0) / 2));
    }
  });

  it("gets all the way round most squares, and chats with the couples it greets", () => {
    let whole = 0;
    let squares = 0;
    for (const { sets, up } of evenings) for (let q = 0; q < sets.length; q++) {
      squares += 1;
      if (up.talks.filter((t) => t.who.some((i) => Math.floor(i / 8) === q)).length === 3) whole += 1;
    }
    expect(whole / squares).toBeGreaterThan(0.4);
  });

  it("happens standing where the pose was worked out for, turned to each other", () => {
    for (const { up } of evenings) for (const g of up.greetings) {
      const skew = g.kind === "hug" ? HUG_SKEW : 0;
      const [wa, wb] = [up.walks[g.a], up.walks[g.b]];
      if (wa === undefined || wb === undefined) throw new Error("no walk");
      for (const t of [g.from, g.from + g.lasts / 2, g.from + g.lasts - 0.15]) {
        const p = walkAt(wa, t);
        const q = walkAt(wb, t);
        expect(Math.hypot(p.x - q.x, p.z - q.z)).toBeCloseTo(g.pose.apart, 3);
        const line = Math.atan2(q.x - p.x, q.z - p.z);
        expect(Math.cos(p.yaw + skew - line)).toBeCloseTo(1, 3);
        expect(Math.cos(q.yaw + skew - line)).toBeCloseTo(-1, 3);
      }
    }
  });
});

describe("the groups by the wall", () => {
  it("are mostly along the right-hand one, and never by the stage", () => {
    let right = 0;
    let all = 0;
    for (const [n, first] of [[1, 9000], [2, 9200], [3, 9300], [4, 9400], [5, 9500]] as const) {
      const { floor, up } = evening(n, first);
      const half = halfFloor(floor);
      for (const w of up.walks) {
        const p = walkAt(w, 0);
        expect(p.z).toBeLessThan(half.z);
        all += 1;
        if (p.x > 0) right += 1;
      }
    }
    expect(right / all).toBeGreaterThan(0.65);
  });

  it("stand where an upright phone sees them from the stage, clear of each other", () => {
    for (const [n, first] of [[1, 9000], [1, 9100], [2, 9200], [3, 9300], [4, 9400]] as const) {
      const { floor, up } = evening(n, first);
      const half = halfFloor(floor);
      const at = up.walks.map((w) => walkAt(w, 0));
      at.forEach((p, i) => {
        // The far side of a big group may be half out of it.
        expect(Math.abs(p.x)).toBeLessThan(seenAt(half, p.z) + 0.3);
        for (let j = 0; j < i; j++) { const o = at[j]; if (o !== undefined) expect(Math.hypot(p.x - o.x, p.z - o.z)).toBeGreaterThan(up.room[i]?.[j] ?? 0); }
      });
    }
  });
});

describe("the watchers", () => {
  it("stand in twos and threes, and only rarely alone", () => {
    const r = rng(7);
    let nights = 0;
    let alone = 0;
    for (let k = 0; k < 400; k++) for (const count of [2, 3, 4, 5, 6, 7]) {
      const groups = watcherGroups(count, r);
      expect(groups.reduce((a, b) => a + b, 0)).toBe(count);
      expect(Math.max(...groups)).toBeLessThanOrEqual(3);
      const ones = groups.filter((n) => n === 1).length;
      expect(ones).toBeLessThanOrEqual(1);
      nights += 1;
      alone += ones;
    }
    expect(alone).toBeGreaterThan(0);
    expect(alone / nights).toBeLessThan(0.15);
  });
});

describe("waving across the square", () => {
  it("has some wave and some not, never before all four are home, and is over before the call", () => {
    const all = [9000, 9040, 9080].flatMap((first) => {
      const { up } = evening(5, first);
      const { waves, settled } = wavesOf(up, 5);
      expect(settled).toBeGreaterThanOrEqual(up.over);
      expect(settled).toBeLessThan(up.over + 5);
      waves.forEach((at, i) => {
        if (at === undefined) return;
        const across = 8 * Math.floor(i / 8) + ((i + 4) % 8);
        expect(waves[across]).toBeDefined();
        for (const k of [i, across]) expect(at).toBeGreaterThan(up.walks[k]?.home ?? Infinity);
        expect(at + WAVE).toBeLessThanOrEqual(settled);
      });
      return waves;
    });
    expect(all.some((w) => w === undefined)).toBe(true);
    expect(all.some((w) => w !== undefined)).toBe(true);
  });
});

describe("standing about", () => {
  it("waves from whatever they were doing and back to it", () => {
    const f = fidget(3, 4);
    expect(wave(0, f)).toEqual(f);
    expect(wave(WAVE, f)).toEqual(f);
    expect(wave(WAVE / 2, f).arms[1].raise).toBeGreaterThan(80);
  });
  it("fades to standing still, and an arm doesn't swing on someone who has stopped", () => {
    expect(idleDials(fade(fidget(3, 4), 0), 0)).toEqual(idleDials(STILL, 0));
    expect(stride(1.3, 0).arms[0].raise).toBe(0);
  });
});
