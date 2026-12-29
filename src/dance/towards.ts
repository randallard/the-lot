/** 🧪 What there is to call from here that's nearer to a Right and Left Grand, for `Hints.tsx` (2026-12-29, exploratory). */
import { fasr, isAllemande, towardsGrand, type Danced, type SquareSet as Placements } from "square-one";
import { roughIn } from "../chains/flow";
import { saying } from "./called";
import { formationName, inWords } from "./fasr-words";
import { offered } from "./offers";

export interface Hint {
  readonly next: Danced;
  /** The set it leaves: its formation, then who's where, in what order and with whom. */
  readonly facts: readonly string[];
  /** The calls after it, down to the one that finishes. */
  readonly then: readonly string[];
  /** It doesn't follow smoothly from what they've just danced, or are going to. */
  readonly rough: boolean;
}
/** `before` is what they've danced to get to `at`, as much as is known. The ones that flow come first. */
export function hintsFrom(at: Placements, before: readonly Danced[]): readonly Hint[] {
  return towardsGrand(at, 12, offered).map(({ next, then }): Hint => {
    const now = fasr(next.after);
    const end = (then.at(-1) ?? next).after;
    return {
      next, facts: now === null ? [] : [formationName(now.formation), ...inWords(now)],
      then: [...then.map((d) => saying(d.call)), isAllemande(end) ? "Allemande Left" : "Right and Left Grand"],
      rough: (roughIn([...before.slice(-1), next]).at(-1) ?? []).length > 0,
    };
  }).sort((a, b) => Number(a.rough) - Number(b.rough));
}
