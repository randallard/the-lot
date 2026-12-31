import { expect, it } from "vitest";
import { drowns, howTimed, onMusic, saysTime, saysTimes, timeOf, type CallTime } from "./call-times";

const t = (more: Partial<CallTime> = {}): CallTime => ({ by: "voice", ahead: 3, least: 1.5, most: 3.5, waiting: 1, ...more });
it("goes by the stars' rule, and says how far out it was", () => {
  expect([howTimed(t()), saysTime(t())]).toEqual(["on", null]);
  expect([howTimed(t({ ahead: 0.4 })), saysTime(t({ ahead: 0.4 }))]).toEqual(["late", "Started 1 beat too late."]);
  expect(saysTime(t({ ahead: -3.2, waiting: 0 }))).toBe("They’d stood 3 beats when you started.");
  expect([howTimed(t({ ahead: 6 })), saysTime(t({ ahead: 6 }))]).toEqual(["early", "Given 3 beats too soon."]);
});
it("has nothing for a call nobody timed", () => {
  expect(timeOf("button", null)).toBeNull();
  expect(saysTimes([null, null])).toEqual([]);
});
it("adds up the dance", () => {
  expect(saysTimes([null, t(), t()])).toEqual(["All 2 were in time."]);
  expect(saysTimes([t(), t({ ahead: 0 }), t({ ahead: 1 }), t({ ahead: 9 })])).toEqual(["1 of 4 in time, 2 late, 1 too soon. Start a little sooner."]);
});
it("says whether the first words are on the beat, steady but off it, or neither, and won't guess from a few", () => {
  const says = (firsts: readonly number[]) => onMusic(firsts.map((b) => t({ said: [b, b + 0.5] })))?.says;
  expect(onMusic([t()])).toBeNull();
  expect(says([-3, -2])).toMatch(/^Too few/);
  expect(says([-3.05, -2, -3.97, -2.08, -4.02])).toBe("Your first words are on the beat.");
  expect(says([-2.72, -1.75, -3.78, -2.7, -3.74])).toMatch(/a quarter of a beat behind it/);
  expect(says([-3.25, -2.3, -4.22, -2.27, -4.25])).toMatch(/a quarter of a beat ahead of it/);
  expect(says([-3, -2.3, -4.6, -2.15, -4.8])).toBe("Your first words don’t keep to the beat yet.");
});
it("won't say anything about the beat when it's the music the microphone hears", () => {
  expect(drowns([1, 2.02, 3, 4.5, 5, 5.98, 7])).toBe(true);
  expect(drowns([1.1, 2.4, 3.8, 4.3, 5.6, 6.9, 7.2])).toBe(false);
  expect(drowns([1, 2])).toBe(false);
  expect(saysTimes([t({ drowned: true }), t({ drowned: true }), t({ said: [-3] })])[1]).toMatch(/hears the music/);
});
