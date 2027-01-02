/**
 * 🧪 **What a dancer does for something that wasn't asked for** (Ryan, 2026-12-31, exploratory): *"the character shouldn't move until the player enters a command and the wrong command should result in the wrong move"*.
 * A swipe walks them, a curve turns them, a hand's held out, and a path on the floor is where they go, whatever's been called. Pure.
 */
import { FLOOR_METRE, isOnFloor, roundBy, type Drawn } from "./cue";
import { goingOf, type Point, type Side } from "./thumbs";
import type { Want } from "./wants";

/** Degrees to the right, metres ahead and to their right, and a hand they're giving to nobody. */
export interface Stray { readonly turn: number; readonly ahead: number; readonly right: number; readonly hand: Side | null }
export const NO_STRAY: Stray = { turn: 0, ahead: 0, right: 0, hand: null };
/** How far a swipe walks them, the furthest a finger can send them, and what's only a finger resting on the floor beside them (m). */
const [A_WALK, FURTHEST, BESIDE] = [0.9, 2.5, 0.7];

/** Null is nothing they could have meant: a tap, or a thumb that only shook. */
export function didOf(want: Want, side: Side, points: readonly Point[], floor: readonly Point[] | undefined, drawn?: Drawn): Stray | null {
  if (isOnFloor(drawn)) {
    // What was drawn there is only ever about the floor, and never a swipe.
    const last = floor?.at(-1);
    if (floor === undefined || last === undefined) return null;
    const far = Math.hypot(last.x, last.y) / FLOOR_METRE;
    if (far > BESIDE) { const k = Math.min(1, FURTHEST / far) / FLOOR_METRE; return { ...NO_STRAY, right: last.x * k, ahead: -last.y * k }; }
    const by = roundBy(floor.map(({ x, y }) => [x, y]));
    return Math.abs(by) < 45 ? null : { ...NO_STRAY, turn: Math.sign(by) * (Math.abs(by) >= 90 ? 180 : 90) };
  }
  const hand = want.hands.length === 1 ? side : null;
  const going = goingOf(points);
  if (going === null) return null;
  if (going.way === "ahead" || going.way === "back") return { ...NO_STRAY, hand, ahead: going.way === "ahead" ? A_WALK : -A_WALK };
  return { ...NO_STRAY, hand, turn: (going.way === "right" ? 1 : -1) * (going.half ? 180 : 90) };
}
/** What NPC Ryan says it did. */
export function saysDid({ turn, ahead, right, hand }: Stray, wrongHand: boolean): string {
  if (wrongHand && hand !== null) return `That was your ${hand} hand.`;
  if (turn !== 0) return `That turned you ${turn > 0 ? "right" : "left"}.`;
  if (right === 0 && ahead !== 0) return ahead > 0 ? "That walked you ahead." : "That backed you up.";
  return ahead === 0 && right === 0 ? "" : "That walked you off the wrong way.";
}
