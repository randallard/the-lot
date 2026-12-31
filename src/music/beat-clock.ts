/**
 * 🧪 **Which beat it is** (2026-12-29, exploratory), from the audio clock, through any changes of tempo. Pure. A change starts at a time
 * that may still be to come, after the notes that have been sent to be played already, so none of those are left in the wrong place.
 */
export interface Stretch { readonly time: number; readonly beat: number; readonly bpm: number }
/** Oldest first; each goes on until the next. */
export type BeatClock = readonly [Stretch, ...Stretch[]];

/** The tempos on offer (beats a minute): the ends, where it starts, and where most dancing is, by CALLERLAB's guidelines. */
export const TEMPO = { least: 110, start: 126, most: 136, comfortable: [124, 130] } as const;
export const inBounds = (bpm: number): number => Math.min(TEMPO.most, Math.max(TEMPO.least, Number.isFinite(bpm) ? bpm : TEMPO.start));

export const startAt = (time: number, bpm: number, beat = 0): BeatClock => [{ time, beat, bpm: inBounds(bpm) }];
const during = (clock: BeatClock, is: (s: Stretch) => boolean): Stretch => clock.filter(is).at(-1) ?? clock[0];
export const beatAt = (clock: BeatClock, time: number): number => { const s = during(clock, (x) => x.time <= time); return s.beat + ((time - s.time) * s.bpm) / 60; };
export const timeOf = (clock: BeatClock, beat: number): number => { const s = during(clock, (x) => x.beat <= beat); return s.time + ((beat - s.beat) * 60) / s.bpm; };
/** `bpm` from `time` on. Whatever was to happen after that is forgotten. */
export function atTempo(clock: BeatClock, time: number, bpm: number): BeatClock {
  const next = { time, beat: beatAt(clock, time), bpm: inBounds(bpm) };
  const last = clock.filter((s) => s.time < time).at(-1);
  // Only the one before is still needed, until this one starts.
  return last === undefined ? [next] : [last, next];
}

/** The same beats, all of them this many seconds sooner. */
export const sooner = ([first, ...rest]: BeatClock, seconds: number): BeatClock => { const move = (s: Stretch): Stretch => ({ ...s, time: s.time - seconds }); return [move(first), ...rest.map(move)]; };

/** When the sound was last known to be going, by a wall clock and by the audio's own (s). */
export interface Heard { readonly wall: number; readonly audio: number }
/** Longer than this without it moving on, it's stopped; and longer than this, it isn't coming straight back (s). */
export const [STALLED, LOST] = [0.15, 4];
/** How far the sound's fallen behind: nothing, unless it's stopped. */
export const behind = (heard: Heard, now: Heard): number => { const by = now.wall - heard.wall - (now.audio - heard.audio); return by > STALLED ? by : 0; };
/** Once it's moving again, the beats it missed are gone by, so everybody who danced through them is still on the beat. If it was away too long, it goes on from where it stopped. */
export function heardAgain(clock: BeatClock, heard: Heard, now: Heard): { readonly clock: BeatClock; readonly heard: Heard } {
  if (now.audio <= heard.audio) return { clock, heard };
  const by = behind(heard, now);
  return { clock: by > 0 && by < LOST ? sooner(clock, by) : clock, heard: now };
}
