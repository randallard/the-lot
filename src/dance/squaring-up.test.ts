import { describe, expect, it } from "vitest";
import { lateralClearance, rigidParts } from "../services/body-shapes";
import { rng, samplePair } from "./body-sample";
import { fade, fidget, idleDials, STILL, stride, wave, WAVE } from "./idle";
import { spotAt, squareOf, squarePlaces } from "./square-set";
import { squaringUp, STEP, walkAt, watcherGroups, wavesOf } from "./squaring-up";

const evening = (count: number, first: number, watching = first + 500) => {
  const sets = Array.from({ length: count }, (_, s) => squareOf([0, 1, 2, 3].flatMap((c) => samplePair(first + 4 * s + c).shapes)));
  const apart = 2 * Math.max(...sets.map((s) => s.home + Math.max(...s.shapes.map((b) => b.body.radius)))) + 0.8;
  const places = squarePlaces(count, apart);
  const watchers = Array.from({ length: 2 + count }, (_, i) => samplePair(watching + i).shapes[0]);
  return { sets, places, up: squaringUp({ sets, places, apart }, watchers, first) };
};

describe("squaring up", () => {
  const nights = [[1, 9000], [1, 9100], [2, 9200], [3, 9300], [4, 9400], [5, 9000], [5, 9500]] as const;
  const evenings = nights.map(([n, first]) => evening(n, first));

  it("gets everyone home by themselves, in good time", () => {
    for (const { up } of evenings) {
      expect(up.stuck).toBe(0);
      expect(up.done).toBeLessThan(35);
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
      const end = walkAt(walk, up.done + 1);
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
      for (let t = 0; t <= up.done; t += STEP) {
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
      expect(settled).toBeGreaterThanOrEqual(up.done);
      expect(settled).toBeLessThan(up.done + 5);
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
