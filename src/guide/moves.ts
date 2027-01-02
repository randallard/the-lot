/**
 * 🧪 **NPC Ryan's lessons for one move at a time** (2026-12-30, exploratory). Somebody learning to call has danced them all. What's new is what each does to the
 * set, the ways it can be called, and getting home with it. So: they call it each way and get them home from there, and then get home with it by themselves in
 * two different ways. The first nine are here, and the rest in `moves-mainstream.ts` and `moves-plus.ts`. What he says each way does is checked against square-one in the tests.
 */
import type { Danced, SquareCall } from "square-one";
import { MAINSTREAM } from "./moves-mainstream";
import { OLDER } from "./moves-older";
import { PLUS } from "./moves-plus";
import { BY, c, FOUR, PASS, SLIDE, STAR, TWO, type Chapter, type Move, type Way } from "./way";

export type { Chapter, Move, Way } from "./way";

const FIRST_NINE: readonly Move[] = [
  {
    id: "square-thru", name: "Square Thru", tell: "Square Thru. You’ve danced it plenty, so think like a caller: how many hands decides who they end up with.",
    ways: [
      { setup: [], call: FOUR, before: "Start with all four hands.", after: "Four hands, and everybody’s facing their corner, in sequence. That’s your Allemande Left." },
      { setup: [], call: TWO, before: "Now stop it at two hands.", after: "Two hands takes them to somebody else’s partner, and out of sequence. A Right and Left Thru would fix the sequence." },
      { setup: [], call: c("square-thru", "heads", 3), before: "Three hands this time.", after: "Three hands puts the heads with their partners, facing out. One California Twirl and they’re home!", next: [c("california-twirl", "heads")] },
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
    id: "pass-thru", name: "Pass Thru", tell: "Pass Thru. The plainest call there is, and it’s how everybody gets to somebody new.",
    ways: [
      { setup: [FOUR], call: PASS, before: "Everybody, from here.", after: "Half of them are facing out. A Trade By brings them back, to somebody new.", next: [BY] },
      { setup: [STAR], call: c("pass-thru", "centers"), before: "Two couples in the middle: send the centers across.", after: "They’ve met the couple who were waiting, so everybody’s facing somebody new." },
      { setup: [TWO, SLIDE], call: PASS, before: "And from lines.", after: "All eight are facing out. Wheel and Deal turns them back in.", next: [c("wheel-and-deal")] },
    ],
  },
  {
    id: "trade-by", name: "Trade By", tell: "Trade By. After a Pass Thru, the ones facing out trade, and the ones facing in pass thru.",
    ways: [
      { setup: [FOUR, PASS], call: BY, before: "They had their corners before that Pass Thru.", after: "Now it’s their right-hand girl, and the sequence is the same. Right and Left Thru does the opposite: same girl, new sequence." },
      { setup: [TWO, c("right-and-left-thru"), PASS], call: BY, before: "I started from two hands, and fixed the sequence. Now fix who they’re with.", after: "Their corners, in sequence. That’s your Allemande Left, and you’ve got both tools now." },
    ],
  },
  {
    id: "star-thru", name: "Star Thru", tell: "Star Thru. It turns everybody a quarter, and puts the girl on the boy’s right. Good for getting in and out of lines.",
    ways: [
      { setup: [], call: STAR, before: "Start with the heads.", after: "Two couples in the middle, and two waiting. Centers Square Thru 3 would get you an Allemande Left.", next: [c("square-thru", "centers", 3)] },
      { setup: [FOUR], call: c("star-thru"), before: "Now everybody.", after: "Lines, and they’ve still got their corners. A Square Thru 3 gets you to the Allemande.", next: [c("square-thru", "all", 3)] },
    ],
  },
  {
    id: "slide-thru", name: "Slide Thru", tell: "Slide Thru. Pass thru, and then the boys turn right and the girls turn left. No hands at all.",
    ways: [
      { setup: [], call: c("slide-thru", "heads"), before: "Try it with the heads.", after: "That’s just where a Star Thru would leave them." },
      { setup: [FOUR], call: SLIDE, before: "The girls just used their left hands, and a Star Thru wants them again. So this flows better.", after: "Lines, with their corners. Square Thru 3, and it’s your Allemande.", next: [c("square-thru", "all", 3)] },
    ],
  },
  {
    id: "california-twirl", name: "California Twirl", tell: "California Twirl. It turns a couple around, and they stay together. Handy when somebody’s facing out.",
    ways: [
      { setup: [TWO, SLIDE, PASS], call: c("california-twirl"), before: "They’re all facing out.", after: "Facing in again. Nobody changed who they’re with, or the sequence." },
      { setup: [FOUR, PASS], call: c("california-twirl", "outsides"), before: "Only the outsides are facing out this time.", after: "Two couples in the middle, and two behind them. So it’s Centers for the next one." },
    ],
  },
  {
    id: "dive-thru", name: "Dive Thru", tell: "Dive Thru. It’s a Pass Thru with an arch, and then the ones facing out California Twirl. All in one call.",
    ways: [
      { setup: [FOUR], call: c("dive-thru"), before: "The centers make the arch, and the outsides dive in.", after: "Now only the centers have somebody to dance with, so it’s Centers for the next one." },
    ],
  },
  {
    id: "wheel-and-deal", name: "Wheel and Deal", tell: "Wheel and Deal. When they’re in lines facing out, it brings them back in, one couple behind another.",
    ways: [
      { setup: [TWO, SLIDE, PASS], call: c("wheel-and-deal"), before: "All eight are facing out.", after: "Two couples facing in the middle, and two behind them. It’s Centers for the next one." },
    ],
  },
];
/** The first four are a Chicken Plucker's, and the rest can wait until after some music. */
export const PLUCKERS = 4;
/** All of them in the order he goes through them: a Chicken Plucker's, what else works from there, the rest of Mainstream, Plus, and the older calls. */
export const CHAPTERS: readonly Chapter[] = [{ name: "The Chicken Plucker’s moves", moves: FIRST_NINE.slice(0, PLUCKERS) }, { name: "Stars, slides and twirls", moves: FIRST_NINE.slice(PLUCKERS) }, ...MAINSTREAM, ...PLUS, ...OLDER];
export const MOVES: readonly Move[] = CHAPTERS.flatMap((ch) => ch.moves);
const countOf = (chapters: readonly Chapter[]): number => chapters.reduce((n, ch) => n + ch.moves.length, 0);
/** How many there are before Plus, and by the end of it. */
export const BASICS = MOVES.length - countOf(OLDER) - countOf(PLUS);
export const THROUGH_PLUS = MOVES.length - countOf(OLDER);
/** The lesson a call's in, and which of its ways is that call: one of its own, or one it's taught along with. */
export function lessonWith(id: SquareCall["call"]): { readonly move: number; readonly way: number } | null {
  const own = MOVES.findIndex((m) => m.id === id);
  const move = own >= 0 ? own : MOVES.findIndex((m) => m.ways.some((w) => w.call.call === id));
  return move < 0 ? null : { move, way: own >= 0 ? 0 : MOVES[move]?.ways.findIndex((w) => w.call.call === id) ?? 0 };
}
export const chapterOf = (n: number): Chapter | null => { const move = MOVES[n]; return CHAPTERS.find((ch) => move !== undefined && ch.moves.includes(move)) ?? null; };
/** What he'd call to get them home while a move's being learned: what they know, and a few that bring people back round to face. A finish isn't one: he says that when it's right, and never on the way to something else. */
export const HOMEWARD: readonly string[] = ["bend-the-line", "california-twirl", "dive-thru", "pass-thru", "right-and-left-thru", "slide-thru", "square-thru", "star-thru", "trade-by", "wheel-and-deal"];
/** And once they're past the first nine, what gets them out of waves, two-faced lines, columns, diamonds and a thar. */
const FURTHER: readonly string[] = [...HOMEWARD, "all-8-spin-the-top", "circulate", "double-pass-thru", "extend", "ferris-wheel", "flip-the-diamond", "ladies-chain", "lead-right", "recycle", "run", "shoot-the-star", "slip-the-clutch", "swing", "swing-thru", "u-turn-back"].sort();
export const homewardFor = (n: number): readonly string[] => (n < FIRST_NINE.length ? HOMEWARD : FURTHER);

export interface Learning { readonly move: number; /** Which way they're on; past the last, they're by themselves. */ readonly way: number; /** The ways they've got home with it by themselves. */ readonly homes: readonly string[]; /** They went the same way again. */ readonly again: boolean }
export const FIRST: Learning = { move: 0, way: 0, homes: [], again: false };
export const HOMES = 2;
/** A Sweep a Quarter goes on the way they were turning, whichever that is. */
export const isLike = (a: SquareCall, b: SquareCall): boolean => a.call === b.call && a.who === b.who && a.count === b.count && (a.way === b.way || a.call === "sweep-a-quarter") && a.into === b.into && a.face === b.face && a.with === b.with;
const IN_ALL: readonly SquareCall[] = [FOUR, TWO, c("right-and-left-thru"), PASS, BY, c("allemande-left"), c("right-and-left-grand")];

/** Out of what's legal, what they have while it's this move: the Chicken Plucker's calls, and this one's every way with what sets it up and what he says comes next. */
export function inMove(move: Move, legal: readonly Danced[], home: boolean, grand: boolean): readonly Danced[] {
  const all = [...IN_ALL, ...move.ways.flatMap((w) => [...w.setup, w.call, ...(w.next ?? [])])];
  // From home it's no lesson, unless that's where one of its ways starts.
  const begins = move.ways.some((w) => (w.setup[0] ?? w.call).call === "allemande-left");
  return legal.filter(({ call }) => all.some((a) => isLike(call, a)) && (call.call !== "right-and-left-grand" || (grand && !home)) && (call.call !== "allemande-left" || !home || begins));
}
const written = (calls: readonly SquareCall[]): string => calls.filter(({ call, count }) => call !== "promenade" || count !== undefined).map(({ call, who, count, way, into, face, with: whom }) => [call, who, count, way, into, face, whom].filter((x) => x !== undefined).join(" ")).join(", ");
/** Everybody's home, by these calls: on to the next way once it's been in one, and then a different way home each time. */
export function homeWith(l: Learning, calls: readonly SquareCall[]): Learning {
  const move = MOVES[l.move];
  if (move === undefined) return l;
  const way = move.ways[l.way];
  if (way !== undefined) return calls.some((call) => isLike(call, way.call)) ? { ...l, way: l.way + 1 } : l;
  if (!calls.some((call) => call.call === move.id || move.ways.some((w) => isLike(call, w.call)))) return { ...l, again: false };
  const how = written(calls);
  return l.homes.includes(how) ? { ...l, again: true } : { ...l, homes: [...l.homes, how], again: false };
}
/** The next call of the way home he told them, for as long as they've gone by it. `since` is what they've called since home. */
export function asHeSaid(way: Way, since: readonly SquareCall[]): SquareCall | null {
  const at = since.findIndex((call, i) => i === way.setup.length && isLike(call, way.call));
  if (at < 0) return null;
  const then = since.slice(at + 1);
  return then.every((call, i) => { const said = way.next?.[i]; return said !== undefined && isLike(call, said); }) ? way.next?.[then.length] ?? null : null;
}
/** Whether they've only called what sets this way up. A star they wait in goes on round, so how far isn't looked at. */
export const isSetUp = (way: Way, since: readonly SquareCall[]): boolean => since.length === way.setup.length && way.setup.every((s, i) => s.call === since[i]?.call && s.who === since[i].who);
/** What he says is next, after they've got home with this one. */
export function whatsNext(n: number): string {
  const [next, chapter] = [MOVES[n + 1], chapterOf(n + 1)];
  if (next === undefined || chapter === null) return "That’s every move there is. You can call a whole dance now!";
  if (n + 1 === PLUCKERS) return "That’s every move in a Chicken Plucker. There’s the rest of Mainstream and Plus to come, or we can put some music on.";
  if (n + 1 === BASICS) return "And that’s Mainstream, all of it. Plus starts with waves.";
  if (n + 1 === THROUGH_PLUS) return "That’s every move through Plus. You can call a whole dance now! There are some older calls too, if your dancers know them.";
  return chapter === chapterOf(n) ? `Ready for ${next.name}?` : `Next up: ${chapter.name.charAt(0).toLowerCase()}${chapter.name.slice(1)}.`;
}
