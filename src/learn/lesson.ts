/**
 * 🧪 **Dancing it yourself** (2026-12-30, exploratory): the player and three others, or seven, and NPC Ryan calling. One reducer, `onBeat`, that the page runs every frame with
 * the band's beat and wherever the thumbs have been. Everything goes by square-one's rules, and one call goes on into the next. Pure.
 */
import { SQUARED_SET, type Danced, type SquareCallId, type SquareDancer, type SquareSet } from "square-one";
import { saying } from "../dance/called";
import { PHRASE, wordsOn } from "../timing/timing";
import type { Stroke } from "./thumbs";
import { NO_STRAY, saysDid, type Stray } from "./did";
import { askedOf, howTo, judge, NOTHING, type Asked, type Judged, type Want } from "./wants";
import { demoOf, taughtAs } from "./class-list";
import { START, US } from "./start";
import { toward } from "./way";
import { asMine, NONE_YET, type Mine } from "./mine";

/** What they start on, if they've not said: two that are one thing each for a thumb (Ryan, 2026-12-31). */
export const BEGIN_WITH = ["pass-thru", "u-turn-back"] as const satisfies readonly SquareCallId[];
export type Role = "boy" | "girl";
/** The couple nearer the middle, so that they're facing the other two. */
export const ME: Readonly<Record<Role, SquareDancer>> = { boy: US.find((k) => START[k].x < 2 && k.endsWith("b")) ?? "1b", girl: US.find((k) => START[k].x < 2 && k.endsWith("g")) ?? "1g" };

export interface Step extends Asked { readonly judged: Judged }
export interface Round { /** Nothing a thumb did before this counts for it: it was for the call before (beats). */ readonly open?: number; readonly danced: Danced; readonly start: number; readonly steps: readonly Step[]; readonly beats: number; readonly words: readonly string[] }
export type How = "star" | "late" | "missed";
export interface Last { readonly call: SquareCallId; readonly how: How; readonly says: string }
type Known = Readonly<Partial<Record<SquareCallId, number>>>;
/** What they'd like to learn: what four can dance, and what takes eight. */
export interface Moves { readonly four: readonly SquareCallId[]; readonly eight: readonly SquareCallId[] }
export interface Lesson {
  readonly role: Role;
  readonly moves: Moves;
  /** Whether the other four are here, and the beat they came in on, till they've got to their places. */
  readonly eight: boolean;
  readonly coming: number | null;
  readonly at: SquareSet;
  readonly round: Round | null;
  /** What's to be called before the one that's wanted, when it has to be from the start. */
  readonly route: readonly Danced[];
  readonly last: Last | null;
  /** Times in a row the same call's been missed. */
  readonly misses: number;
  /** How well each one's known: up with a star, and down with a miss. */
  readonly known: Known;
  /** The same for the part they aren't dancing. */
  readonly other: Known;
  /** What they do for each piece of the moves they've built. */
  readonly mine: Mine;
  /** How often each has been called, so that they take turns. */
  readonly times: Known;
  readonly stars: number;
  /** Whether he's asked if they'd like the other part. */
  readonly offer: "later" | "now" | "asked";
}
export const newLesson = (role: Role, moves: Moves = { four: BEGIN_WITH, eight: [] }, knows: Readonly<Record<Role, Known>> = { boy: {}, girl: {} }, mine: Mine = NONE_YET, /** They've come from one that takes eight. */ full = false): Lesson => {
  const s: Lesson = { role, moves, eight: false, coming: null, at: START, round: null, route: [], last: null, misses: 0, known: knows[role], other: knows[otherOf(role)], mine, times: {}, stars: 0, offer: "later" };
  // Or with nothing on their list that four can dance, everybody's there from the start.
  return (full || moves.four.length === 0) && moves.eight.length > 0 ? { ...s, eight: true, at: SQUARED_SET } : s;
};
export const otherOf = (role: Role): Role => (role === "boy" ? "girl" : "boy");
/** They tell the caller, and everybody goes back to where they started, with the other part's place for them. */
export const switched = (s: Lesson): Lesson => ({ ...s, role: otherOf(s.role), at: s.eight ? SQUARED_SET : START, round: null, route: [], last: null, misses: 0, known: s.other, other: s.known, times: {}, offer: "asked" });
export const staying = (s: Lesson): Lesson => (s.offer === "now" ? { ...s, offer: "asked" } : s);

/** Started within this of the beat, it's in time; the others wait that long for them, and then go without them (beats). */
export const GRACE = 1;
/** They can start this much before it (beats). */
export const EAGER = 1.5;
/** Quiet between two calls, with time to read how the last one went; more for a call they've not met (beats). */
const [REST, MORE] = [5, 7];
/** From this long before he starts to say it, he tells them about a call they've not met; until then, it's how the last one went (beats). */
export const ABOUT = 7;
/** It still counts, this much after it should've been done; and how long they're left looking at how it went wrong, before everybody goes back (beats). */
const [JUST, LOOK] = [0.2, 2];
/** The same call again, this many times altogether, and then something else. */
export const TURNS = 3;
/** Stars before he asks about the other part. */
export const ENOUGH = 8;

/** Known well enough to have the others in. */
const WELL = 2;
/** How long the other four take to walk in (beats). */
export const WALK_IN = 12;
const readyForMore = ({ eight, moves, known }: Lesson): boolean => !eight && moves.eight.length > 0 && moves.four.every((id) => (known[id] ?? 0) >= WELL);
/** Which of their moves it's working towards: whichever they know least, taking turns. */
export function aimOf({ moves, eight, known, times, last }: Lesson): SquareCallId {
  const list = eight ? [...moves.eight, ...moves.four] : moves.four;
  const all = list.length > 0 ? list : BEGIN_WITH;
  const fresh = all.filter((id) => id !== last?.call);
  const [first] = [...(fresh.length > 0 ? fresh : all)].sort((a, b) => (known[a] ?? 0) - (known[b] ?? 0) || (times[a] ?? 0) - (times[b] ?? 0));
  return first ?? BEGIN_WITH[0];
}
function calledNext(s: Lesson, now: number): Lesson {
  const [first, ...route] = s.route;
  if (first !== undefined) return { ...s, route, round: roundFrom(s, first, now) };
  const aim = aimOf(s);
  const danced = toward(s.at, aim, s.eight, ME[s.role]);
  if (danced === null) return s;
  if (danced !== "none") return { ...s, round: roundFrom(s, danced, now) };
  // There's no way from here, so it's from the start, by the way the class goes. Two moves only a square does can be from two couples facing.
  const move = taughtAs(aim);
  if (move !== null && (s.eight || move.people === 4)) { const { before, danced: it } = demoOf(move); return { ...s, at: move.people === 8 ? SQUARED_SET : START, route: [...before, it] }; }
  const home = s.eight ? SQUARED_SET : START;
  return s.at === home ? { ...s, times: { ...s.times, [aim]: (s.times[aim] ?? 0) + 1 }, known: { ...s.known, [aim]: (s.known[aim] ?? 0) + 1 } } : { ...s, at: home };
}
function roundFrom(s: Lesson, danced: Danced, now: number): Round {
  const words = wordsOn(saying(danced.call));
  const ready = REST + words.length + (s.known[danced.call.call] === undefined ? MORE : 0);
  return roundOf(s, danced, words, Math.ceil((now + ready) / PHRASE) * PHRASE);
}
export function roundOf({ at, role, mine }: Pick<Lesson, "at" | "role" | "mine">, danced: Danced, words: readonly string[], start: number): Round {
  const steps = asMine(askedOf(at, danced, ME[role]), mine[role][danced.call.call]).map((a) => ({ ...a, judged: NOTHING }));
  return { danced, steps, words, beats: steps.at(-1)?.to ?? 0, start };
}

const capital = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);
export const howOf = ({ from, judged: { begun, done } }: Step, start: number): How => (done === null || begun === null ? "missed" : begun <= start + from + GRACE ? "star" : "late");
/** The part they've not done: it's the one they're on, or the one it all stopped at. */
export const undone = ({ steps }: Round): number => steps.findIndex((p) => p.judged.done === null);
export function saysOf(round: Round, again: boolean): { readonly how: How; readonly says: string } {
  const n = undone(round);
  const missed = round.steps[n];
  if (missed !== undefined) {
    const { want, drawn, judged: { wrong, did } } = missed;
    const which = round.steps.length === 1 ? "" : n === 0 ? "To start, " : n === round.steps.length - 1 ? "At the end, " : "In the middle, ";
    const fix = drawn !== undefined ? howTo(want, drawn) : wrong === "short" ? `keep your thumb curving ${want.way}, further round` : wrong === "moved" ? "you stay where you are and wait" : howTo(want);
    return { how: "missed", says: `${did === null ? "They went without you." : saysDid(did, wrong === "hand")} ${capital(`${which}${fix}`)}.${again ? " Let’s try that again." : ""}`.trim() };
  }
  return round.steps.some((p) => howOf(p, round.start) === "late") ? { how: "late", says: "You’ve got it! Start as I finish saying the call." } : { how: "star", says: "Right on the beat!" };
}
/** If they didn't get through it, everybody goes back to where it was called from, and it's called again. */
function finished(s: Lesson, round: Round, now: number): Lesson {
  const again = s.misses + 1 < TURNS;
  const { how, says } = saysOf(round, again);
  const { call } = round.danced.call;
  const stars = s.stars + (how === "star" ? 1 : 0);
  const after: Lesson = {
    ...s, round: null, stars, last: { call, how, says },
    ...(how === "missed" ? { misses: again ? s.misses + 1 : 0, route: again ? [round.danced, ...s.route] : [] } : { misses: 0, at: round.danced.after }),
    known: { ...s.known, [call]: Math.max(0, (s.known[call] ?? 0) + (how === "star" ? 1 : how === "missed" ? -1 : 0)) },
    times: { ...s.times, [call]: (s.times[call] ?? 0) + 1 },
    offer: s.offer === "later" && stars >= ENOUGH ? "now" : s.offer,
  };
  return how !== "missed" && readyForMore(after) ? { ...after, eight: true, coming: now, route: [] } : after;
}

/** The same lesson if nothing's changed. `hold` is while they're talking to him, or thinking about the other part: whatever's begun is danced, and nothing else is called. */
export function onBeat(s: Lesson, now: number, strokes: readonly Stroke[], hold: boolean): Lesson {
  const { round } = s;
  if (s.coming !== null) return now >= s.coming + WALK_IN ? { ...s, coming: null } : s;
  if (round === null) return hold ? s : calledNext(s, now);
  if (hold && now < round.start - round.words.length) return { ...s, round: null };
  const steps = judged(round, strokes, now);
  const on = steps === round.steps ? round : { ...round, steps };
  const stopped = steps[undone(on)];
  if (now >= round.start + (stopped === undefined ? round.beats : stopped.to + LOOK)) return finished(s, on, now);
  return on === round ? s : { ...s, round: on };
}
/** One part after another: there's no going on to the next till they've done this one. */
export function judged({ steps, start, open: opens = -Infinity }: Round, strokes: readonly Stroke[], now: number): readonly Step[] {
  let before = Math.max(start - EAGER, opens);
  let stuck = false;
  const next = steps.map((p, k) => {
    const [from, to] = [start + p.from, start + p.to];
    const open = k === 0 ? before : Math.max(before, from - 1);
    const waits = p.want.act === "wait";
    if (stuck) return p;
    if (p.judged.done !== null) { before = waits ? open : p.judged.done; return p; }
    // What they've done stands, right or wrong.
    if (p.judged.did !== null || now < open) { stuck = true; return p; }
    const j = judge(p.want, strokes.filter(({ points: [first] }) => first !== undefined && first.beat <= to + JUST), open, from, to, now, p.drawn);
    const it = j.done !== null && j.done > to + JUST ? { ...j, done: null } : j;
    if (it.done === null) stuck = true; else before = waits ? open : it.done;
    const was = p.judged;
    return it.begun === was.begun && it.done === was.done && it.wrong === was.wrong && it.u === was.u && it.did === was.did ? p : { ...p, judged: it };
  });
  return next.some((p, k) => p !== steps[k]) ? next : steps;
}

/** The beat the player's dancer sets off on in a part of it, if they've been told to. */
const sentOff = ({ from, want, judged: { begun, done, u } }: Step, start: number): number | null => (want.act === "wait" ? from : done !== null && u === 1 ? done - start : u > 0 && begun !== null ? begun - start : null);
/** Which part it is by now, and no further than the one they've not done. */
function partAt(round: Round, at: number): Step | null {
  const { steps } = round;
  const [n, k] = [undone(round), steps.findIndex(({ to }) => at < to)];
  return steps[n === -1 ? k : k === -1 ? n : Math.min(n, k)] ?? null;
}
/** How far through the call the others are. They wait for whoever's late, and make it up before the next part of it. If the player's not done it by then, that's as far as they go. */
export function danceBeat(round: Round, now: number): number {
  const at = now - round.start;
  if (at <= 0) return 0;
  const p = partAt(round, at);
  if (p === null) return round.beats;
  const off = sentOff(p, round.start);
  const late = off === null ? GRACE : Math.min(GRACE, Math.max(0, off - p.from));
  return p.from + Math.max(0, Math.min(1, (at - p.from - late) / (p.to - p.from - late))) * (p.to - p.from);
}
/** How far through it the player's own dancer is. They don't set off till they're told to, and with a finger on the floor they go no further than it has. */
export function myBeat(round: Round, now: number): number {
  const at = now - round.start;
  if (at <= 0) return 0;
  const p = partAt(round, at);
  if (p === null) return round.beats;
  const off = sentOff(p, round.start);
  if (off === null || p.judged.did !== null) return p.from;
  const set = Math.max(p.from, off);
  const part = set >= p.to ? 1 : Math.max(0, Math.min(1, (at - set) / (p.to - set)));
  return p.from + Math.min(part, p.judged.done === null && p.want.act !== "wait" ? p.judged.u : 1) * (p.to - p.from);
}
/** What they did that wasn't in the call. */
export const strayIn = ({ steps }: Round): Stray => steps.find((p) => p.judged.did !== null)?.judged.did ?? NO_STRAY;

/** What they're shown for the part that's on, or coming: from the first, only if they're late, and then not at all. */
export function hintNow({ round, known }: Lesson, now: number): Want | null {
  return round === null ? null : hintFor(round, known[round.danced.call.call] ?? 0, now);
}
export function hintFor(round: Round, level: number, now: number): Want | null {
  const p = round.steps.find(({ to, judged: { done } }) => now < round.start + to && done === null);
  if (p === undefined || level >= 4) return null;
  const from = round.start + p.from;
  return now >= (level < 2 ? from - 2 : from + 0.5) ? p.want : null;
}
/** He says how the last one went, who's coming in, and what a call is that they've not met. */
export const saidOf = ({ last, coming, round, known }: Lesson, now: number): string | null => (round !== null && (last === null || now >= round.start - round.words.length - ABOUT) && known[round.danced.call.call] === undefined && taughtAs(round.danced.call.call) !== null ? taughtAs(round.danced.call.call)?.line ?? null : coming !== null ? "You’ve got those! Here come four more, so we’re a full square." : last?.says ?? null);
/** The words of the steps, while they're new. */
export const stepsShown = ({ round, known }: Lesson): boolean => round !== null && (known[round.danced.call.call] ?? 0) < 3;
