import { dance, DANCERS, SQUARED_SET, type SquareCall } from "square-one";
import { expect, it } from "vitest";
import { samplePair } from "./body-sample";
import { called } from "./called";
import { BACK, between, fallsBack, neededFor, THREE_STEPS, UP, WAIT, waitedOn } from "./fall-back";
import { offersFrom } from "./offers";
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
  const still = { coming: null, lines: true, rest: WAIT } as const;
  expect(waitedOn(0, 0.1, { ...still, rest: WAIT / 2 }).apart).toBe(0);
  expect(waitedOn(0, 0.1, { ...still, lines: false }).apart).toBe(0);
  let [apart, beats] = [0, 0];
  while (apart < 1) { ({ apart } = waitedOn(apart, 0.25, still)); beats += 0.25; }
  expect(beats).toBeCloseTo(BACK);
  const all = waitedOn(1, UP + 0.05, { ...still, coming: 0 });
  expect(all.apart).toBe(0);
  expect(all.over).toBeCloseTo(0.05);
  // Part way back, they're up sooner; and already up, there's nothing to wait for.
  expect(waitedOn(0.5, UP / 2, { ...still, coming: 0 }).over).toBeCloseTo(0);
  expect(waitedOn(0, 0.1, { ...still, coming: 0 })).toEqual({ apart: 0, over: null });
  // To go up to the middle and back, they fall back first, without waiting to.
  expect(waitedOn(0, BACK + 0.05, { ...still, rest: 0, coming: 1 }).apart).toBe(1);
  expect(waitedOn(1, 0.1, { ...still, coming: 1 })).toEqual({ apart: 1, over: null });
});
it("starts and ends Up to the Middle and Back with the lines right back, and meets in the middle of it", () => {
  const forward = offersFrom(lines).find((d) => d.call.call === "forward-and-back" && d.call.who === "all");
  const pass = offersFrom(lines).find((d) => d.call.call === "pass-thru" && d.call.who === "all");
  if (forward === undefined || pass === undefined) throw new Error("not offered");
  expect([neededFor(lines, forward), neededFor(lines, pass), neededFor(SQUARED_SET, forward)]).toEqual([1, 0, 0]);
  const s = squareOf([0, 1, 2, 3].flatMap((c) => samplePair(9000 + c).shapes));
  const { beats } = called(s, lines, forward);
  DANCERS.forEach((_, d) => {
    const back = danceAt(s, { stand: lines, call: null, beat: 0, apart: 1 }, d);
    const off = (beat: number) => { const p = danceAt(s, { stand: lines, call: forward, beat }, d); return Math.hypot(p.x - back.x, p.z - back.z); };
    expect(off(0)).toBeLessThan(0.01);
    expect(off(beats)).toBeLessThan(0.01);
    expect(off(beats / 2)).toBeCloseTo(THREE_STEPS, 1);
  });
  // Straight after another call they fall back for it, and come up for the next.
  expect(between(lines, 0, [forward, pass])).toBe(BACK + UP);
  expect(between(lines, 1, [forward])).toBe(0);
  expect(between(lines, 0, [pass])).toBe(0);
});
