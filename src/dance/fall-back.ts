/**
 * 🧪 **Up to the middle and back** (2026-12-29, exploratory). Ryan: facing lines stood nose to nose, and there has to be room to go up to the
 * middle and back. Every call from there is danced from nose to nose, so that nobody has to run, and lines that are called straight on from
 * never leave it. When there's nothing to do they fall back three steps, and come up again when there is. The call
 * itself goes the other way: they're right back before it starts, and after it.
 */
import { formationOf, type Danced, type SquareSet as Placements } from "square-one";

/** Three steps (m). */
export const THREE_STEPS = 1.2;
/** How long they wait where they are for another call, how long falling back takes, and how long coming up does (beats). */
export const WAIT = 1;
export const BACK = 3;
export const UP = 2;

export const fallsBack = (at: Placements): boolean => formationOf(at) === "facing-lines";
/** Where somebody standing at `p` is when they're `apart` of the way back: straight back from the way they face. */
export function fallenBack<P extends { readonly x: number; readonly z: number; readonly yaw: number }>(p: P, apart: number): P {
  if (apart <= 0) return p;
  const by = THREE_STEPS * apart * apart * (3 - 2 * apart);
  return { ...p, x: p.x - by * Math.sin(p.yaw), z: p.z - by * Math.cos(p.yaw) };
}
/** How far back they have to be for this call: right back to go up to the middle and back, and up for any other. */
export const neededFor = (at: Placements, { call: { call } }: Danced): 0 | 1 => (call === "forward-and-back" && fallsBack(at) ? 1 : 0);
/** How far back they are `by` beats later. `over` is how long ago they got to where the call that's `coming` starts from, in beats, if they've only just got there. */
export function waitedOn(apart: number, by: number, now: { /** Where it starts from, or null if there's no call. */ readonly coming: 0 | 1 | null; readonly lines: boolean; readonly rest: number }): { readonly apart: number; readonly over: number | null } {
  if (now.coming === null) return { apart: now.lines && now.rest >= WAIT ? Math.min(1, apart + by / BACK) : apart, over: null };
  if (apart === now.coming) return { apart, over: null };
  const [way, takes] = now.coming === 1 ? [1 - apart, BACK] : [apart, UP];
  const left = way - by / takes;
  return left > 0 ? { apart: now.coming === 1 ? 1 - left : left, over: null } : { apart: now.coming, over: -left * takes };
}
/** How long they'll spend coming up and falling back for these calls, one after another (beats). */
export function between(stand: Placements, apart: number, calls: readonly Danced[]): number {
  let [at, here, beats] = [stand, apart, 0];
  for (const d of calls) {
    const to = neededFor(at, d);
    beats += to === 1 ? (1 - here) * BACK : here * UP;
    [at, here] = [d.after, to];
  }
  return beats;
}
