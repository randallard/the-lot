/**
 * 🧪 **Which key a voice sits in** (2026-12-29). While somebody calls, it adds up how long they're on each note. The key's the one whose home
 * note, and the notes that go with it, they were on most. CALLERLAB's guide to music (1994) has the notes of the chord as the ones to
 * deliver a call on, and Tim Marriner's *Vocal Delivery* (2016) has chanting round the root of the music's key. How much each note counts
 * is ours. Pure.
 */
/** The notes it keeps count of, as MIDI numbers them: C2 to C5. */
export const [LOW, HIGH] = [36, 72];
/** How long somebody has to be on a note, altogether, before it says (s). */
export const ENOUGH = 10;

export interface Sung {
  /** Seconds on each note from `LOW` to `HIGH`. A note that's slid through counts for less than one that's held. */
  readonly on: readonly number[];
  /** Seconds of any note at all. */
  readonly voiced: number;
  /** The note a moment ago, or null between notes. */
  readonly last: number | null;
}
export const SILENT: Sung = { on: Array.from({ length: HIGH - LOW + 1 }, () => 0), voiced: 0, last: null };
/** Moving less than this since last time is holding a note (semitones). */
const HELD = 0.8;
const SLID = 0.2;

/** `note` is what they were on for the last `seconds`. Anything outside a voice's reach is somebody else's. */
export function sing(s: Sung, note: number | null, seconds: number): Sung {
  const at = note === null ? -1 : Math.round(note) - LOW;
  if (note === null || at < 0 || at >= s.on.length) return s.last === null ? s : { ...s, last: null };
  const counts = s.last !== null && Math.abs(note - s.last) < HELD ? 1 : SLID;
  return { on: s.on.map((t, i) => (i === at ? t + seconds * counts : t)), voiced: s.voiced + seconds, last: note };
}

/** What being on each note of the scale says for a key, by semitones up from home. Home most; then the fifth and the third, which are its chord. A major one's: its third would clash with a minor third held over it. */
const SAYS = [1, 0, 0.3, 0, 0.5, 0.2, 0, 0.7, 0.05, 0.3, 0.1, 0.05] as const;
/** Every key, the best first: 0 to 11, up from C. */
export function keysFor({ on }: Pick<Sung, "on">): readonly { readonly key: number; readonly fits: number }[] {
  const all = on.reduce((a, b) => a + b, 0);
  return Array.from({ length: 12 }, (_, key) => ({ key, fits: all === 0 ? 0 : on.reduce((sum, t, i) => sum + t * (SAYS[(LOW + i - key + 24) % 12] ?? 0), 0) / all })).sort((a, b) => b.fits - a.fits || a.key - b.key);
}
/** The note they were on most, counted by itself, or null if there wasn't any. */
export function mostOn({ on }: Pick<Sung, "on">): number | null {
  const most = Math.max(...on);
  return most === 0 ? null : LOW + on.indexOf(most);
}
/** Less than this much of the time near one note is talking, which goes with any key. */
const SETTLED = 0.3;
/** Whether they settle on a note, or talk up and down. Counts the notes either side, since nobody's a piano. */
export function settles({ on }: Pick<Sung, "on">): boolean {
  const all = on.reduce((a, b) => a + b, 0);
  return all > 0 && Math.max(...on.map((t, i) => t + ((on[i - 1] ?? 0) + (on[i + 1] ?? 0)) / 2)) / all >= SETTLED;
}
