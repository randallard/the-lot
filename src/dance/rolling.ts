/**
 * 🧪 **An & Roll runs on from the turn before it** (2026-12-30, exploratory): with one coming, they're already going into it as the call before settles, so they never stop between the two. Told too late for that, they roll from standing.
 * What's kept is how far into the roll they are, so it can be let go again if it's taken out of the line.
 */
import type { Danced } from "square-one";

/** Who's rolling which way (`rolls` in square-one), and how many beats they've been at it. */
export interface Rolling { readonly rolls: string; readonly beats: number }
/** How long before a call's end they start, how long they can be at it before the roll itself begins, and how long it takes from there. */
const [EARLY, MOST, ROLL] = [0.8, 1.2, 2] as const;
const ease = (u: number) => { const t = Math.min(1, Math.max(0, u)); return t * t * (3 - 2 * t); };
const isRoll = (d: Danced | null | undefined): d is Danced => d?.call.call === "and-roll";

/** `by` beats later, with `left` beats of the call they're in to go (0 or less if they're waiting). */
export function rollsOn(now: Rolling | null, by: number, left: number, next: Danced | undefined): Rolling | null {
  const rolls = isRoll(next) ? next.call.rolls : undefined;
  if (rolls !== undefined && (now === null || now.rolls === rolls)) return left > EARLY ? now : { rolls, beats: Math.min(MOST, (now?.beats ?? 0) + by) };
  // It isn't coming after all.
  return now === null || now.beats <= by ? null : { ...now, beats: now.beats - by };
}
/** What's left of it as `next` starts: only a roll goes on with it. */
export const rollingInto = (now: Rolling | null, next: Danced): Rolling | null => (isRoll(next) && now?.rolls === next.call.rolls ? now : null);
/** How far round dancer `d` is by it (radians, counterclockwise from above), `beat` beats into the roll itself, or before it. */
export function rolledBy(now: Rolling | null | undefined, d: number, call: Danced | null, beat: number): number {
  const rolling = isRoll(call) ? { rolls: call.call.rolls ?? "", beats: now?.beats ?? 0 } : now;
  if (rolling === null || rolling === undefined) return 0;
  const way = rolling.rolls[d] === "l" ? 1 : rolling.rolls[d] === "r" ? -1 : 0;
  const at = isRoll(call) ? rolling.beats + (Math.min(1, Math.max(0, beat / ROLL)) * (EARLY + ROLL - rolling.beats)) : rolling.beats;
  return (way * Math.PI * ease(at / (EARLY + ROLL))) / 2;
}
