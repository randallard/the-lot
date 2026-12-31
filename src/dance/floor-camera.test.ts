import { describe, expect, it } from "vitest";
import { FOV, look, LOOK_AT, seenAt, stageView } from "./floor-camera";

const phone = 919 / 1208;

describe("the view from the stage", () => {
  it("is the one in Ryan's screenshot, for the floor that was in it", () => {
    const [x, y, z] = stageView({ x: 6.443, z: 9.665 }, phone);
    expect(x).toBe(0);
    expect(Math.abs(y - 10.57)).toBeLessThan(0.3);
    expect(Math.abs(z - 22.36)).toBeLessThan(0.3);
  });
  it("sees more of the back of the floor than the front, and all of one square", () => {
    const half = { x: 3.2, z: 3.2 };
    expect(seenAt(half, -4)).toBeGreaterThan(seenAt(half, 4));
    expect(seenAt(half, 3.2)).toBeGreaterThan(3.2);
  });
  it("keeps the angle and stands farther back for a wider floor or a narrower picture", () => {
    const from = (half: number, screen: number) => { const [, y, z] = stageView({ x: half, z: half }, screen); return { up: Math.atan2(y - LOOK_AT[1], z), back: Math.hypot(y - LOOK_AT[1], z) }; };
    expect(from(8, phone).up).toBeCloseTo(from(3, phone).up, 9);
    expect(from(8, phone).back).toBeGreaterThan(from(3, phone).back);
    expect(from(3, 0.5).back).toBeGreaterThan(from(3, phone).back);
  });
  it("sees the floor a meter and a half in front of the nearest square, in a short, wide picture as in a tall one", () => {
    for (const half of [{ x: 3.3, z: 3.3 }, { x: 8, z: 3.3 }, { x: 6.443, z: 9.665 }]) for (const screen of [phone, 1.36, 2.2]) {
      const [, y, z] = stageView(half, screen);
      const down = Math.atan2(y - LOOK_AT[1], z) + (FOV * Math.PI) / 360;
      // Where the bottom of the picture meets the floor.
      expect(z - y / Math.tan(down)).toBeGreaterThan(half.z + 1.49);
    }
  });
});

describe("looking round", () => {
  const from = stageView({ x: 6.443, z: 9.665 }, phone);
  const far = (at: readonly number[]) => Math.hypot(...at.map((x, i) => x - (from[i] ?? 0)));

  it("goes with the finger: right looks left, down looks up", () => {
    // From the stage, looking along -z, left is -x.
    expect(look(from, LOOK_AT, 50, 0, 500)[0]).toBeLessThan(0);
    expect(look(from, LOOK_AT, -50, 0, 500)[0]).toBeGreaterThan(0);
    expect(look(from, LOOK_AT, 0, 50, 500)[1]).toBeGreaterThan(LOOK_AT[1]);
    expect(look(from, LOOK_AT, 0, -50, 500)[1]).toBeLessThan(LOOK_AT[1]);
  });
  it("comes back with the finger, and never looks straight up or down", () => {
    const there = look(from, LOOK_AT, 120, 60, 500);
    look(from, there, -120, -60, 500).forEach((x, i) => { expect(x).toBeCloseTo(LOOK_AT[i] ?? 0, 9); });
    for (const dy of [9000, -9000]) {
      const at = look(from, LOOK_AT, 0, dy, 500);
      expect(far(at)).toBeCloseTo(far(LOOK_AT), 9);
      expect(Math.abs(at[1] - from[1]) / far(at)).toBeLessThan(0.99);
    }
  });
});
