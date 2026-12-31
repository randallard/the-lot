/**
 * 🧪 **When each syllable lands** (2026-12-30), from the microphone's level, a hundredth of a second at a time. The words the phone writes come
 * about a beat late and several at once, so they can't say whether a caller's on the beat; the level can. A syllable is heard to land where its vowel
 * comes in, which is where the level climbs fastest. Which word it was isn't known, or needed. Pure.
 */
/** How long each level covers (ms). */
export const FRAME = 10;
/** How much louder it has to get to be a syllable, against a moment before (natural log, so about two and a half times), and how far above the room (times). */
const [CLIMB, OVER] = [0.9, 4];
/** What a moment before is, and how soon after one syllable there can be another (frames). */
const [BEFORE, APART] = [4, 11];
/** How far back to look for the steepest of it (frames). */
const LOOK = 14;
/** The room's level follows a louder one this slowly, and a quieter one at once. As in `vad.ts`. */
const RISE = 0.002;
const LEAST = 0.004;

export interface Ear {
  readonly room: number | null;
  /** The last few levels, smoothed, oldest first (natural log). */
  readonly last: readonly number[];
  /** The last levels as they came, oldest first. */
  readonly raw: readonly number[];
  /** The climb that's under way: how steep it's been, and how many frames ago that was. */
  readonly climb: { readonly most: number; readonly ago: number } | null;
  /** Frames since the last syllable. */
  readonly since: number;
}
export const NO_EAR: Ear = { room: null, last: [], raw: [], climb: null, since: APART + LOOK };

/** One more level (RMS, 0 to 1). `ago` is how many frames back a syllable landed, once it's sure there was one. */
export function hearLevel(ear: Ear, level: number): { readonly ear: Ear; readonly ago: number | null } {
  const room = ear.room === null || level < ear.room ? level : ear.room + (level - ear.room) * RISE;
  const loud = Math.log(Math.max(level, LEAST / 4));
  const now = ear.last.length === 0 ? loud : ((ear.last.at(-1) ?? loud) + loud) / 2;
  const last = [...ear.last, now].slice(-BEFORE - 1);
  const raw = [...ear.raw, level].slice(-LOOK);
  const by = now - Math.min(...last);
  const since = ear.since + 1;
  const is = by >= CLIMB && level > Math.max(LEAST, room * OVER) && since >= APART;
  const climb = is && by > (ear.climb?.most ?? 0) ? { most: by, ago: 0 } : ear.climb === null ? null : { ...ear.climb, ago: ear.climb.ago + 1 };
  // It's over once it's been less steep for a moment.
  if (climb !== null && climb.ago >= 3) {
    const ago = steepest(raw);
    // The vowel after a "t" or an "s" is the same syllable.
    return since - ago < APART ? { ear: { room, last, raw, climb: null, since }, ago: null } : { ear: { room, last, raw, climb: null, since: ago }, ago };
  }
  return { ear: { room, last, raw, climb, since }, ago: null };
}
/** How many frames ago the sound itself, not its logarithm, went up most: that's the vowel, and not the breath or the "s" before it. */
function steepest(raw: readonly number[]): number {
  let [best, at] = [0, raw.length - 1];
  for (let i = 2; i < raw.length; i++) { const by = (raw[i] ?? 0) + (raw[i - 1] ?? 0) - 2 * (raw[i - 2] ?? 0); if (by > best) [best, at] = [by, i - 1]; }
  return raw.length - at;
}

/** The syllables of whatever was being said just before `by`: back to a gap, and no further than `long` (all ms). */
export function lastSaid(all: readonly number[], by: number, long: number, gap = 900): readonly number[] {
  const out: number[] = [];
  for (const at of all.filter((x) => x <= by).reverse()) {
    const next = out[0];
    if (at < by - long || (next !== undefined && next - at > gap)) break;
    out.unshift(at);
  }
  return out;
}

export interface Steady {
  /** How closely they keep to the beat: 1 is exactly the same place in it every time, and 0 is anywhere. */
  readonly close: number;
  /** Where in the beat that is: up to half a beat after it, or before it if it's less than nothing. */
  readonly off: number;
}
/** How a lot of beats sit against the music's. */
export function steadiness(beats: readonly number[]): Steady | null {
  if (beats.length === 0) return null;
  const sum = (f: (x: number) => number) => beats.reduce((s, b) => s + f(2 * Math.PI * b), 0) / beats.length;
  const [x, y] = [sum(Math.cos), sum(Math.sin)];
  return { close: Math.hypot(x, y), off: Math.atan2(y, x) / (2 * Math.PI) };
}
