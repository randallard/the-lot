/**
 * 🧪 Calling by voice on `#squares`: one pure reducer (ADR-0065), 2026-12-29.
 *
 * - **Facts**: every call taken from what was said (`taken`), in order. It only grows while the microphone's on; the screen adds
 *   each new one to the line.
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
import type { Danced, SquareSet } from "square-one";
import { asCall, hearForFloor, nameOf, onOffer, type Heard, type Learned, type Offers } from "./floor-calls";
import { dropCarry } from "./voice-test-session";

/** How long the words stand still before a call is taken (ms): about a beat, and longer for a Square Thru nobody's said a number for. */
export const patience = (last: Heard | undefined, pause = PAUSE): number => (last?.id === "square-thru" && last.count === null ? 2 * pause : pause);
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

interface Utterance {
  /** Where the calls before it leave the set. */
  readonly start: SquareSet;
  readonly text: string;
  /** Every call in it so far, and how many of those are settled: up to the last one taken. One that couldn't be danced stays open, since it may be the start of one that can ("swing", then "swing thru"). */
  readonly calls: readonly Heard[];
  readonly dealt: number;
}
export interface Calling {
  readonly on: boolean;
  readonly now: Utterance | null;
  readonly taken: readonly Danced[];
  readonly note: Note | null;
  readonly lastFinal: { readonly text: string; readonly at: number } | null;
}
export const NOT_CALLING: Calling = { on: false, now: null, taken: [], note: null, lastFinal: null };

export type CallingAction =
  | { readonly type: "start" }
  | { readonly type: "stop"; readonly trouble?: Trouble }
  /** `stand` is where the set will be once everything already in the line's been danced. */
  | { readonly type: "heard"; readonly text: string; readonly final: boolean; readonly at: number; readonly stand: SquareSet }
  | { readonly type: "still"; readonly stand: SquareSet };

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

/** Deals with the calls as far as `upTo`: takes the ones that fit, and says what's wrong with the last that didn't. */
function deal(s: Calling, stand: SquareSet, upTo: number, offers: Offers): Calling {
  if (s.now === null || upTo <= s.now.dealt) return s;
  const taken = [...s.taken];
  let at = stand;
  let note: Note | null = null;
  let { dealt } = s.now;
  for (const [i, heard] of s.now.calls.slice(s.now.dealt, upTo).entries()) {
    const now = offers(at);
    const danced = onOffer(heard, now);
    if (danced !== null) { taken.push(danced); at = danced.after; note = null; dealt = s.now.dealt + i + 1; continue; }
    const could = now.filter(({ call }) => call.call === heard.id);
    note = asCall(heard) === null ? { kind: "not-danced", name: nameOf(heard.id) } : heard.who === null && could.length > 1 && heard.id !== "square-thru" ? { kind: "who", heard, could } : { kind: "not-here", heard };
  }
  return { ...s, taken, note, now: { ...s.now, dealt } };
}

export const calling = (offers: Offers, learned: readonly Learned[] = []) => (s: Calling, a: CallingAction): Calling => {
  switch (a.type) {
    case "start": return { ...NOT_CALLING, on: true };
    case "stop": return { ...NOT_CALLING, note: a.trouble === undefined ? null : { kind: "trouble", trouble: a.trouble } };
    case "still": return s.now === null ? s : deal(s, a.stand, s.now.calls.length, offers);
    case "heard": {
      if (!s.on) return s;
      const last = s.lastFinal;
      const echo = s.now === null && last !== null && a.at - last.at < ECHO && a.text === last.text;
      const { text } = echo ? { text: "" } : dropCarry(a.text, last?.text ?? "");
      if (text.trim() === "") return s;
      const start = s.now?.start ?? a.stand;
      const calls = hearForFloor(text, start, offers, learned);
      const dealt = dealtIn(s.now?.calls ?? [], s.now?.dealt ?? 0, calls);
      const read: Calling = { ...s, note: s.now === null ? null : s.note, now: { start, text, calls, dealt } };
      if (!a.final) return deal(read, a.stand, calls.length - 1, offers);
      const done = deal(read, a.stand, calls.length, offers);
      return { ...done, now: null, note: calls.length === 0 ? { kind: "no-call", text } : done.note, lastFinal: { text: a.text, at: a.at } };
    }
  }
};
