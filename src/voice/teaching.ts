/**
 * 🧪 Teaching the page somebody's voice (2026-12-29): ten calls, said as they're shown. One pure reducer; times are passed in.
 *
 * The browser's recogniser can't be trained, but what it writes for one person on one phone can be learned. Three things are:
 * - **Spellings.** A call it didn't hear is asked for again, and what was written is kept as a way that call is spelled, if
 *   {@link spelling} finds it safe.
 * - **Lag**, from the end of talking to the call being written down: the median.
 * - **Pause.** While somebody's still saying a call, the words can stand still at something else that's a call ("square thru
 *   two", then "three"). The longest of those is how long to wait.
 */
import { PLUS, SQUARED_SET } from "square-one";
import { PAUSE } from "./calling-session";
import { COUNTS, hearForFloor, isFloorCall, nearest, wordsOf, whoAt, type Heard, type Learned } from "./floor-calls";
import type { Voice } from "./voice-profile";
import type { Who } from "square-one";

export interface Prompt { readonly say: string; readonly id: string; readonly who: Who | null; readonly count: number | null }
const p = (say: string, id: string, who: Who | null = null, count: number | null = null): Prompt => ({ say, id, who, count });
/** The ones phones got wrong in October and December, and an easy one to begin with. */
export const TEN: readonly Prompt[] = [
  p("Star Thru", "star-thru"), p("Allemande Left", "allemande-left"), p("Swing Thru", "swing-thru"), p("Bend the Line", "bend-the-line"), p("Heads Square Thru 3", "square-thru", "heads", 3),
  p("Right and Left Thru", "right-and-left-thru"), p("Dosado", "dosado"), p("Wheel and Deal", "wheel-and-deal"), p("Touch a Quarter", "touch-a-quarter"), p("Boys Run", "run", "boys"),
];

interface Result { readonly text: string; readonly at: number }
/** One go at one call. */
export interface Try { readonly prompt: Prompt; readonly text: string; readonly heard: boolean; readonly lag: number | null; /** The longest the words stood still at some other call (ms). */ readonly stood: number }
export interface Teaching {
  readonly tries: readonly Try[];
  readonly learned: readonly Learned[];
  /** Which of the ten, and whether it's the second go. */
  readonly at: number;
  readonly again: boolean;
  readonly results: readonly Result[];
  readonly quiet: number | null;
  /** What the go before was written as, while the recogniser may still add to it or send it again. */
  readonly before: { readonly text: string; readonly open: boolean; readonly at: number } | null;
}
export const NOT_TAUGHT: Teaching = { tries: [], learned: [], at: 0, again: false, results: [], quiet: null, before: null };
export type TeachingAction =
  | { readonly type: "wrote"; readonly text: string; readonly final: boolean; readonly at: number }
  | { readonly type: "quiet"; readonly at: number }
  /** Nothing more has come for a while. */
  | { readonly type: "still"; readonly at: number }
  | { readonly type: "skip" };

export const asking = (s: Teaching): Prompt | null => TEN[s.at] ?? null;
const nowhere = () => [];
const read = (text: string, learned: readonly Learned[]): readonly Heard[] => hearForFloor(text, SQUARED_SET, nowhere, learned);
const isIt = (prompt: Prompt, calls: readonly Heard[]): boolean => calls.length === 1 && calls[0]?.id === prompt.id && calls[0].who === prompt.who && calls[0].count === prompt.count;
export const heardNow = (s: Teaching): boolean => { const prompt = asking(s); return prompt !== null && isIt(prompt, read(s.results.at(-1)?.text ?? "", s.learned)); };

/** Further than this from the call by sound, it was probably something else that was said. */
export const UNLIKE = 0.6;
/** What was written, as a spelling of the call that was asked for; null when it isn't safe to learn. */
export function spelling({ id, who, count }: Prompt, text: string): Learned | null {
  let words = wordsOf(text);
  if (who !== null) {
    const said = whoAt(words, 0);
    if (said?.who !== who) return null;
    words = words.slice(said.n);
  }
  if (count !== null) {
    if (COUNTS[words.at(-1) ?? ""] !== count) return null;
    words = words.slice(0, -1);
  }
  const mine = nearest(words, (other) => other === id);
  // A Plus call that only sounds a little like it is no reason not to: what's asked for is Mainstream, and "squash route" for a Square Thru is some way from Chase Right.
  const other = nearest(words, (x) => x !== id && isFloorCall(x) && !PLUS.has(x));
  // One short word is too likely to turn up in talk, and anything that's nearer another call they dance, or has one spelled right in it, would be danced wrong.
  if (words.length === 0 || words.length > 5 || words.join("").length < 4 || mine === null || mine.d > UNLIKE) return null;
  if (other !== null && other.d <= mine.d) return null;
  if (read(words.join(" "), []).some((c) => c.id !== id && isFloorCall(c.id) && c.how !== "sound")) return null;
  return { id, words };
}

function finish(s: Teaching, open: boolean, at: number): Teaching {
  const prompt = asking(s);
  const last = s.results.at(-1);
  if (prompt === null || last === undefined) return s;
  const heard = heardNow(s);
  const named = s.results.find((r) => isIt(prompt, read(r.text, s.learned)));
  const stood = heard ? Math.max(0, ...s.results.map((r, i) => {
    const next = s.results[i + 1];
    const calls = read(r.text, s.learned);
    if (next === undefined || calls.length === 0 || isIt(prompt, calls)) return 0;
    // A Square Thru with no number yet is waited for twice as long already.
    return (next.at - r.at) / (calls.at(-1)?.id === "square-thru" && calls.at(-1)?.count === null ? 2 : 1);
  })) : 0;
  const lag = heard && named !== undefined && s.quiet !== null ? Math.max(0, named.at - s.quiet) : null;
  const more = heard ? null : spelling(prompt, last.text);
  const on = heard || s.again;
  return {
    tries: [...s.tries, { prompt, text: last.text, heard, lag, stood }],
    learned: more === null ? s.learned : [...s.learned, more],
    at: on ? s.at + 1 : s.at,
    again: !on,
    results: [],
    quiet: null,
    before: { text: last.text, open, at },
  };
}

/** The same words sent again this soon are the recogniser's doing (ms). */
const ECHO = 800;
/** What's new since the go before, which may still be at the front, and may have been put another way since. */
function fresh({ before }: Teaching, text: string, at: number): string {
  if (before === null) return text;
  if (!before.open) return text === before.text && at - before.at < ECHO ? "" : text;
  return text.split(/\s+/).slice(before.text.split(/\s+/).length).join(" ");
}

export function teach(s: Teaching, a: TeachingAction): Teaching {
  if (asking(s) === null) return s;
  switch (a.type) {
    case "quiet": return { ...s, quiet: a.at };
    case "still": return finish(s, true, a.at);
    case "skip": return { ...s, at: s.at + 1, again: false, results: [], quiet: null };
    case "wrote": {
      const text = fresh(s, a.text, a.at).trim();
      if (text === "") return a.final && s.before !== null ? { ...s, before: { ...s.before, open: false, at: a.at } } : s;
      const read = { ...s, results: s.results.at(-1)?.text === text ? s.results : [...s.results, { text, at: a.at }] };
      return a.final ? { ...finish(read, false, a.at), before: { text: a.text, open: false, at: a.at } } : read;
    }
  }
}

/** How many of the calls asked for were heard the first time, and in the end, counting what it's learned. */
export function score({ tries, learned }: Teaching): { readonly first: number; readonly now: number; readonly asked: number } {
  const calls = [...new Set(tries.map((t) => t.prompt))];
  const goes = (c: Prompt) => tries.filter((t) => t.prompt === c);
  return { first: calls.filter((c) => goes(c)[0]?.heard === true).length, now: calls.filter((c) => goes(c).some((t) => t.heard) || learned.some((l) => l.id === c.id)).length, asked: calls.length };
}
export function voiceOf(s: Teaching, name: string): Voice {
  const lags = s.tries.flatMap((t) => (t.lag === null ? [] : [t.lag])).sort((a, b) => a - b);
  const stood = Math.max(0, ...s.tries.map((t) => t.stood));
  // A fifth over the longest, and no quicker than usual: ten calls are too few to say it's safe.
  return { name, learned: s.learned, lag: lags[Math.floor(lags.length / 2)] ?? null, pause: Math.round(Math.min(2 * PAUSE, Math.max(PAUSE, stood * 1.2))) };
}
