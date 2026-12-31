/**
 * 🧪 **NPC Ryan's music lesson** (2026-12-30, exploratory): a tune, how fast, and giving the next call before they've finished this one. The long way round a
 * Chicken Plucker has eight chances at it. The next call turns gold when it's time, and once they've done it that way, they do it by ear.
 */
import type { SquareCall } from "square-one";
import { PLUCKER } from "./plucker";

export interface Beating { /** Whether the next call turns gold when it's time. */ readonly gold: boolean; /** How many went out on the beat, the last time home. */ readonly stars: number }
export const BEATING: Beating = { gold: true, stars: 0 };
/** How many calls in one dance. */
export const STARS = 4;

const same = (a: SquareCall, b: SquareCall | undefined): boolean => b !== undefined && a.call === b.call && a.count === b.count && (a.who === b.who || (b.who === "heads" && a.who === "sides"));
/** What comes next the long way round, if that's the way they're going. */
export function nextRound(calls: readonly SquareCall[]): SquareCall | null {
  return calls.every((c, n) => same(c, PLUCKER[n]?.call)) ? PLUCKER[calls.length]?.call ?? null : null;
}
/** What he makes of how that went. */
export function howWas({ gold, stars }: Beating): string {
  const got = stars === 0 ? "no stars" : stars === 1 ? "one star" : `${String(stars)} stars`;
  if (stars >= STARS) return gold ? `Home, with ${got}! They never had to wait for you. Now try it without the gold.` : `${got.charAt(0).toUpperCase()}${got.slice(1)}, all by ear! That’s calling to the music.`;
  return `Home, with ${got}. You want ${String(STARS)}: ${gold ? "tap just as the next call turns gold" : "tap as the bar at the top runs low"}.`;
}
