/**
 * 🧪 **Right and Left Grand, all the way round** (2026-12-28, exploratory): from home, everyone faces their partner and goes
 * round the square, right hand to them, left to the next, until they're home again. Eight pull-bys, two beats each. CALLERLAB's
 * is the first four, to the partner on the far side; the promenade home that follows it isn't built.
 *
 * Like `square-set.ts`, the paths are the-lot's: square-one has none from a static square yet. Pure.
 */
import type { CharacterBodyShape } from "../services/body-shapes";
import { lateralClearance, rigidParts } from "../services/body-shapes";
import { passingClearance } from "./passing";
import { pullBy, type PullBy } from "./pull-by";
import type { Spot } from "./square-set";

export const HANDS = 8;
/** In beats: out to the ring facing your partner, round, and home. */
export const OUT = 2;
export const ROUND_THE_RING = 2 * HANDS;
export const HOME = 3;
export const GRAND = OUT + ROUND_THE_RING + HOME;
/** Getting going, and stopping (beats). */
const RAMP = 1;
/** How much of the weave they turn with. The rest is in their feet. */
const TURN_WITH = 0.6;

export interface Grand {
  /** From the middle to the line everyone weaves along (m). */
  readonly ring: number;
  /** Half the room dancer `d` needs to pass the one they give hand `n` to. */
  readonly sway: readonly (readonly number[])[];
}
interface Homes { readonly half: readonly number[]; readonly home: number }

const nth = <T>(a: readonly T[], i: number): T => {
  const x = a[i];
  if (x === undefined) throw new RangeError(`grand: index ${String(i)} outside ${String(a.length)}`);
  return x;
};
const ease = (u: number) => { const t = Math.min(1, Math.max(0, u)); return t * t * (3 - 2 * t); };
const mix = (a: number, b: number, u: number) => a + (b - a) * u;

/** Who beau `couple` gives hand `n` to: his partner, then each belle in turn. */
export const belleAt = (couple: number, n: number): number => 2 * ((couple + n) % 4) + 1;
const beauAt = (couple: number, n: number): number => 2 * ((((couple - n) % 4) + 4) % 4);
/** Who dancer `d` gives hand `n` to. */
export const handTo = (d: number, n: number): number => (d % 2 === 0 ? belleAt(d / 2, n) : beauAt((d - 1) / 2, n));

/** How many hands they've given, `b` beats after setting off: level with number n at n + ½. */
export function handsAt(b: number): number {
  const t = Math.min(ROUND_THE_RING, Math.max(0, b));
  const v = HANDS / (ROUND_THE_RING - RAMP);
  if (t < RAMP) return (v * t * t) / (2 * RAMP);
  if (t > ROUND_THE_RING - RAMP) return HANDS - (v * (ROUND_THE_RING - t) ** 2) / (2 * RAMP);
  return v * (t - RAMP / 2);
}
/** When they're level with number `n`, in beats of the call. */
export const levelAt = (n: number): number => OUT + ((n + 0.5) * (ROUND_THE_RING - RAMP)) / HANDS + RAMP / 2;

/** On the ring, after `s` hands, as couple 1 sees it: {@link grandSpot} turns it to their side. */
function weave({ ring, sway }: Grand, d: number, s: number): Spot {
  const way = d % 2 === 0 ? 1 : -1;
  // From the sway of one hand to the next's, halfway between them.
  const at = (x: number) => {
    const k = Math.min(HANDS - 1, Math.max(0, x - 0.5));
    const i = Math.min(HANDS - 2, Math.floor(k));
    return -way * mix(nth(nth(sway, d), i), nth(nth(sway, d), i + 1), ease(k - i)) * Math.sin(Math.PI * x);
  };
  const angle = way * (-Math.PI / 8 + (s * Math.PI) / 4);
  const slope = (at(s + 0.01) - at(s - 0.01)) / 0.02 / ((ring * Math.PI) / 4);
  const r = ring + at(s);
  return { x: r * Math.sin(angle), z: r * Math.cos(angle), yaw: angle + way * (Math.PI / 2 - TURN_WITH * Math.atan(slope)) };
}

/** Where dancer `d` is, `beat` beats into the call. */
export function grandSpot(g: Grand, { half, home }: Homes, d: number, beat: number): Spot {
  const couple = Math.floor(d / 2);
  const way = d % 2 === 0 ? 1 : -1;
  const by = (couple * Math.PI) / 2;
  const at: Spot = { x: -way * nth(half, couple), z: home, yaw: Math.PI };
  // The belle turns to her partner on her left, the beau to his on his right.
  const facing = (s: Spot, laps: number): Spot => ({ ...s, yaw: s.yaw - way * 2 * Math.PI * laps + (way < 0 ? 2 * Math.PI : 0) });
  const between = (from: Spot, to: Spot, u: number): Spot => ({ x: mix(from.x, to.x, u), z: mix(from.z, to.z, u), yaw: mix(from.yaw, to.yaw, u) });
  const spot = beat <= 0 || beat >= GRAND ? at
    : beat < OUT ? between(at, facing(weave(g, d, 0), 0), ease(beat / OUT))
    : beat <= OUT + ROUND_THE_RING ? weave(g, d, handsAt(beat - OUT))
    : between(facing(weave(g, d, HANDS), 1), at, ease((beat - OUT - ROUND_THE_RING) / HOME));
  return { x: spot.x * Math.cos(by) + spot.z * Math.sin(by), z: spot.z * Math.cos(by) - spot.x * Math.sin(by), yaw: spot.yaw + by };
}

/** Sized to its eight dancers: the ring opened until nobody walks through anybody. */
export function grandOf(shapes: readonly CharacterBodyShape[], homes: Homes): Grand {
  const parts = shapes.map((s) => rigidParts(s));
  const sway = shapes.map((s, d) => Array.from({ length: HANDS }, (_, n) => passingClearance(s, nth(shapes, handTo(d, n))) / 2));
  const beats = Array.from({ length: GRAND * 8 }, (_, i) => i / 8);
  const need = parts.map((a, i) => parts.map((b, j) => {
    const room = lateralClearance(a, b) + 0.03;
    return Math.floor(i / 2) === Math.floor(j / 2) ? Math.min(room, 2 * nth(homes.half, Math.floor(i / 2)) - 1e-6) : room;
  }));
  const clear = (g: Grand) => beats.every((beat) => {
    const at = shapes.map((_, i) => grandSpot(g, homes, i, beat));
    return at.every((p, i) => at.every((q, j) => j <= i || Math.hypot(p.x - q.x, p.z - q.z) >= nth(nth(need, i), j)));
  });
  let ring = 1.8;
  while (!clear({ ring, sway }) && ring < 8) ring += 0.1;
  return { ring, sway };
}

/** Every pull by in it: beau `c`'s hand `n` is `[c][n]`, him first. */
export function grandPulls(g: Grand, homes: Homes, shapes: readonly CharacterBodyShape[]): readonly (readonly PullBy[])[] {
  return [0, 1, 2, 3].map((c) => Array.from({ length: HANDS }, (_, n) => {
    const [a, b] = [2 * c, belleAt(c, n)];
    return pullBy([nth(shapes, a), nth(shapes, b)], n % 2 === 0 ? "right" : "left", (beat) => [grandSpot(g, homes, a, beat), grandSpot(g, homes, b, beat)], levelAt(n));
  }));
}
/** Dancer `d`'s own pull-bys, one a hand, and which of the two they are. */
export const pullsOf = (pulls: readonly (readonly PullBy[])[], d: number): { readonly pull: PullBy; readonly who: 0 | 1 }[] =>
  Array.from({ length: HANDS }, (_, n) => ({ pull: nth(nth(pulls, d % 2 === 0 ? d / 2 : handTo(d, n) / 2), n), who: d % 2 === 0 ? 0 : 1 }));
