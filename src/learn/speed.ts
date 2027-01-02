/**
 * 🧪 **A lesson danced at speed** (Ryan, 2027-01-01, exploratory): *"we need some practice at speed to keep people interested"*. Each call's said while they're still dancing the one before, and they go
 * straight from one into the other. Nobody stops for a mistake: the square carries on, they're back in their place for the next call, and only if they've lost it altogether does everybody square up
 * again. One reducer, `onSpeed`, that the page runs every frame with the band's beat. Pure.
 */
import { SQUARED_SET, type Danced, type SquareCall, type SquareCallId, type SquareSet } from "square-one";
import { saying } from "../dance/called";
import { PHRASE, WARNING, wordsOn } from "../timing/timing";
import { danceOne, LESSONS, whoWith, type Bit, type Where } from "./course";
import { EAGER, hintFor, judged, ME, roundOf, saysOf, undone, type Last, type Role, type Round } from "./lesson";
import { NONE_YET, type Mine } from "./mine";
import type { Stroke } from "./thumbs";
import type { Want } from "./wants";

type Known = Readonly<Partial<Record<SquareCallId, number>>>;
export interface Speed {
  readonly role: Role;
  readonly n: number;
  /** The new moves often, then everything they know, and then it's over. */
  readonly phase: "focus" | "mix" | "over";
  /** The stretch of `focus` they're on, or how many calls there have been in the mix. */
  readonly k: number;
  readonly at: SquareSet;
  /** Where they'll be when what's left of this stretch is danced. */
  readonly where: Where;
  readonly left: readonly SquareCall[];
  readonly lately: readonly Bit[];
  /** The last that was called, out of `left`. */
  readonly said: SquareCallId | null;
  readonly round: Round | null;
  /** Said while they're dancing the one before. */
  readonly next: Round | null;
  readonly last: Last | null;
  /** How many they've missed in a row. */
  readonly misses: number;
  /** They lost it, and everybody's gone back to their places. */
  readonly squaredUp: boolean;
  readonly danced: number;
  readonly stars: number;
  readonly known: Known;
  readonly mine: Mine;
  /** What the mix comes out of: the same number, the same dance. */
  readonly seed: number;
}
/** Calls in the mix: with only the two Allemandes there's just the one way to go, so it's short. At least this many, and then on till they're home. */
const [MIX, FIRST_MIX] = [14, 4];
/** Missed in a row before everybody squares up, and beats they've to get back to their places and look up. */
export const [LOST, WALK_BACK] = [4, 12];
const BEFORE_FIRST = 6;
/** A new lesson's own come up this many times as often as what they know already. */
const NEWER = 3;

export const newSpeed = (role: Role, n: number, seed: number, known: Known = {}, mine: Mine = NONE_YET): Speed =>
  ({ role, n, phase: "focus", k: 0, at: SQUARED_SET, where: "home", left: [], lately: [], said: null, round: null, next: null, last: null, misses: 0, squaredUp: false, danced: 0, stars: 0, known, mine, seed: seed >>> 0 });

/** What could be mixed in from where they are, the newest as often as `NEWER` says. */
const fits = (n: number, where: Where): readonly Bit[] => LESSONS.slice(0, n + 1).flatMap(({ mix }, k) => mix.filter((b) => b.from === where).flatMap((b) => Array.from({ length: k === n ? NEWER : 1 }, () => b)));
function mixed(s: Speed): Speed {
  const all = fits(s.n, s.where);
  // Nobody's asked for the same thing twice running, and what's only just been danced waits its turn.
  const next = all.filter((b) => b.calls[0]?.call !== s.said);
  const fresh = next.filter((b) => !s.lately.includes(b));
  const from = fresh.length > 0 ? fresh : next.length > 0 ? next : all;
  const seed = (Math.imul(s.seed, 1664525) + 1013904223) >>> 0;
  const b = from[Math.floor((seed / 2 ** 32) * from.length)];
  return b === undefined ? { ...s, phase: "over" } : { ...s, seed, left: b.calls, where: b.to, lately: [b, ...s.lately].slice(0, 2), k: s.k + b.calls.length };
}
/** On to the next stretch, when this one's all called. */
function more(s: Speed): Speed {
  if (s.left.length > 0 || s.phase === "over") return s;
  const { focus } = LESSONS[s.n] ?? { focus: [] };
  if (s.phase === "focus") {
    const b = focus[s.k];
    return b === undefined ? more({ ...s, phase: "mix", k: 0 }) : { ...s, left: b.calls, where: b.to, k: s.k + 1 };
  }
  // Nobody can walk home till they've met the Promenade.
  const ends = s.n < 2 ? s.where !== "home" : s.where === "home";
  return s.k >= (s.n === 0 ? FIRST_MIX : MIX) && ends ? { ...s, phase: "over" } : mixed(s);
}
/** While it's new he says who it's with, as a caller would; after that, they've to know. */
function wordsFor(s: Speed, danced: Danced): readonly string[] {
  const whose = s.phase === "focus" && (["allemande-left", "allemande-right", "dosado", "swing"] as readonly SquareCallId[]).includes(danced.call.call) ? whoWith(danced, ME[s.role])?.is ?? null : null;
  return wordsOn(`${saying(danced.call)}${whose === null ? "" : ` your ${whose}`}`);
}
/** The next call from `at`, started when `when` says for so many words. */
function callOne(s: Speed, at: SquareSet, when: (words: number) => number): readonly [Speed, Round | null] {
  const on = more(s);
  const [call, ...left] = on.left;
  if (call === undefined) return [on, null];
  const danced = danceOne(at, call);
  const words = wordsFor(on, danced);
  return [{ ...on, left, said: call.call }, roundOf({ ...on, at }, danced, words, when(words.length))];
}
/** It's said so that they step off as the last one ends, or a moment after if that was too short to say it in. */
const after = (round: Round) => (words: number): number => Math.ceil(Math.max(round.start + round.beats, round.start + Math.max(WARNING, words)));
const withNext = (s: Speed): Speed => {
  if (s.round === null || s.next !== null || s.phase === "over") return s;
  const [on, next] = callOne(s, s.round.danced.after, after(s.round));
  return { ...on, next };
};

function begin(s: Speed, now: number): Speed {
  const [on, round] = callOne(s, s.at, (words) => Math.ceil((now + words + (s.squaredUp ? WALK_BACK : BEFORE_FIRST)) / PHRASE) * PHRASE);
  return withNext({ ...on, round });
}
/** The last stretch they came to that starts from home. */
const fromHome = ({ n, k }: Speed): number => Math.max(0, (LESSONS[n]?.focus ?? []).slice(0, k).map((b) => b.from).lastIndexOf("home"));
/** How it went, and straight on. */
function onward(s: Speed, round: Round, hold: boolean): Speed {
  const { how, says } = saysOf(round, false);
  const { call } = round.danced.call;
  const misses = how === "missed" ? s.misses + 1 : 0;
  const scored: Speed = {
    ...s, misses, squaredUp: false, at: round.danced.after, danced: s.danced + 1, stars: s.stars + (how === "star" ? 1 : 0), last: { call, how, says },
    known: { ...s.known, [call]: Math.max(0, (s.known[call] ?? 0) + (how === "star" ? 1 : how === "missed" ? -1 : 0)) },
  };
  if (s.next === null) return { ...scored, round: null, phase: "over" };
  // From home again, from the start of what they were on.
  if (misses >= LOST) return { ...scored, round: null, next: null, left: [], lately: [], at: SQUARED_SET, where: "home", misses: 0, squaredUp: true, k: s.phase === "focus" ? fromHome(s) : s.k };
  if (hold) return { ...scored, round: null, next: null, left: [s.next.danced.call, ...s.left] };
  // What finished this one isn't the start of the next; but if they never did it, whatever they're doing by the end is for what's coming.
  const open = undone(round) === -1 ? Math.max(...round.steps.map((p) => p.judged.done ?? 0)) + 0.1 : round.start + round.beats - EAGER;
  return withNext({ ...scored, round: { ...s.next, open }, next: null });
}

/** The same one if nothing's changed. `hold` is while they're looking at something else: they finish what's been called, and wait. */
export function onSpeed(s: Speed, now: number, strokes: readonly Stroke[], hold: boolean): Speed {
  if (s.phase === "over" && s.round === null) return s;
  const { round } = s;
  if (round === null) return hold ? s : begin(s, now);
  if (hold && now < round.start - round.words.length) return { ...s, round: null, next: null, left: [round.danced.call, ...(s.next === null ? [] : [s.next.danced.call]), ...s.left], phase: s.phase === "over" ? "mix" : s.phase };
  const steps = judged(round, strokes, now);
  const on = steps === round.steps ? round : { ...round, steps };
  if (now >= round.start + round.beats) return onward(s, on, hold);
  return on === round ? s : { ...s, round: on };
}
/** The band's started again, and its beats with it. */
export const fromTheTop = (s: Speed): Speed => (s.round === null ? s : { ...s, round: null, next: null, left: [s.round.danced.call, ...(s.next === null ? [] : [s.next.danced.call]), ...s.left], phase: s.phase === "over" ? "mix" : s.phase });

/** The one whose words are up: the next, from when he starts to say it. */
export const calledNow = ({ round, next }: Speed, now: number): Round | null => (next !== null && now >= next.start - Math.max(WARNING, next.words.length) ? next : round);
/** These go one way or the other by who's beside them, so they're shown for as long as they're new. */
const BOTH_WAYS: ReadonlySet<SquareCallId> = new Set<SquareCallId>(["u-turn-back"]);
/** What to do with a thumb now: for the call they're on, or once that's done, or the next is being said, for the next. */
export function hintAt(s: Speed, now: number): { readonly want: Want; readonly round: Round } | null {
  const { round, next, known } = s;
  const on = round !== null && undone(round) === -1 && next !== null ? next : calledNow(s, now);
  const id = on?.danced.call.call;
  const level = id === undefined ? 0 : known[id] ?? 0;
  const want = on === null || id === undefined ? null : hintFor(on, s.phase === "focus" && BOTH_WAYS.has(id) ? Math.min(1, level) : level, now);
  return on === null || want === null ? null : { want, round: on };
}
/** Good enough to go on: most of them done, and half of them on the beat. */
export const wentWell = ({ stars, danced }: Speed): boolean => stars * 2 >= danced;
