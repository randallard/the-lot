/**
 * The arithmetic behind `#review2`'s phone controls (2026-12-26): a dial you drag from where it is,
 * and a timeline that catches on the moments worth landing on. Pure, so both have property tests.
 */
import type { Aspect } from "./pose-dials";

/** How far a thumb travels per unit: half a turn is one swipe across a phone, and 1° can still be hit. */
export const PX_PER = { "°": 1.8, cm: 3, "%": 2 } as const;

type Range = Pick<Aspect, "min" | "max" | "step" | "unit">;

/**
 * Where a dial that stood at `from` is after the thumb has moved `dx` px. No movement, no change.
 * A reach can already be past the dial's end (a 116 cm forearm on a 0–80 dial): then where it stands is
 * the end, so touching it doesn't snap the arm short.
 */
export function dragDial(from: number, dx: number, a: Range): number {
  const by = Math.round(dx / PX_PER[a.unit] / a.step) * a.step;
  if (by === 0) return from;
  return Math.min(Math.max(a.max, from), Math.max(Math.min(a.min, from), Math.round((from + by) * 100) / 100));
}

/** `x`, or the nearest of `targets` when one is closer than `within`. */
export function snapTo(x: number, targets: readonly number[], within: number): number {
  let best = x;
  let gap = within;
  for (const m of targets) {
    const d = Math.abs(m - x);
    if (d < gap) {
      best = m;
      gap = d;
    }
  }
  return best;
}
