import { expect, it } from "vitest";
import { FRAME, hearLevel, lastSaid, NO_EAR, steadiness } from "./syllables";

/** A voice that says a syllable at each of these (ms): it comes in over 40 ms, holds, and dies away, over a room that hums. */
function heard(at: readonly number[], { loud = 0.1, room = 0.004, long = 4000 } = {}): readonly number[] {
  let ear = NO_EAR;
  const out: number[] = [];
  for (let f = 0; f * FRAME < long; f++) {
    const t = f * FRAME;
    const voice = Math.max(0, ...at.map((a) => { const d = t - a + 20; return d < 0 ? 0 : d < 40 ? d / 40 : d < 120 ? 1 : Math.exp(-(d - 120) / 45); }));
    const step = hearLevel(ear, room * (1 + 0.3 * Math.sin(f * 1.7)) + loud * voice);
    ear = step.ear;
    if (step.ago !== null) out.push((f + 1 - step.ago) * FRAME);
  }
  return out;
}
it("hears each syllable where it comes in, within a tenth of a beat, whether it's quick or slow, loud or soft", () => {
  for (const loud of [0.03, 0.1, 0.4]) for (const apart of [240, 476, 700]) {
    const said = [0, 1, 2, 3].map((n) => 500 + n * apart);
    const all = heard(said, { loud });
    expect(all).toHaveLength(said.length);
    all.forEach((t, i) => { expect(Math.abs(t - (said[i] ?? 0))).toBeLessThan(45); });
  }
});
it("hears nothing in a room that only hums", () => { expect(heard([])).toEqual([]); });
it("takes what was just said, back to a gap", () => {
  const all = [100, 400, 3000, 3300, 3700, 6000];
  expect(lastSaid(all, 4000, 5000)).toEqual([3000, 3300, 3700]);
  expect(lastSaid(all, 4000, 800)).toEqual([3300, 3700]);
  expect(lastSaid(all, 50, 800)).toEqual([]);
});
it("tells steady from scattered, and how far off the beat steady is", () => {
  expect(steadiness([])).toBeNull();
  const late = steadiness([1.25, 4.22, 9.28, 12.25]);
  expect(late?.close).toBeGreaterThan(0.95);
  expect(late?.off).toBeCloseTo(0.25, 1);
  expect(steadiness([-3.05, -2, -3.98])?.off).toBeCloseTo(0, 1);
  expect(steadiness([0, 0.25, 0.5, 0.75])?.close).toBeCloseTo(0);
});
