/**
 * 🧪 **When each call of a dance was given** (2026-12-30), and what there is to say about it. The stars' rule (`voice/lead.ts`) says whether the dancers
 * could go straight on. Whether the words are on the beat is another matter, and only known for a voice with the music on.
 */
import { onTheBeat, type Lead } from "../voice/lead";
import { steadiness } from "../voice/syllables";

export interface CallTime {
  readonly by: "voice" | "button";
  /** Beats from starting to say it to the dancers finishing the one before, less than nothing if they already had, and the least and the most of those that's in time. */
  readonly ahead: number;
  readonly least: number;
  readonly most: number;
  /** How many calls were waiting to be danced, with this one. */
  readonly waiting: number;
  /** Where each syllable landed, in beats of the music before the dancers stepped off (so less than nothing). They step off on a beat. */
  readonly said?: readonly number[];
  /** The microphone was hearing the beat when nobody was calling, so what it heard then says nothing. */
  readonly drowned?: true;
}
export const timeOf = (by: CallTime["by"], lead: Lead | null): CallTime | null => (lead?.least === undefined || lead.most === undefined ? null : { by, ahead: round(lead.ahead), least: lead.least, most: round(lead.most), waiting: lead.waiting });
export const round = (n: number): number => Math.round(n * 100) / 100;

export type How = "on" | "late" | "early";
export const howTimed = (t: CallTime): How => (t.waiting > 0 && onTheBeat(t) ? "on" : t.waiting === 0 || t.ahead < t.least ? "late" : "early");
const beats = (n: number): string => { const whole = Math.max(1, Math.round(n)); return `${String(whole)} ${whole === 1 ? "beat" : "beats"}`; };
/** What to say under a call, if it wasn't in time. */
export function saysTime(t: CallTime): string | null {
  const how = howTimed(t);
  return how === "on" ? null : how === "early" ? `Given ${beats(t.ahead - t.most)} too soon.` : t.ahead <= -0.5 ? `They’d stood ${beats(-t.ahead)} when you started.` : `Started ${beats(t.least - t.ahead)} too late.`;
}

/** This close is on the beat, and this close is steady even if it's off it (beats, and how close `steadiness` says). */
const [ON, STEADY] = [0.18, 0.7];
/** Fewer than this, and it could be luck. */
const ENOUGH = 5;
export interface OnMusic { readonly calls: number; readonly on: number; readonly says: string }
/** Whether they start their calls on the music's beat. The first syllable is what counts: the light words after it fall between beats, as they should. */
export function onMusic(times: readonly (CallTime | null)[]): OnMusic | null {
  const firsts = times.flatMap((t) => { const first = t?.said?.[0]; return first === undefined ? [] : [first]; });
  if (times.filter((t) => t?.drowned === true).length > firsts.length) return { calls: 0, on: 0, says: "The microphone hears the music, so there’s no telling whether you’re on the beat. Headphones would help." };
  const how = steadiness(firsts);
  if (how === null) return null;
  const on = firsts.filter((b) => Math.abs(b - Math.round(b)) <= ON).length;
  const calls = firsts.length;
  const far = Math.abs(how.off) > 0.375 ? "about half a beat off it" : `about a quarter of a beat ${how.off > 0 ? "behind" : "ahead of"} it`;
  const says = calls < ENOUGH ? "Too few calls to say whether you’re on the beat."
    : how.close < STEADY ? "Your first words don’t keep to the beat yet."
    : Math.abs(how.off) <= ON ? "Your first words are on the beat."
    : `Your first words keep to the beat, but ${far}. With wireless headphones, that can be the headphones.`;
  return { calls, on, says };
}

/** The timing of a whole dance in a sentence or two, or nothing if it isn't known. */
export function saysTimes(times: readonly (CallTime | null)[]): readonly string[] {
  const known = times.filter((t) => t !== null);
  if (known.length === 0) return [];
  const n = (how: How) => known.filter((t) => howTimed(t) === how).length;
  const [on, late, early] = [n("on"), n("late"), n("early")];
  const all = on === known.length ? `${known.length === 1 ? "It was" : `All ${String(known.length)} were`} in time.` : `${String(on)} of ${String(known.length)} in time${late > 0 ? `, ${String(late)} late` : ""}${early > 0 ? `, ${String(early)} too soon` : ""}.`;
  const more = on === known.length ? [] : late > early ? ["Start a little sooner."] : early > late ? ["Give them a little longer."] : [];
  const music = onMusic(times);
  return [[all, ...more].join(" "), ...(music === null ? [] : [music.says])];
}

/** How much of what's heard between calls to go by, and how much of it makes a pattern. */
export const STRAYS = 16;
const PATTERN = 6;
/** Whether it's the beat itself the microphone hears when nobody's calling. */
export const drowns = (strays: readonly number[]): boolean => strays.length >= PATTERN && (steadiness(strays)?.close ?? 0) > STEADY;
