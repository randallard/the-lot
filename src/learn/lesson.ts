/**
 * 🧪 **Dancing it yourself** (2026-12-30, exploratory): the player and three others, or seven, and NPC Ryan calling. One reducer, `onBeat`, that the page runs every frame with
 * the band's beat and wherever the thumbs have been. Everything goes by square-one's rules, and one call goes on into the next. Pure.
 */
import { SQUARED_SET, type Danced, type SquareCallId, type SquareDancer, type SquareSet } from "square-one";
import { saying } from "../dance/called";
import { PHRASE, wordsOn } from "../timing/timing";
import type { Stroke } from "./thumbs";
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
export interface Round { readonly danced: Danced; readonly start: number; readonly steps: readonly Step[]; readonly beats: number; readonly words: readonly string[] }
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
export const newLesson = (role: Role, moves: Moves = { four: BEGIN_WITH, eight: [] }, knows: Readonly<Record<Role, Known>> = { boy: {}, girl: {} }, mine: Mine = NONE_YET): Lesson => {
  const s: Lesson = { role, moves, eight: false, coming: null, at: START, round: null, route: [], last: null, known: knows[role], other: knows[otherOf(role)], mine, times: {}, stars: 0, offer: "later" };
  // With nothing on their list that four can dance, everybody's there from the start.
  return moves.four.length === 0 && moves.eight.length > 0 ? { ...s, eight: true, at: SQUARED_SET } : s;
};
export const otherOf = (role: Role): Role => (role === "boy" ? "girl" : "boy");
/** They tell the caller, and everybody goes back to where they started, with the other part's place for them. */
export const switched = (s: Lesson): Lesson => ({ ...s, role: otherOf(s.role), at: s.eight ? SQUARED_SET : START, round: null, route: [], last: null, known: s.other, other: s.known, times: {}, offer: "asked" });
export const staying = (s: Lesson): Lesson => (s.offer === "now" ? { ...s, offer: "asked" } : s);

/** Started within this of the beat, it's in time; the others wait that long for them, and then go (beats). */
export const GRACE = 1;
/** They can start this much before it (beats). */
const EAGER = 1.5;
/** Quiet between two calls, with time to read how the last one went; more for a call they've not met (beats). */
const [REST, MORE] = [5, 7];
/** From this long before he starts to say it, he tells them about a call they've not met; until then, it's how the last one went (beats). */
export const ABOUT = 7;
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
  const steps = asMine(askedOf(s.at, danced, ME[s.role]), s.mine[s.role][danced.call.call]).map((a) => ({ ...a, judged: NOTHING }));
  const ready = REST + words.length + (s.known[danced.call.call] === undefined ? MORE : 0);
  return { danced, steps, words, beats: steps.at(-1)?.to ?? 0, start: Math.ceil((now + ready) / PHRASE) * PHRASE };
}

const capital = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);
export const howOf = ({ from, judged: { begun, done } }: Step, start: number): How => (done === null || begun === null ? "missed" : begun <= start + from + GRACE ? "star" : "late");
function saysOf(round: Round): { readonly how: How; readonly says: string } {
  const hows = round.steps.map((p) => howOf(p, round.start));
  const n = hows.indexOf("missed");
  const missed = round.steps[n];
  if (missed !== undefined) {
    const { want, drawn, judged: { wrong } } = missed;
    const which = round.steps.length === 1 ? "" : n === 0 ? "To start, " : n === round.steps.length - 1 ? "At the end, " : "In the middle, ";
    const fix = drawn !== undefined ? howTo(want, drawn) : wrong === "short" ? `keep your thumb curving ${want.way}, further round` : wrong === "moved" ? "you stay where you are and wait" : howTo(want);
    return { how: "missed", says: `${wrong === null ? "They pulled you through! " : ""}${capital(`${which}${fix}`)}.` };
  }
  return hows.includes("late") ? { how: "late", says: "You’ve got it! Start as I finish saying the call." } : { how: "star", says: "Right on the beat!" };
}
function finished(s: Lesson, round: Round, now: number): Lesson {
  const { how, says } = saysOf(round);
  const { call } = round.danced.call;
  const stars = s.stars + (how === "star" ? 1 : 0);
  const after: Lesson = {
    ...s, at: round.danced.after, round: null, stars, last: { call, how, says },
    known: { ...s.known, [call]: Math.max(0, (s.known[call] ?? 0) + (how === "star" ? 1 : how === "missed" ? -1 : 0)) },
    times: { ...s.times, [call]: (s.times[call] ?? 0) + 1 },
    offer: s.offer === "later" && stars >= ENOUGH ? "now" : s.offer,
  };
  return readyForMore(after) ? { ...after, eight: true, coming: now, route: [] } : after;
}

/** The same lesson if nothing's changed. `hold` is while they're talking to him, or thinking about the other part: whatever's begun is danced, and nothing else is called. */
export function onBeat(s: Lesson, now: number, strokes: readonly Stroke[], hold: boolean): Lesson {
  const { round } = s;
  if (s.coming !== null) return now >= s.coming + WALK_IN ? { ...s, coming: null } : s;
  if (round === null) return hold ? s : calledNext(s, now);
  if (hold && now < round.start - round.words.length) return { ...s, round: null };
  if (now >= round.start + round.beats) return finished(s, { ...round, steps: judged(round, strokes, now) }, now);
  const steps = judged(round, strokes, now);
  return steps === round.steps ? s : { ...s, round: { ...round, steps } };
}
function judged({ steps, start }: Round, strokes: readonly Stroke[], now: number): readonly Step[] {
  let before = start - EAGER;
  const next = steps.map((p, k) => {
    const [from, to] = [start + p.from, start + p.to];
    const open = k === 0 ? before : Math.max(before, from - 1);
    // Waiting isn't done until the next thing starts, and they can be early for that as well.
    before = p.want.act === "wait" ? open : p.judged.done ?? open;
    // What they did in time stands, and so does what they didn't.
    if (now < open || p.judged.done !== null || now > to + 0.2) return p;
    const j = judge(p.want, strokes, open, from, to, now, p.drawn);
    if (j.done !== null && p.want.act !== "wait") before = j.done;
    if (j.begun === p.judged.begun && j.done === p.judged.done && j.wrong === p.judged.wrong) return p;
    return { ...p, judged: j };
  });
  return next.some((p, k) => p !== steps[k]) ? next : steps;
}

/** How far through the call the four of them are. They wait for whoever's late, and make it up before the next part of it. */
export function danceBeat({ steps, start, beats }: Round, now: number): number {
  const at = now - start;
  if (at <= 0) return 0;
  const p = steps.find(({ to }) => at < to);
  if (p === undefined) return beats;
  const { from, to, judged: { begun } } = p;
  const late = begun === null ? GRACE : Math.min(GRACE, Math.max(0, begun - start - from));
  return from + Math.max(0, (at - from - late) / (to - from - late)) * (to - from);
}

/** What they're shown for the part that's on, or coming: from the first, only if they're late, and then not at all. */
export function hintNow({ round, known }: Lesson, now: number): Want | null {
  if (round === null) return null;
  const level = known[round.danced.call.call] ?? 0;
  const p = round.steps.find(({ to, judged: { done } }) => now < round.start + to && done === null);
  if (p === undefined || level >= 4) return null;
  const from = round.start + p.from;
  return now >= (level < 2 ? from - 2 : from + 0.5) ? p.want : null;
}
/** He says how the last one went, who's coming in, and what a call is that they've not met. */
export const saidOf = ({ last, coming, round, known }: Lesson, now: number): string | null => (round !== null && (last === null || now >= round.start - round.words.length - ABOUT) && known[round.danced.call.call] === undefined && taughtAs(round.danced.call.call) !== null ? taughtAs(round.danced.call.call)?.line ?? null : coming !== null ? "You’ve got those! Here come four more, so we’re a full square." : last?.says ?? null);
/** The words of the steps, while they're new. */
export const stepsShown = ({ round, known }: Lesson): boolean => round !== null && (known[round.danced.call.call] ?? 0) < 3;
