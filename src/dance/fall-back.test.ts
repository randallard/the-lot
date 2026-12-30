import { dance, DANCERS, SQUARED_SET, type SquareCall } from "square-one";
import { expect, it } from "vitest";
import { samplePair } from "./body-sample";
import { BACK, fallsBack, THREE_STEPS, UP, WAIT, waitedOn } from "./fall-back";
import { danceAt } from "./party";
import { squareOf } from "./square-set";

const at = (calls: readonly SquareCall[]) => calls.reduce((set, call) => { const d = dance(set, call); if (d === null) throw new Error(call.call); return d.after; }, SQUARED_SET);
const lines = at([{ call: "lead-right", who: "heads" }, { call: "circle-to-a-line", who: "all" }]);

it("leaves each line three steps to the middle, straight back from where they were, and inside where couples stand at home", () => {
  expect(fallsBack(lines)).toBe(true);
  expect(fallsBack(SQUARED_SET)).toBe(false);
  for (let i = 0; i < 6; i++) {
    const s = squareOf([0, 1, 2, 3].flatMap((c) => samplePair(9000 + 4 * i + c).shapes));
    const spots = (apart: number) => DANCERS.map((_, d) => danceAt(s, { stand: lines, call: null, beat: 0, apart }, d));
    const [up, back] = [spots(0), spots(1)];
    up.forEach((p, d) => { const q = back[d]; if (q === undefined) throw new Error("nobody"); expect(Math.hypot(p.x - q.x, p.z - q.z)).toBeCloseTo(THREE_STEPS); expect(q.yaw).toBe(p.yaw); });
    const deep = Math.min(...back.map((p) => Math.abs(p.x * Math.sin(p.yaw) + p.z * Math.cos(p.yaw))));
    // Up, there's as much room as there ever was.
    expect(deep).toBeCloseTo(s.near + THREE_STEPS);
    expect(deep).toBeLessThan(s.home);
  }
});
it("waits a beat, falls back, and comes up on time when there's a call", () => {
  const still = { coming: false, lines: true, rest: WAIT };
  expect(waitedOn(0, 0.1, { ...still, rest: WAIT / 2 }).apart).toBe(0);
  expect(waitedOn(0, 0.1, { ...still, lines: false }).apart).toBe(0);
  let [apart, beats] = [0, 0];
  while (apart < 1) { ({ apart } = waitedOn(apart, 0.25, still)); beats += 0.25; }
  expect(beats).toBeCloseTo(BACK);
  const all = waitedOn(1, UP + 0.05, { ...still, coming: true });
  expect(all.apart).toBe(0);
  expect(all.over).toBeCloseTo(0.05);
  // Part way back, they're up sooner; and already up, there's nothing to wait for.
  expect(waitedOn(0.5, UP / 2, { ...still, coming: true }).over).toBeCloseTo(0);
  expect(waitedOn(0, 0.1, { ...still, coming: true })).toEqual({ apart: 0, over: null });
});
