/**
 * 🧪 **NPC Ryan's second lesson: the set's picture** (2026-12-30, exploratory). He calls a few and stops, and they say whether it's an Allemande Left yet:
 * first with the words beside the picture, then from the picture by itself. He only stops in an Eight Chain Thru, where the words say just that.
 */
import { DANCERS, fasr, isHome, type Danced, type SquareSet } from "square-one";
import { inPlucker } from "./plucker";

export interface Spotting { /** How many times he's asked. */ readonly asked: number; readonly right: number; /** What he makes of the last answer, until they go on. */ readonly said: { readonly right: boolean; readonly text: string } | null; /** He's called them somewhere to look at. */ readonly called: boolean }
export const SPOTTING: Spotting = { asked: 0, right: 0, said: null, called: false };
/** How many right answers it takes, and how many of those have the words to go by. */
export const SPOTTED = 5;
export const WORDS_FOR = 3;

interface Stop { readonly corners: boolean; readonly inOrder: boolean }
/** Whether they have their corners and whether they're in sequence, or null where he doesn't stop. */
export function stopOf(at: SquareSet): Stop | null {
  const now = fasr(at);
  if (now?.formation !== "eight-chain-thru") return null;
  return { corners: now.relationship.every(({ is }) => is === "corner"), inOrder: now.sequence.boys && now.sequence.girls };
}
/** What he stops at, over and over. The first one has their corners and still isn't right, which is the one everybody falls for. */
const STOPS: readonly Stop[] = [{ corners: true, inOrder: false }, { corners: true, inOrder: true }, { corners: false, inOrder: true }, { corners: false, inOrder: false }, { corners: true, inOrder: true }];

/** What he calls to get them from here to the next thing to look at: the fewest that will, heads and sides by turns. */
export function nextLook(from: SquareSet, asked: number, offers: (at: SquareSet) => readonly Danced[]): readonly Danced[] {
  const want = STOPS[asked % STOPS.length];
  const keyOf = (at: SquareSet) => DANCERS.map((k) => [at[k].x, at[k].y, at[k].facing % 360].join(" ")).join();
  const seen = new Set<string>();
  let edge: readonly (readonly Danced[])[] = [[]];
  while (edge.length > 0) {
    const next: (readonly Danced[])[] = [];
    for (const by of edge) {
      const at = by.at(-1)?.after ?? from;
      for (const d of inPlucker(at, offers(at))) {
        if (d.call.call === "allemande-left" || d.call.call === "right-and-left-grand" || (isHome(at) && d.call.who !== (asked % 2 === 0 ? "heads" : "sides"))) continue;
        const way = [...by, d];
        const stop = stopOf(d.after);
        if (stop !== null && stop.corners === want?.corners && stop.inOrder === want.inOrder) return way;
        if (seen.has(keyOf(d.after))) continue;
        seen.add(keyOf(d.after));
        next.push(way);
      }
    }
    edge = next;
  }
  return [];
}
/** The boys or the girls the way sequence is read: by themselves, counterclockwise round the middle, from number 1. */
export function roundOf(at: SquareSet, who: "boys" | "girls"): readonly (keyof SquareSet)[] {
  const four = DANCERS.filter((k) => k.endsWith(who === "boys" ? "b" : "g"));
  const first = four.find((k) => k.startsWith("1")) ?? "1b";
  const angle = (k: keyof SquareSet) => (Math.atan2(at[k].y, at[k].x) - Math.atan2(at[first].y, at[first].x) + 4 * Math.PI) % (2 * Math.PI);
  return [...four].sort((a, b) => angle(a) - angle(b));
}
/** What he says as he goes round them. */
export function reads(at: SquareSet, who: "boys" | "girls"): string {
  const numbers = roundOf(at, who).map((k) => k.charAt(0)).join(", ");
  return `${who === "boys" ? "Just the boys" : "Now just the girls"}, counterclockwise from 1: ${numbers}. ${numbers === "1, 2, 3, 4" ? "In sequence." : "Out of sequence."}`;
}
/** Why it is or isn't an Allemande Left. */
export const because = ({ corners, inOrder }: Stop): string =>
  corners ? (inOrder ? "They’re in sequence, and everybody’s got their corner." : "They’ve got their corners, but they’re out of sequence, so their partner wouldn’t be next.")
    : inOrder ? "They’re in sequence, but that’s not their corner they’re facing." : "That’s not their corner, and they’re out of sequence too.";
/** They've said it is one, or isn't yet. */
export function answered(s: Spotting, at: SquareSet, yes: boolean): Spotting {
  const stop = stopOf(at) ?? { corners: false, inOrder: false };
  const right = yes === (stop.corners && stop.inOrder);
  return { asked: s.asked + 1, right: s.right + (right ? 1 : 0), called: false, said: { right, text: `${right ? "That’s right." : "Look again."} ${because(stop)}` } };
}
