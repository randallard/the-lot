import { describe, expect, it } from "vitest";
import { armMetrics } from "./arm-pose";
import { samplePair } from "./body-sample";
import { holding } from "./in-twos";
import type { Spot } from "./square-set";
import { armPoints, bodyOf, fromDials, segSeg, type Vec } from "./whole-move";

const pairs = Array.from({ length: 60 }, (_, i) => samplePair(7000 + i).shapes);

describe("two hands held", () => {
  it.each([["in a wave, right hands", true, Math.PI, [1, 1]], ["as a couple, inside hands", false, 0, [1, 0]]] as const)("%s: they meet, and miss both bodies near enough", (_, up, turned, sides) => {
    const deep: number[] = [];
    for (const [a, b] of pairs) {
      // Him with her on his right, 0.9 m apart. His right is −x when he faces +z.
      const at: readonly [Spot, Spot] = [{ x: 0.45, z: 0, yaw: 0 }, { x: -0.45, z: 0, yaw: turned }];
      const dials = holding([a, b], sides, up, () => at, 1, 2);
      const arms = ([0, 1] as const).map((who) => {
        const [shape, spot] = [who === 0 ? a : b, at[who]];
        const body = bodyOf(shape);
        const p = armPoints(body, sides[who], fromDials(dials[who](1.5, 0), 0, body).arms[sides[who]]);
        const floor = (v: Vec): Vec => [spot.x + v[0] * Math.cos(spot.yaw) + v[2] * Math.sin(spot.yaw), v[1] + armMetrics(shape).rigOriginY, spot.z + v[2] * Math.cos(spot.yaw) - v[0] * Math.sin(spot.yaw)];
        return { e: floor(p.e), h: floor(p.h), head: floor(body.head.c), headR: body.head.r, r: body.forearmR };
      });
      const [m, n] = arms;
      if (m === undefined || n === undefined) throw new Error("two arms");
      expect(Math.hypot(m.h[0] - n.h[0], m.h[1] - n.h[1], m.h[2] - n.h[2])).toBeLessThan(0.2);
      for (const x of [m, n]) for (const y of [m, n]) deep.push(y.headR + x.r - segSeg(x.e, x.h, y.head, y.head));
      expect(dials[0](0.2, 0)).toEqual({});
      expect(dials[1](2.8, 0)).toEqual({});
    }
    expect(Math.max(...deep)).toBeLessThan(0.1);
  });
});
