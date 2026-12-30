/**
 * 🧪 **Up to the middle and back** (2026-12-29, exploratory). Ryan: facing lines stood nose to nose, and there has to be room to go up to the
 * middle and back. Every call from there is danced from nose to nose, so that nobody has to run, and lines that are called straight on from
 * never leave it. When there's nothing to do they fall back three steps, and come up again when there is.
 */
import { formationOf, type SquareSet as Placements } from "square-one";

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
/** How far back they are `by` beats later. `over` is how long ago they came up, in beats, if they're there for the call that's `coming`. */
export function waitedOn(apart: number, by: number, now: { readonly coming: boolean; readonly lines: boolean; readonly rest: number }): { readonly apart: number; readonly over: number | null } {
  if (now.coming && apart > 0) {
    const next = apart - by / UP;
    return next > 0 ? { apart: next, over: null } : { apart: 0, over: -next * UP };
  }
  return { apart: now.lines && !now.coming && now.rest >= WAIT ? Math.min(1, apart + by / BACK) : apart, over: null };
}
