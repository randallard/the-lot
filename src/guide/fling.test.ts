import { expect, it } from "vitest";
import { fly, hang, still, type Body } from "./fling";

const ROOM = { w: 360, h: 700, r: 62 };
const HOME = { x: 296, y: 500 };
const at = (x: number, y: number, vx = 0, vy = 0): Body => ({ x, y, vx, vy, tilt: 0, spin: 0, squash: 0 });
const after = (b: Body, s: number, each: (b: Body) => void = () => undefined): Body => { for (let t = 0; t < s; t += 1 / 60) { b = fly(b, 1 / 60, ROOM, HOME); each(b); } return b; };

it("stays in the room however hard he's thrown, and comes to rest where he belongs, upright", () => {
  for (const [vx, vy] of [[4000, 0], [-9000, 3000], [0, -6000], [700, 700]] as const) {
    let most = 0;
    const end = after(at(180, 350, vx, vy), 8, (b) => { most = Math.max(most, b.squash); expect(b.x).toBeGreaterThanOrEqual(62); expect(b.x).toBeLessThanOrEqual(298); expect(b.y).toBeGreaterThanOrEqual(62); expect(b.y).toBeLessThanOrEqual(638); });
    expect(most).toBeLessThanOrEqual(0.32);
    expect(still({ ...end, tilt: ((end.tilt + 180) % 360 + 360) % 360 - 180 }, HOME)).toBe(true);
  }
});
it("can come in from outside when there's no edge", () => {
  let b = at(470, 350);
  for (let k = 0; k < 480; k++) b = fly(b, 1 / 60, { ...ROOM, r: null }, HOME);
  expect(Math.hypot(b.x - HOME.x, b.y - HOME.y)).toBeLessThan(1);
});
it("swings behind the finger, and hangs straight when it stops", () => {
  let b = at(100, 100);
  for (let k = 0; k < 30; k++) b = hang(b, 1 / 60, 800);
  expect(b.tilt).toBeLessThan(-20);
  for (let k = 0; k < 240; k++) b = hang(b, 1 / 60, 0);
  expect(Math.abs(b.tilt)).toBeLessThan(0.5);
});
