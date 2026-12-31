/**
 * 🧪 Calling by voice on `#squares`: one pure reducer (ADR-0065), 2026-12-29.
 *
 * - **Facts**: every call taken from what was said (`taken`), in order. The screen adds each new one to the line, and
 *   says if it's taken back out. And a log of everything said and what became of it, which outlives the microphone.
 * - **Managed position**: whether it's listening, the utterance in progress, and the last thing worth telling the caller.
 *
 * **When a call is taken.** The recogniser guesses as it goes, and its final answer can come many seconds late (10-30 (10)). So a call
 * is taken when another follows it, or when the words have stood still for {@link patience}, which the screen times, or on
 * the final. Once taken it stays taken: a later guess that changes an early word mustn't dance it again. The new
 * guess is lined up on the last call taken, and only what comes after that is new.
 *
 * **Carry-over.** Safari can start a result with the last final's words, or send them again by themselves (10-29). The first is dropped
 * by `dropCarry`. The second is dropped if it comes within {@link ECHO} of the final: nobody says a call again that fast.
 */
import { formationOf, isHome, type Danced, type FormationId, type SquareCall, type SquareSet, type Who } from "square-one";
import type { Moment } from "../timing/timing";
import { byQuarters, asCall, hearForFloor, isFloorCall, leftover, nameOf, nearest, onOffer, wordsOf, type Heard, type How, type Learned, type Offers } from "./floor-calls";
import { early, leadOf, STANDING, type Floor, type Lead } from "./lead";
import { dropCarry, rename } from "./voice-test-session";

/** How long the words stand still before a call is taken (ms): about a beat, and longer for a Square Thru nobody's said a number for. */
export const patience = (last: Heard | undefined, pause = PAUSE): number => (last !== undefined && (last.id === "swing" ? last.with === undefined : (last.id === "square-thru" || byQuarters(last.id)) && last.count === null) ? 2 * pause : pause);
/** What it is for somebody it hasn't learned (ms). */
export const PAUSE = 450;
export const ECHO = 800;

/** Why the microphone stopped, or won't start. */
export type Trouble = "none-here" | "blocked" | "speech-off" | "offline" | "stopped";
export type Note =
  | { readonly kind: "not-here"; readonly heard: Heard }
  | { readonly kind: "not-danced"; readonly name: string }
  | { readonly kind: "who"; readonly heard: Heard; readonly could: readonly Danced[] }
  | { readonly kind: "no-call"; readonly text: string }
  | { readonly kind: "trouble"; readonly trouble: Trouble };

/** Something said, and what became of it. */
export interface Said {
  readonly n: number;
  readonly words: string;
  /** When it was first written down (ms). */
  readonly at: number;
  readonly how: How | null;
  readonly became:
    | { readonly kind: "taken"; readonly danced: Danced; /** Null for the first ones from home, which nobody minds being given together. */ readonly lead: Lead | null; readonly back: boolean }
    | { readonly kind: "not-here"; readonly heard: Heard; readonly formation: FormationId | null }
    | { readonly kind: "not-danced"; readonly name: string }
    | { readonly kind: "who"; readonly heard: Heard }
    /** Close to a call, but not close enough; and talk, which isn't. */
    | { readonly kind: "nearly"; readonly like: string }
    | { readonly kind: "talk" };
}
type Miss = Omit<Said, "n">;
/** Words this close to a call by sound were probably meant for one. */
const NEARLY = 0.45;
/** As much as the log keeps. */
const KEPT = 500;

interface Utterance {
  /** Where the calls before it leave the set. */
  readonly start: SquareSet;
  readonly text: string;
  /** When each word was first written down, or whatever stood in its place (ms). */
  readonly words: readonly number[];
  /** Every call in it so far, and how many of those are settled: up to the last one taken. One that couldn't be danced stays open, since it may be the start of one that can ("swing", then "swing thru"). */
  readonly calls: readonly Timed[];
  readonly dealt: number;
  /** Those that couldn't be danced since the last one taken. They're only for sure when it's over. */
  readonly missed: readonly Miss[];
  /** It began with everybody standing at home. */
  readonly home: boolean;
}
type Timed = Heard & { readonly at: number };
export interface Calling {
  readonly on: boolean;
  readonly now: Utterance | null;
  readonly taken: readonly Danced[];
  readonly note: Note | null;
  readonly lastFinal: { readonly text: string; readonly at: number } | null;
  readonly log: readonly Said[];
  /** How many have ever been logged, so that each has a number of its own. */
  readonly logged: number;
}
export const NOT_CALLING: Calling = { on: false, now: null, taken: [], note: null, lastFinal: null, log: [], logged: 0 };
const kept = ({ log, logged }: Calling) => ({ log, logged });
const logging = (s: Calling, more: readonly Miss[]): Calling => (more.length === 0 ? s : { ...s, log: [...s.log, ...more.map((m, i) => ({ ...m, n: s.logged + i }))].slice(-KEPT), logged: s.logged + more.length });

export type CallingAction =
  | { readonly type: "start" }
  | { readonly type: "stop"; readonly trouble?: Trouble }
  /** `stand` is where the set will be once everything already in the line's been danced. */
  | { readonly type: "heard"; readonly text: string; readonly final: boolean; readonly at: number; readonly stand: SquareSet; readonly floor?: Floor }
  | { readonly type: "still"; readonly at: number; readonly stand: SquareSet; readonly floor?: Floor }
  /** Calls taken back out of the line before they were danced. */
  | { readonly type: "back"; readonly calls: readonly Danced[] }
  | { readonly type: "clear-log" };

/** Calls heard and not yet dealt with. */
export const pending = ({ now }: Calling): readonly Heard[] => now?.calls.slice(now.dealt) ?? [];

const same = (a: Heard | undefined, b: Heard | undefined): boolean => a !== undefined && b !== undefined && a.id === b.id;
/** How far into a new reading the calls already dealt with go. */
export function dealtIn(before: readonly Heard[], dealt: number, calls: readonly Heard[]): number {
  if (dealt === 0) return 0;
  if (before.slice(0, dealt).every((c, i) => same(c, calls[i]))) return dealt;
  // The reading's changed. The last one dealt with, nearest to where it was, still marks the place.
  const last = before[dealt - 1];
  const at = calls.map((c, i) => (same(last, c) ? i + 1 : 0)).filter((i) => i > 0).sort((a, b) => Math.abs(a - dealt) - Math.abs(b - dealt))[0];
  return at ?? Math.min(dealt, calls.length);
}

/** What the page brings to it: what's on offer, what this voice has taught it, how slow the phone is to write (ms), and how long a call takes (beats). */
export interface Knows { readonly offers: Offers; readonly learned?: readonly Learned[]; readonly lag?: number; readonly length?: (from: SquareSet, danced: Danced) => number; /** Whose turn it still is there, heads' or sides'. */ readonly turn?: (at: SquareSet) => Who | null; /** When it's best to start saying a call, and in how many beats it's said. */ readonly moment?: (call: SquareCall) => Moment & { readonly words: number } }
/** When they began on the word at `begins`, going by when it was written (ms), or null if it was only written along with the end of the call. */
const beganAt = (words: readonly number[], { begins, at }: { readonly begins: number; readonly at: number }): number | null => { const first = words[begins]; return first !== undefined && first < at ? first : null; };
/** When whatever's being said now, and hasn't been taken, was first written down (ms), or null if there's nothing. */
export const speakingSince = ({ now }: Calling): number | null => (now === null ? null : now.words[now.calls[now.dealt - 1]?.ends ?? 0] ?? null);

/** Deals with the calls as far as `upTo`: takes the ones that fit, and says what's wrong with the last that didn't. */
function deal(s: Calling, { stand, at: when, floor = STANDING }: { readonly stand: SquareSet; readonly at: number; readonly floor?: Floor }, upTo: number, { offers, lag = 0, length = () => 0, turn = () => null, moment }: Knows): Calling {
  if (s.now === null || upTo <= s.now.dealt) return s;
  const taken = [...s.taken];
  const log: Miss[] = [];
  let missed: Miss[] = [];
  let at = stand;
  let note: Note | null = null;
  let { dealt } = s.now;
  let before = { calls: 0, beats: 0 };
  for (const [i, heard] of s.now.calls.slice(s.now.dealt, upTo).entries()) {
    // They're promenading home already, by themselves, out of a Right and Left Grand; unless it's the caller who has them at home by then, and wants them to go round.
    const last = taken.at(-1);
    if (heard.id === "promenade" && heard.who === null && heard.into === undefined && !floor.idle && isHome(at) && (last === undefined || !isHome(last.after))) { dealt = s.now.dealt + i + 1; continue; }
    const now = offers(at);
    const danced = onOffer(heard, now, turn(at));
    const said = { words: heard.words, at: heard.at, how: heard.how };
    if (danced !== null) {
      // The words were written down `lag` after they were said. If the whole call was written at once, they'd been saying it for a beat a word before that.
      const best = moment?.(danced.call);
      const began = beganAt(s.now.words, heard);
      const lead = s.now.home ? null : leadOf(floor, before, (when - (began ?? heard.at) + lag) / 1000 + (began === null ? (best?.words ?? 0) * floor.beat : 0), best);
      log.push(...missed, { ...said, became: { kind: "taken", danced, lead, back: false } });
      missed = [];
      taken.push(danced);
      before = { calls: before.calls + 1, beats: before.beats + length(at, danced) };
      at = danced.after;
      note = null;
      dealt = s.now.dealt + i + 1;
      continue;
    }
    const could = now.filter(({ call }) => call.call === heard.id);
    if (asCall(heard) === null) { note = { kind: "not-danced", name: nameOf(heard.id) }; missed.push({ ...said, became: note }); }
    else if (heard.who === null && could.length > 1 && heard.id !== "square-thru" && heard.id !== "swing") { note = { kind: "who", heard, could }; missed.push({ ...said, became: { kind: "who", heard } }); }
    else { note = { kind: "not-here", heard }; missed.push({ ...said, became: { kind: "not-here", heard, formation: formationOf(at) } }); }
  }
  return { ...logging(s, log), taken, note, now: { ...s.now, dealt, missed } };
}

/** What was said that isn't in any call: nearly one, or talk. */
function strayed(text: string, calls: readonly Heard[], at: number): readonly Miss[] {
  const words = leftover(text, calls);
  if (words === "") return [];
  const like = nearest(words.split(" "), isFloorCall);
  return [{ words, at, how: null, became: like !== null && like.d <= NEARLY ? { kind: "nearly", like: like.id } : { kind: "talk" } }];
}

export const calling = (knows: Knows) => (s: Calling, a: CallingAction): Calling => {
  switch (a.type) {
    case "start": return { ...NOT_CALLING, ...kept(s), on: true };
    case "stop": return { ...NOT_CALLING, ...kept(logging(s, s.now?.missed ?? [])), note: a.trouble === undefined ? null : { kind: "trouble", trouble: a.trouble } };
    case "still": return s.now === null ? s : deal(s, a, s.now.calls.length, knows);
    case "back": return { ...s, taken: s.taken.filter((d) => !a.calls.includes(d)), log: s.log.map((x) => (x.became.kind === "taken" && a.calls.includes(x.became.danced) ? { ...x, became: { ...x.became, back: true } } : x)) };
    case "clear-log": return { ...s, log: [] };
    case "heard": {
      if (!s.on) return s;
      const last = s.lastFinal;
      const echo = s.now === null && last !== null && a.at - last.at < ECHO && a.text === last.text;
      const { text } = echo ? { text: "" } : dropCarry(a.text, last?.text ?? "");
      if (text.trim() === "") return s;
      const start = s.now?.start ?? a.stand;
      const calls = rename<Heard>(s.now?.calls ?? [], hearForFloor(text, start, knows.offers, knows.learned, knows.turn), a.at);
      const dealt = dealtIn(s.now?.calls ?? [], s.now?.dealt ?? 0, calls);
      const home = s.now?.home ?? (a.floor ?? STANDING).home;
      const was = s.now?.words ?? [];
      const words = [...was, ...wordsOf(text).slice(was.length).map(() => a.at)];
      const read: Calling = { ...s, note: s.now === null ? null : s.note, now: { start, text, words, calls, dealt, missed: [], home } };
      if (!a.final) return deal(read, a, calls.length - 1, knows);
      const done = deal(read, a, calls.length, knows);
      const stray = strayed(text, calls, a.at);
      return { ...logging(done, [...(done.now?.missed ?? []), ...stray]), now: null, note: calls.length === 0 ? { kind: "no-call", text } : done.note, lastFinal: { text: a.text, at: a.at } };
    }
  }
};

/** Everything that was said, the last of it still open to another reading. */
export const everything = (s: Calling): readonly Said[] => [...s.log, ...(s.now?.missed ?? []).map((m, i) => ({ ...m, n: s.logged + i }))];
/** Whether the last call taken was given too far ahead, and by how much. */
export function tooEarly(s: Calling): { readonly by: number; readonly early: "early" | "stacked"; readonly danced: Danced } | null {
  const last = s.log.filter((x) => x.became.kind === "taken" && !x.became.back).at(-1)?.became;
  if (last?.kind !== "taken" || last.lead === null) return null;
  const how = early(last.lead);
  return how === "no" ? null : { by: Math.round(last.lead.ahead), early: how, danced: last.danced };
}
