/**
 * 🧪 **Under an arm** (2026-12-29, exploratory): two hands joined and lifted over somebody's head while they go beneath, for Box the Gnat and
 * Dive Thru. Worked out directly for any bodies. Arms are drawn longer to get there, as a Star Thru's are, and the elbow goes up
 * beside the head and not through it.
 */
import type { CharacterBodyShape } from "../services/body-shapes";
import { armMetrics, gripHeight } from "./arm-pose";
import { placedArm } from "./greeting";
import { swung, toFloor, toOwn, UP, type Middle } from "./in-twos";
import type { Spot } from "./square-set";
import { armPoints, bodyOf, fromDials, segSeg, wornBody, type Vec } from "./whole-move";

const ease = (u: number) => { const t = Math.min(1, Math.max(0, u)); return t * t * (3 - 2 * t); };
const mix = (a: number, b: number, u: number) => a + (b - a) * u;
const blend = (p: Vec, q: Vec, u: number): Vec => [mix(p[0], q[0], u), mix(p[1], q[1], u), mix(p[2], q[2], u)];
/** Air between a lifted hand and the top of a head (m). */
const OVER = 0.14;

/** How high off the floor the top of this head is (m). */
export function topOf(shape: CharacterBodyShape): number {
  const { head } = bodyOf(shape);
  return armMetrics(shape).rigOriginY + head.c[1] + head.r;
}

/** When the hands are taken, when they're all the way up, when they start down, and when they're let go (beats). */
export interface Lift { readonly take: number; readonly up: number; readonly down: number; readonly leave: number }
type Dials = (beat: number, d: number) => Record<string, number>;

/** How much taller each of two is, at each beat (m; less than nothing is shorter). */
export type Grown = (who: 0 | 1, beat: number) => number;

/** Two hands joined and lifted to over `under`, which is as high as the head there, and brought down again. `ahead` is whether each has the other in front of them. */
export function lifted(shapes: readonly [CharacterBodyShape, CharacterBodyShape], sides: readonly [0 | 1, 0 | 1], where: (beat: number) => readonly [Spot, Spot], under: (beat: number) => { readonly x: number; readonly z: number; readonly top: number }, { take, up, down, leave }: Lift, ahead: readonly [boolean, boolean], grown: Grown = () => 0): readonly [Dials, Dials] {
  const metrics = [armMetrics(shapes[0]), armMetrics(shapes[1])] as const;
  const bodies = [bodyOf(shapes[0]), bodyOf(shapes[1])] as const;
  const low = gripHeight(...metrics);
  const lift = (beat: number) => ease((beat - take) / (0.85 * (up - take))) * ease((leave - beat) / (0.85 * (leave - down)));
  /** Over them only once they're up, and off again before they're down. */
  const across = (beat: number) => ease((beat - mix(take, up, 0.55)) / (0.45 * (up - take))) * ease((mix(leave, down, 0.55) - beat) / (0.45 * (leave - down)));
  /** Where the hands are, on the floor's measure: between the two shoulders, and over whoever's beneath once they're up. */
  const held = (beat: number): Vec => {
    const at = where(beat);
    const [a, b] = [toFloor(bodies[0].shoulder[sides[0]], at[0]), toFloor(bodies[1].shoulder[sides[1]], at[1])];
    const over = under(beat);
    const [k, on] = [lift(beat), across(beat)];
    // Up through the gap between their two heads, which isn't halfway if one's bigger.
    const share = bodies[0].head.r / (bodies[0].head.r + bodies[1].head.r);
    const gap = { x: mix(at[0].x, at[1].x, share), z: mix(at[0].z, at[1].z, share) };
    return [mix(mix((a[0] + b[0]) / 2, gap.x, ease(2 * k)), over.x, on), mix(low, over.top + OVER, k), mix(mix((a[2] + b[2]) / 2, gap.z, ease(2 * k)), over.z, on)];
  };
  const arm = (who: 0 | 1): Dials => {
    const [side, out] = [sides[who], sides[who] === 0 ? 1 : -1];
    return (beat, d) => {
      const on = ease((beat - take + UP) / UP) * ease((leave + UP - beat) / UP);
      if (on <= 0) return {};
      const then = Math.min(leave, Math.max(take, beat));
      const body = wornBody(bodies[who], grown(who, beat));
      const s = body.shoulder[side];
      const at = where(then)[who];
      const h = held(then);
      const to = toOwn([h[0], h[1] - metrics[who].rigOriginY, h[2]], at);
      // Halfway, and sagging by as much as there is arm to spare. Solved for each moment, it turned over where the hand passed in line with it.
      const spare = Math.sqrt(Math.max(0, (body.upper0 + body.fore0) ** 2 - Math.hypot(to[0] - s[0], to[1] - s[1], to[2] - s[2]) ** 2)) / 2;
      const hanging: Vec = [(s[0] + to[0]) / 2 + 0.3 * out * spare, (s[1] + to[1]) / 2 - 0.9 * spare, (s[2] + to[2]) / 2 - 0.3 * spare];
      // Beside their own head, and as high as the hand.
      const beside: Vec = [out * Math.max(Math.abs(s[0]), body.head.r + body.forearmR + 0.06), Math.max(s[1], to[1] - 0.03), s[2] + (ahead[who] ? 0.75 * body.head.r * (who === 1 ? 1 - across(then) : 1) : 0)];
      const e = blend(hanging, beside, lift(then));
      if (on >= 1) return placedArm(body, side, e, to, d);
      const elbow = swung([e[0] - s[0], e[1] - s[1], e[2] - s[2]], body.upper0, on);
      const hand = swung([to[0] - e[0], to[1] - e[1], to[2] - e[2]], body.fore0, on);
      const p: Vec = [s[0] + elbow[0], s[1] + elbow[1], s[2] + elbow[2]];
      return placedArm(body, side, p, [p[0] + hand[0], p[1] + hand[1], p[2] + hand[2]], d);
    };
  };
  return [arm(0), arm(1)];
}

/** How far into a head these arms go at worst on their way up and down (m), and how long they're drawn, in times their own length. */
export function strain(shapes: readonly [CharacterBodyShape, CharacterBodyShape], sides: readonly [0 | 1, 0 | 1], dials: readonly [Dials, Dials], where: (beat: number) => readonly [Spot, Spot], grown: Grown, heads: readonly { readonly shape: CharacterBodyShape; readonly at: (beat: number) => Spot; readonly grow: (beat: number) => number }[], { take, leave }: Lift): { readonly brush: number; readonly stretch: number } {
  const near = heads.map(({ shape, at, grow }) => ({ at, grow, body: bodyOf(shape), up: armMetrics(shape).rigOriginY }));
  let [brush, stretch] = [0, 0];
  for (const who of [0, 1] as const) {
    const [built, up] = [bodyOf(shapes[who]), armMetrics(shapes[who]).rigOriginY];
    for (let beat = take; beat <= leave; beat += 0.25) {
      const [me, body] = [where(beat)[who], wornBody(built, grown(who, beat))];
      const { s, e, h } = armPoints(body, sides[who], fromDials(dials[who](beat, 0), 0, body).arms[sides[who]]);
      stretch = Math.max(stretch, (Math.hypot(e[0] - s[0], e[1] - s[1], e[2] - s[2]) + Math.hypot(h[0] - e[0], h[1] - e[1], h[2] - e[2])) / (body.upper0 + body.fore0));
      const floor = (v: Vec): Vec => { const f = toFloor(v, me); return [f[0], f[1] + up, f[2]]; };
      const [a, b, c] = [floor(s), floor(e), floor(h)];
      for (const o of near) {
        const f = toFloor(o.body.head.c, o.at(beat));
        const head: Vec = [f[0], f[1] + o.up + o.grow(beat), f[2]];
        brush = Math.max(brush, o.body.head.r + body.forearmR - Math.min(segSeg(a, b, head, head), segSeg(b, c, head, head)));
      }
    }
  }
  return { brush, stretch };
}
/** What a pair can do as they are, without drawing for it (ADR-0028): arms as long as Ryan passed by eye for a Star Thru, and brushing a head by no more than this (m). */
export const asTheyAre = ({ brush, stretch }: { readonly brush: number; readonly stretch: number }): boolean => brush <= 0.07 && stretch <= 3.2;

/** When each thing happens in a Box the Gnat that takes `beats`. */
export const boxLift = (beats: number): Lift => ({ take: 0.2 * beats, up: 0.42 * beats, down: 0.64 * beats, leave: 0.86 * beats });
/**
 * Box the Gnat: past each other by the right, him turning to his right round the outside and her to her left under the arm, to face again.
 * `room` is what it takes to go by each other.
 */
export function boxWalk(me: readonly [Spot, Spot], them: readonly [Spot, Spot], her: boolean, room: number, lane: number): (u: number) => Middle {
  const rel = (a: Spot, b: Spot) => ({ angle: Math.atan2(a.x - b.x, a.z - b.z), far: Math.hypot(a.x - b.x, a.z - b.z) / 2 });
  const [r0, r1] = [rel(me[0], them[0]), rel(me[1], them[1])];
  // Half round, and as much more or less as leaves them where they're going: two couples may stand at different widths.
  const off = r1.angle - r0.angle + Math.PI;
  const sweep = Math.atan2(Math.sin(off), Math.cos(off)) - Math.PI;
  const mid = (i: 0 | 1) => ({ x: (me[i].x + them[i].x) / 2, z: (me[i].z + them[i].z) / 2 });
  const [m0, m1] = [mid(0), mid(1)];
  // Clear of the pair beside them as they go round, if couples stand closer than that.
  const [cos, sin] = [Math.cos(me[0].yaw), Math.sin(me[0].yaw)];
  const from = m0.x * cos - m0.z * sin;
  const wide = Math.abs(from) < 0.05 ? 0 : Math.sign(from) * Math.max(0, lane - Math.abs(from));
  return (u) => {
    // From home there's a walk in first, or they'd swing round each other from the ends of the set.
    const g = r0.far > 1.2 ? ease((u - 0.28) / 0.46) : ease((u - 0.18) / 0.64);
    const angle = r0.angle + sweep * g;
    const near = ease(u / (r0.far > 1.2 ? 0.34 : 0.42)) * ease((1 - u) / 0.42);
    const far = mix(mix(r0.far, r1.far, g), room / 2, near);
    return { x: mix(m0.x, m1.x, g) + wide * near * cos, z: mix(m0.z, m1.z, g) - wide * near * sin, dx: far * Math.sin(angle), dz: far * Math.cos(angle), yaw: me[0].yaw + (her ? 1 : -1) * Math.PI * ease((u - 0.24) / 0.52) };
  };
}

/** California Twirl: her straight across under the arm, turning to her left, and him half round in front of her, turning to his right. */
export function twirlWalk(me: readonly [Spot, Spot], them: readonly [Spot, Spot], her: boolean, room: number, forward: number): (u: number) => Middle {
  const mid = (i: 0 | 1) => ({ x: (me[i].x + them[i].x) / 2, z: (me[i].z + them[i].z) / 2 });
  const [m0, m1] = [mid(0), mid(1)];
  const [v0, v1] = [{ x: me[0].x - m0.x, z: me[0].z - m0.z }, { x: me[1].x - m1.x, z: me[1].z - m1.z }];
  const [sin, cos] = [Math.sin(me[0].yaw), Math.cos(me[0].yaw)];
  // It takes `room` for him to clear her: `forward` of it is his, and she keeps back by the rest.
  const out = her ? (forward - 1) * room : forward * room;
  return (u) => {
    const e = ease(u);
    const [c, s] = [Math.cos(Math.PI * e), Math.sin(Math.PI * e)];
    // Straight across for her, and round for him.
    const k = her ? 1 - 2 * e : c;
    const [a, b] = [Math.max(0, k), Math.max(0, -k)];
    return { x: mix(m0.x, m1.x, e), z: mix(m0.z, m1.z, e), dx: v0.x * a + v1.x * b + out * s * sin, dz: v0.z * a + v1.z * b + out * s * cos, yaw: me[0].yaw + (her ? 1 : -1) * Math.PI * ease((u - 0.08) / 0.84) };
  };
}
