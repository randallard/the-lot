import { describe, expect, it } from "vitest";
import { samplePair } from "./body-sample";
import { agreed, armTo, coupleGets, handshake, hug, HUG, hugAt, hugDials, offers, SHAKE, shakeAt, shakeDials, styleOf } from "./greeting";
import { armPoints, toFloor, type Vec } from "./whole-move";

const R = Math.PI / 180;
const pairs = Array.from({ length: 300 }, (_, k) => samplePair(9000 + k).shapes);
const armOf = (v: Record<string, number>) => {
  const g = (k: string) => { const x = v[`0.${k}`]; if (x === undefined) throw new Error(k); return x; };
  return { raise: g("upper-arm-right.raise") * R, toward: g("upper-arm-right.toward") * R, ulen: g("upper-arm-right.length") / 100, pitch: g("forearm-right.pitch") * R, heading: g("forearm-right.heading") * R, flen: g("forearm-right.length") / 100 };
};
const gap = (p: Vec, q: Vec) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);

describe("who does what", () => {
  it("is never more than either of them likes", () => {
    expect(agreed("hug", "shake")).toBe("shake");
    expect(agreed("shake", "hug")).toBe("shake");
    expect(agreed("none", "hug")).toBe("none");
    expect(agreed("hug", "hug")).toBe("hug");
  });
  it("follows Ryan's etiquette: a beau shakes with a beau and hugs a belle, a belle hugs both, and either may just shake", () => {
    expect([offers("beau", "beau", false), offers("beau", "belle", false)]).toEqual(["shake", "hug"]);
    expect([offers("belle", "beau", false), offers("belle", "belle", false)]).toEqual(["hug", "hug"]);
    for (const goer of ["beau", "belle"] as const) expect([offers(goer, "beau", true), offers(goer, "belle", true)]).toEqual(["shake", "shake"]);
  });
  it("never greets one of a couple and not the other", () => {
    const styles = ["none", "shake", "hug"] as const;
    for (const goer of ["beau", "belle"] as const) for (const shaker of [true, false]) for (const x of styles) for (const y of styles) {
      const [a, b] = coupleGets(goer, shaker, [x, y]);
      expect(a === "none").toBe(b === "none");
      expect(styles.indexOf(a)).toBeLessThanOrEqual(styles.indexOf(x));
      expect(styles.indexOf(b)).toBeLessThanOrEqual(styles.indexOf(y));
    }
  });
  it("has some of each", () => {
    expect(new Set(Array.from({ length: 50 }, (_, i) => styleOf(i / 50))).size).toBe(3);
  });
});

describe("a handshake", () => {
  it("has the hands together all through the shake, whoever they are", () => {
    for (const [a, b] of pairs) {
      const h = handshake(a, b);
      const thick = a.hand.open.radius * a.hand.open.flattenZ + b.hand.open.radius * b.hand.open.flattenZ;
      for (let t = 0.45; t <= SHAKE - 0.45; t += 0.1) {
        const pa = toFloor(armPoints(h.a.body, 1, armOf(shakeDials(h.a, t, 0))).h, { x: 0, z: 0, yaw: 0, arms: [armOf(shakeDials(h.a, t, 0)), armOf(shakeDials(h.a, t, 0))] });
        const pb = toFloor(armPoints(h.b.body, 1, armOf(shakeDials(h.b, t, 0))).h, { x: 0, z: h.apart, yaw: Math.PI, arms: [armOf(shakeDials(h.b, t, 0)), armOf(shakeDials(h.b, t, 0))] });
        expect(gap(pa, pb)).toBeCloseTo(thick, 3);
      }
    }
  });

  it("starts and ends with the arm hanging, and never jumps", () => {
    expect(shakeAt(0)).toBe(0);
    expect(shakeAt(SHAKE)).toBe(0);
    expect(shakeDials(handshake(...(pairs[0] ?? samplePair(0).shapes)).a, 0, 0)).toEqual({});
    for (const [a, b] of pairs.slice(0, 60)) {
      const { a: half } = handshake(a, b);
      const s = half.body.shoulder[1];
      let was: Vec = [s[0], s[1] - half.body.upper0 - half.body.fore0, s[2]];
      let elbow: Vec = [s[0], s[1] - half.body.upper0, s[2]];
      for (let t = 0.02; t < SHAKE; t += 0.02) {
        const p = armPoints(half.body, 1, armOf(shakeDials(half, t, 0)));
        expect(gap(p.h, was)).toBeLessThan(0.12);
        expect(gap(p.e, elbow)).toBeLessThan(0.15);
        was = p.h;
        elbow = p.e;
      }
    }
  });

  it("stretches no arm that can already reach, and most pairs need none to speak of", () => {
    const stretch = pairs.map(([a, b]) => handshake(a, b).stretch);
    expect(stretch.filter((x) => x <= 2).length / stretch.length).toBeGreaterThan(0.85);
    // The most Ryan has passed by eye on a Star Thru.
    expect(Math.max(...stretch)).toBeLessThan(3.2);
    const { body, hand } = handshake(...(pairs[1] ?? samplePair(1).shapes)).a;
    const near = armTo(body, [body.shoulder[1][0], body.shoulder[1][1] - 0.7 * (body.upper0 + body.fore0), hand[2] * 0.1]);
    expect(near.ulen).toBeCloseTo(body.upper0 * 100, 6);
    expect(near.flen).toBeCloseTo(body.fore0 * 100, 6);
  });
});

describe("a hug", () => {
  it("brings two bodies close without their touching, and keeps arms out of them near enough", () => {
    const hugs = pairs.map(([a, b]) => hug(a, b));
    const clips = hugs.map((h) => h.clip).sort((x, y) => x - y);
    expect(clips[150]).toBeLessThan(0.04);
    expect(Math.max(...clips)).toBeLessThan(0.2);
    expect(Math.max(...hugs.map((h) => h.stretch))).toBeLessThan(3.3);
  });
  it("starts and ends with both arms hanging, and never jumps", () => {
    expect([hugAt(0), hugAt(HUG)]).toEqual([0, 0]);
    for (const [a, b] of pairs.slice(0, 80)) {
      const { a: half } = hug(a, b);
      for (const side of [0, 1] as const) {
        const s = half.body.shoulder[side];
        const name = side === 0 ? "left" : "right";
        let was: Vec = [s[0], s[1] - half.body.upper0 - half.body.fore0, s[2]];
        for (let t = 0.02; t < HUG; t += 0.02) {
          const v = hugDials(half, t, 0);
          const g = (k: string) => { const x = v[`0.${k}`]; if (x === undefined) throw new Error(k); return x; };
          const { h } = armPoints(half.body, side, { raise: g(`upper-arm-${name}.raise`) * R, toward: g(`upper-arm-${name}.toward`) * R, ulen: g(`upper-arm-${name}.length`) / 100, pitch: g(`forearm-${name}.pitch`) * R, heading: g(`forearm-${name}.heading`) * R, flen: g(`forearm-${name}.length`) / 100 });
          expect(gap(h, was)).toBeLessThan(0.15);
          was = h;
        }
      }
    }
  });
});
