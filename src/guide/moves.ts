/**
 * 🧪 **NPC Ryan's lessons for one move at a time** (2026-12-30, exploratory). Somebody learning to call has danced them all. What's new is what each does to the
 * set, the ways it can be called, and getting home with it. So: they call it each way and get them home from there, and then get home with it by themselves in
 * two different ways. What he says each way does is checked against square-one in the test.
 */
import type { Danced, SquareCall } from "square-one";

export interface Way {
  /** What he calls first, to get them where it can be called. */
  readonly setup: readonly SquareCall[];
  readonly call: SquareCall;
  /** Before it's called, and once they've danced it. */
  readonly before: string;
  readonly after: string;
  /** The call he says would come next, so it has to be there to press. */
  readonly next?: SquareCall;
}
export interface Move { readonly id: SquareCall["call"]; readonly name: string; readonly tell: string; readonly ways: readonly Way[] }
const c = (call: SquareCall["call"], who: SquareCall["who"] = "all", count?: 2 | 3 | 4): SquareCall => ({ call, who, ...(count === undefined ? {} : { count }) });
const TWO = c("square-thru", "heads", 2);
const FOUR = c("square-thru", "heads", 4);
const STAR = c("star-thru", "heads");

export const MOVES: readonly Move[] = [
  {
    id: "square-thru", name: "Square Thru", tell: "Square Thru. You’ve danced it plenty, so think like a caller: how many hands decides who they end up with.",
    ways: [
      { setup: [], call: FOUR, before: "Start with all four hands.", after: "Four hands, and everybody’s facing their corner, in sequence. That’s your Allemande Left." },
      { setup: [], call: TWO, before: "Now stop it at two hands.", after: "Two hands takes them to somebody else’s partner, and out of sequence. A Right and Left Thru would fix the sequence." },
      { setup: [], call: c("square-thru", "heads", 3), before: "Three hands this time.", after: "Three hands puts the heads with their partners, facing out. One California Twirl and they’re home!", next: c("california-twirl", "heads") },
      { setup: [STAR], call: c("square-thru", "centers", 3), before: "I called a Heads Star Thru for you. Now the centers can Square Thru 3.", after: "Corners, in sequence! Star Thru, Square Thru 3, Allemande Left: that’s one to keep." },
    ],
  },
  {
    id: "right-and-left-thru", name: "Right and Left Thru", tell: "Right and Left Thru. It changes the sequence, and nobody changes who they’re with. That makes it your repair tool.",
    ways: [
      { setup: [FOUR], call: c("right-and-left-thru"), before: "They could Allemande right now. Call a Right and Left Thru instead.", after: "Still their corners, but out of sequence now, so don’t Allemande! Another Right and Left Thru puts it back." },
      { setup: [TWO, c("star-thru")], call: c("right-and-left-thru"), before: "It goes from lines as well.", after: "The same from lines: the sequence changed, and everybody kept the one they had." },
      { setup: [], call: c("right-and-left-thru", "heads"), before: "From home, only the heads do it.", after: "Two couples traded places, and that’s enough to put them all out of sequence. The same call again brings them home." },
    ],
  },
  {
    id: "dive-thru", name: "Dive Thru", tell: "Dive Thru. It’s how you get two couples facing in the middle, with the other two waiting behind them.",
    ways: [
      { setup: [FOUR], call: c("dive-thru"), before: "The centers make the arch, and the outsides dive in.", after: "Now only the centers have somebody to dance with, so it’s Centers for the next one." },
    ],
  },
  {
    id: "pass-thru", name: "Pass Thru", tell: "Pass Thru. The plainest call there is, and it’s how everybody gets to somebody new.",
    ways: [
      { setup: [FOUR, c("dive-thru")], call: c("pass-thru", "centers"), before: "Two couples in the middle: send the centers across.", after: "They’ve met the couple who were waiting, so everybody’s facing somebody new." },
      { setup: [FOUR], call: c("pass-thru"), before: "Now everybody, from here.", after: "Half of them are facing out. A Trade By brings them back, to somebody new.", next: c("trade-by") },
      { setup: [TWO, c("star-thru")], call: c("pass-thru"), before: "And from lines.", after: "All eight are facing out. Wheel and Deal turns them back in.", next: c("wheel-and-deal") },
    ],
  },
];
/** What he'd call to get them home while a move's being learned: what they know, and a few that bring people back round to face. A finish isn't one: he says that when it's right, and never on the way to something else. */
export const HOMEWARD: readonly string[] = ["bend-the-line", "california-twirl", "dive-thru", "pass-thru", "right-and-left-thru", "slide-thru", "square-thru", "star-thru", "trade-by", "wheel-and-deal"];

export interface Learning { readonly move: number; /** Which way they're on; past the last, they're by themselves. */ readonly way: number; /** The ways they've got home with it by themselves. */ readonly homes: readonly string[]; /** They went the same way again. */ readonly again: boolean }
export const FIRST: Learning = { move: 0, way: 0, homes: [], again: false };
export const HOMES = 2;
export const isLike = (a: SquareCall, b: SquareCall): boolean => a.call === b.call && a.who === b.who && a.count === b.count;
const IN_ALL: readonly SquareCall[] = [FOUR, TWO, c("right-and-left-thru"), c("dive-thru"), c("pass-thru", "centers"), c("allemande-left"), c("right-and-left-grand")];

/** Out of what's legal, what they have while it's this move: the Chicken Plucker's calls, and this one's every way with what sets it up and what he says comes next. */
export function inMove(move: Move, legal: readonly Danced[], home: boolean, grand: boolean): readonly Danced[] {
  const all = [...IN_ALL, ...move.ways.flatMap((w) => [...w.setup, w.call, ...(w.next === undefined ? [] : [w.next])])];
  return legal.filter(({ call }) => all.some((a) => isLike(call, a)) && (call.call !== "right-and-left-grand" || (grand && !home)) && (call.call !== "allemande-left" || !home));
}
const written = (calls: readonly SquareCall[]): string => calls.filter(({ call }) => call !== "promenade").map(({ call, who, count }) => [call, who, count ?? ""].join(" ").trim()).join(", ");
/** Everybody's home, by these calls: on to the next way once it's been in one, and then a different way home each time. */
export function homeWith(l: Learning, calls: readonly SquareCall[]): Learning {
  const move = MOVES[l.move];
  if (move === undefined) return l;
  const way = move.ways[l.way];
  if (way !== undefined) return calls.some((call) => isLike(call, way.call)) ? { ...l, way: l.way + 1 } : l;
  if (!calls.some(({ call }) => call === move.id)) return { ...l, again: false };
  const how = written(calls);
  return l.homes.includes(how) ? { ...l, again: true } : { ...l, homes: [...l.homes, how], again: false };
}
