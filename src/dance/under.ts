/**
 * 🧪 **Under an arm** (2026-12-29, exploratory): two hands joined and lifted over somebody's head while they go beneath, for Box the Gnat and
 * Dive Thru. Worked out directly for any bodies. Arms are drawn longer to get there, as a Star Thru's are, and the elbow goes up
 * beside the head and not through it.
 */
import type { CharacterBodyShape } from "../services/body-shapes";
import { armMetrics, gripHeight } from "./arm-pose";
import { bent, placedArm } from "./greeting";
import { swung, toFloor, toOwn, UP, type Middle } from "./in-twos";
import type { Spot } from "./square-set";
import { armPoints, bodyOf, fromDials, segSeg, type Vec } from "./whole-move";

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

/** As far as an arm's drawn to get over somebody, in times its own length: what Ryan passed by eye for a Star Thru (12-28). */
const FAR = 3.2;
/** Whether these two can lift their hands over somebody whose head comes `top` high, `across` from each one's own shoulder (m). If not, they let go. */
export const canLift = (shapes: readonly [CharacterBodyShape, CharacterBodyShape], top: number, across: readonly [number, number]): boolean => shapes.every((shape, i) => {
  const [body, { rigOriginY }] = [bodyOf(shape), armMetrics(shape)];
  // Up beside their own head, and then across.
  const up = Math.max(0, top + OVER - rigOriginY - body.shoulder[0][1]);
  return Math.hypot(up, 0.1) + (across[i] ?? 0) <= FAR * (body.upper0 + body.fore0);
});

/** Two hands joined and lifted to over `under`, which is as high as the head there, and brought down again. `ahead` is whether each has the other in front of them. */
export function lifted(shapes: readonly [CharacterBodyShape, CharacterBodyShape], sides: readonly [0 | 1, 0 | 1], where: (beat: number) => readonly [Spot, Spot], under: (beat: number) => { readonly x: number; readonly z: number; readonly top: number }, { take, up, down, leave }: Lift, ahead: readonly [boolean, boolean]): readonly [Dials, Dials] {
  const metrics = [armMetrics(shapes[0]), armMetrics(shapes[1])] as const;
  const bodies = [bodyOf(shapes[0]), bodyOf(shapes[1])] as const;
  const low = gripHeight(...metrics);
  const lift = (beat: number) => ease((beat - take) / (0.75 * (up - take))) * ease((leave - beat) / (0.75 * (leave - down)));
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
    const [body, side, out] = [bodies[who], sides[who], sides[who] === 0 ? 1 : -1];
    const s = body.shoulder[side];
    return (beat, d) => {
      const on = ease((beat - take + UP) / UP) * ease((leave + UP - beat) / UP);
      if (on <= 0) return {};
      const then = Math.min(leave, Math.max(take, beat));
      const at = where(then)[who];
      const h = held(then);
      const to = toOwn([h[0], h[1] - metrics[who].rigOriginY, h[2]], at);
      const hanging = bent(body, side, to, [out * 0.5, -1, -0.5]).e;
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

/** How far into a head an arm may brush before it's better to let go (m). */
const BRUSH = 0.07;
/** Whether arms lifted like that keep out of these heads, all the way up and down, and are drawn no longer than they may be. */
export function clearOf(shapes: readonly [CharacterBodyShape, CharacterBodyShape], sides: readonly [0 | 1, 0 | 1], dials: readonly [Dials, Dials], where: (beat: number) => readonly [Spot, Spot], heads: readonly { readonly shape: CharacterBodyShape; readonly at: (beat: number) => Spot }[], { take, leave }: Lift): boolean {
  const near = heads.map(({ shape, at }) => ({ at, body: bodyOf(shape), up: armMetrics(shape).rigOriginY }));
  return shapes.every((shape, i) => {
    const who = i === 0 ? 0 : 1;
    const [body, up] = [bodyOf(shape), armMetrics(shape).rigOriginY];
    for (let beat = take; beat <= leave; beat += 0.1) {
      const me = where(beat)[who];
      const { s, e, h } = armPoints(body, sides[who], fromDials(dials[who](beat, 0), 0, body).arms[sides[who]]);
      if (Math.hypot(e[0] - s[0], e[1] - s[1], e[2] - s[2]) + Math.hypot(h[0] - e[0], h[1] - e[1], h[2] - e[2]) > FAR * (body.upper0 + body.fore0)) return false;
      const [a, b, c] = [s, e, h].map((v): Vec => { const f = toFloor(v, me); return [f[0], f[1] + up, f[2]]; }) as [Vec, Vec, Vec] /* cast: three in, three out (ADR-0071) */;
      for (const { at, body: other, up: theirs } of near) {
        const f = toFloor(other.head.c, at(beat));
        const head: Vec = [f[0], f[1] + theirs, f[2]];
        if (other.head.r + body.forearmR - Math.min(segSeg(a, b, head, head), segSeg(b, c, head, head)) > BRUSH) return false;
      }
    }
    return true;
  });
}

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
