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
