import * as fc from "fast-check";
import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { BAKED_TRACKS } from "./all-bakes";
import { sampleBaked } from "./baked-tracks";
import type { DialKey } from "./pose-events";

const R = Math.PI / 180;
type Values = Readonly<Record<DialKey, number>>;

/** The hand from its shoulder, in the dancer's frame (cm). */
function handOf(v: Values, d: number, side: string): readonly [number, number, number] {
  const g = (part: string, aspect: string) => v[`${String(d)}.${part}-${side}.${aspect}`] ?? Number.NaN;
  const raise = g("upper-arm", "raise") * R, toward = g("upper-arm", "toward") * R, ulen = g("upper-arm", "length");
  const pitch = g("forearm", "pitch") * R, heading = g("forearm", "heading") * R, flen = g("forearm", "length");
  return [
    Math.sin(raise) * Math.sin(toward) * ulen + Math.cos(pitch) * Math.sin(heading) * flen,
    -Math.cos(raise) * ulen + Math.sin(pitch) * flen,
    Math.sin(raise) * Math.cos(toward) * ulen + Math.cos(pitch) * Math.cos(heading) * flen,
  ];
}

describe("a baked arm between two solved samples", () => {
  it("takes the hand straight from one to the next, on every couple's bake", async () => {
    const where = fc.record({
      track: fc.constantFrom(...BAKED_TRACKS), at: fc.double({ min: 0, max: 1, noNaN: true }), u: fc.double({ min: 0, max: 1, noNaN: true }),
      d: fc.constantFrom(0, 1), side: fc.constantFrom("left", "right"),
    });
    await fc.assert(fc.property(where, ({ track, at, u, d, side }) => {
      const i = Math.min(track.keyframes.length - 2, Math.floor(at * (track.keyframes.length - 1)));
      const a = track.keyframes[i];
      const b = track.keyframes[i + 1];
      if (a === undefined || b === undefined) return;
      const p = handOf(a.values, d, side);
      const q = handOf(b.values, d, side);
      const h = handOf(sampleBaked(track, a.t + (b.t - a.t) * u), d, side);
      h.forEach((x, k) => { expect(x).toBeCloseTo((p[k] ?? 0) + ((q[k] ?? 0) - (p[k] ?? 0)) * u, 4); });
    }), { numRuns: 1000 });
  });
});

const DRAWN = ["hand", "forearm"] as const;
const turnKey = { hand: (d: number, side: string) => `${String(d)}.hand-${side}.roll`, forearm: (d: number, side: string) => `${String(d)}.forearm-${side}.turn` };
/** A hand or forearm as it's drawn: the forearm the shortest way from hanging, then the roll about it. */
function drawn(v: Values, d: number, side: string, part: (typeof DRAWN)[number]): { dir: THREE.Vector3; turn: THREE.Quaternion } {
  const g = (aspect: string) => (v[`${String(d)}.${aspect}`] ?? 0) * R;
  const pitch = g(`forearm-${side}.pitch`), heading = g(`forearm-${side}.heading`);
  const dir = new THREE.Vector3((side === "left" ? 1 : -1) * Math.cos(pitch) * Math.sin(heading), Math.sin(pitch), Math.cos(pitch) * Math.cos(heading));
  const turn = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir);
  return { dir, turn: turn.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), (v[turnKey[part](d, side)] ?? Number.NaN) * R)) };
}

describe("a baked hand and forearm", () => {
  const STEPS = 400;
  it.each(BAKED_TRACKS.map((track) => [`${track.call} ${track.pairing} ${track.sizing?.accommodation ?? ""}`, track] as const))("don't spin about the forearm: %s", (_, track) => {
    for (const d of [0, 1]) for (const side of ["left", "right"]) for (const part of DRAWN) {
      let was = drawn(sampleBaked(track, 0, [3, 10]), d, side, part);
      let worst = 0;
      for (let i = 1; i <= STEPS; i++) {
        const now = drawn(sampleBaked(track, i / STEPS, [3, 10]), d, side, part);
        const along = new THREE.Quaternion().setFromUnitVectors(was.dir, now.dir).multiply(was.turn);
        const spin = along.invert().multiply(now.turn);
        worst = Math.max(worst, Math.abs(2 * Math.atan2(spin.y * Math.sign(spin.w || 1), Math.abs(spin.w))) / R);
        was = now;
      }
      // A quarter turn eased over the call is a third of a degree a step.
      expect(worst).toBeLessThan(1);
    }
  });

  it("start and end looking as they were solved, every bake and any number of sides", () => {
    for (const track of BAKED_TRACKS) for (const n of [1, 3, 8, 10]) for (const t of [0, 1]) {
      const v = sampleBaked(track, t, [n, n]);
      for (const d of [0, 1]) for (const side of ["left", "right"]) {
        expect(Math.abs(Math.sin((v[turnKey.hand(d, side)] ?? Number.NaN) * R))).toBeLessThan(1e-6);
        expect(Math.abs(Math.sin(((v[turnKey.forearm(d, side)] ?? Number.NaN) * R * n) / 2))).toBeLessThan(1e-6);
      }
    }
  });
});
