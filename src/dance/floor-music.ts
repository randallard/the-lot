/**
 * 🧪 **The music on `#squares`** (2026-12-29): which tunes there are to pick from, what's remembered between visits, and how the dancers
 * keep to the band's beat. Pure. The tunes and the band are `src/music`'s; this is the squares' end of it.
 */
import { isNumber, isRecord, isString } from "../services/json-guards";
import { inBounds, TEMPO } from "../music/beat-clock";
import type { Saved } from "../music/saved-songs";
import { idea, keyName, NEW_SONG, PROGRESSIONS, pullOf, WHOLE, wholeNotes, type Beat, type Pull, type Song } from "../music/song";
import { TUNE, TUNE_BEATS, type Note } from "../music/tune";

export interface Tune {
  readonly id: string;
  readonly name: string;
  /** Made on this device. */
  readonly yours: boolean;
  /** "G major". */
  readonly key: string;
  readonly bpm: number;
  readonly notes: readonly Note[];
  readonly beats: number;
  /** What each four beats of it does: it's home, it's away, or it wants to go home. */
  readonly bars: readonly Pull[];
}

/** The band's own tune is written out note by note, so what its chords do is read from the bass: G is home. */
const pullUnder = (bass: number | undefined): Pull => (bass === undefined || bass % 12 === 7 ? "home" : bass % 12 === 2 ? "back" : "away");
const HOUSE_KEY = 7;
/** It's only notes, so another key moves them all, whichever way is nearer. */
const moved = (by: number): readonly Note[] => (by === 0 ? TUNE : TUNE.map((n) => (n.pitch === undefined ? n : { ...n, pitch: n.pitch + by })));
const houseIn = (key: number): Tune => ({ ...HOUSE, key: `${keyName({ key, minor: false })} major`, notes: moved(((key - HOUSE_KEY + 18) % 12) - 6) });
const HOUSE: Tune = {
  id: "house", name: "House tune", yours: false, key: "G major", bpm: TEMPO.start, notes: TUNE, beats: TUNE_BEATS,
  bars: Array.from({ length: TUNE_BEATS / 4 }, (_, bar) => pullUnder(TUNE.find((n) => n.part === "bass" && n.beat === 4 * bar)?.pitch)),
};
const tuneOf = (id: string, name: string, song: Song, yours: boolean): Tune => ({
  id, name, yours, key: `${keyName(song)} ${song.minor ? "minor" : "major"}`, bpm: song.bpm, notes: wholeNotes(song), beats: WHOLE,
  bars: song.slots.flatMap((slot) => song.chords.map((c, i) => (slot === "home" && i === song.chords.length - 1 ? "home" : pullOf(song.minor, c)))),
});

/** A few to begin with, each on one of the bench's chord trips with one of its melodies, and its own beat and key. */
const READY: readonly { readonly trip: string; readonly minor: boolean; readonly key: number; readonly bpm: number; readonly seed: number; readonly beat: Partial<Beat>; readonly slots: Song["slots"] }[] = [
  { trip: "Front porch", minor: false, key: 2, bpm: 124, seed: 3, beat: { down: "stomp", between: "strum" }, slots: ["tune", "home", "high", "home"] },
  { trip: "Singalong", minor: false, key: 0, bpm: 128, seed: 7, beat: { down: "clap", between: "both" }, slots: ["tune", "tune", "high", "home"] },
  { trip: "Mountain", minor: true, key: 9, bpm: 130, seed: 5, beat: { down: "boom", between: "brush", bass: "home" }, slots: ["tune", "home", "band", "home"] },
  { trip: "Old ballad", minor: true, key: 4, bpm: 120, seed: 11, beat: { down: "block", between: "strum" }, slots: ["tune", "home", "tune", "home"] },
];
const ready: readonly { readonly name: string; readonly song: Song }[] = READY.map(({ trip, minor, key, bpm, seed, beat, slots }) => {
  const chords = PROGRESSIONS[minor ? "minor" : "major"].find((p) => p.name === trip)?.chords ?? NEW_SONG.chords;
  return { name: trip, song: { ...NEW_SONG, minor, key, bpm, chords, slots, beat: { ...NEW_SONG.beat, ...beat }, melody: idea({ chords, minor }, seed) } };
});
/** Everything there is to dance to, whatever was made on this device first: all in `key`, or each in its own if that's null. Minor tunes stay minor. */
export function shelf(saved: readonly Saved[], key: number | null = null): readonly Tune[] {
  const inKey = (song: Song): Song => (key === null ? song : { ...song, key });
  return [...saved.map(({ name, song }) => tuneOf(`yours ${name}`, name, inKey(song), true)), key === null ? HOUSE : houseIn(key), ...ready.map(({ name, song }) => tuneOf(`ready ${name}`, name, inKey(song), false))];
}

/** The key to play in: each tune's own, the one that was found for this caller's voice, or one of the twelve. */
export type InKey = "own" | "yours" | number;
export const isKey = (x: unknown): x is number => isNumber(x) && Number.isInteger(x) && x >= 0 && x < 12;
export const keyToPlay = (choice: InKey, yours: number | null): number | null => (choice === "own" ? null : choice === "yours" ? yours : choice);

/** What's remembered: which tune, how fast, and how loud (0 to 1). */
export interface Choice { readonly tune: string; readonly bpm: number; readonly rhythm: number; readonly melody: number; readonly key: InKey }
export const FIRST: Choice = { tune: HOUSE.id, bpm: HOUSE.bpm, rhythm: 0.8, melody: 0.7, key: "own" };
const level = (x: unknown, otherwise: number): number => (isNumber(x) ? Math.min(1, Math.max(0, x)) : otherwise);
export const readChoice = (stored: unknown): Choice => (!isRecord(stored) ? FIRST : {
  tune: isString(stored.tune) ? stored.tune : FIRST.tune, bpm: isNumber(stored.bpm) ? Math.round(inBounds(stored.bpm)) : FIRST.bpm, rhythm: level(stored.rhythm, FIRST.rhythm), melody: level(stored.melody, FIRST.melody),
  key: stored.key === "yours" || isKey(stored.key) ? stored.key : FIRST.key,
});
/** The tune that was picked, or the house's if it's been deleted since. */
export const picked = (tunes: readonly Tune[], { tune }: Pick<Choice, "tune">): Tune => tunes.find((t) => t.id === tune) ?? tunes.find((t) => t.id === HOUSE.id) ?? HOUSE;
export const howFast = (bpm: number): string => (bpm < TEMPO.comfortable[0] ? "slow" : bpm > TEMPO.comfortable[1] ? "fast" : "comfortable");

/** How far the dancers get in one frame (beats), and whether the band came to a new beat in it. */
export interface Step { readonly by: number; /** How far past that beat it is now, or null if there wasn't one. With no band, there's always one. */ readonly past: number | null }
/** `heard` is the band's beat now and `was` a frame ago, each null if it isn't playing. */
export function stepOn(heard: number | null, was: number | null, seconds: number, bpm: number): Step {
  if (heard === null) return { by: (seconds * bpm) / 60, past: 0 };
  // The band's just struck up, or somebody's changed what it counts from.
  if (was === null || heard < was) return { by: 0, past: null };
  return { by: heard - was, past: Math.floor(heard) > Math.floor(was) ? heard - Math.floor(heard) : null };
}
/** As far off the beat as nobody would see. */
const CLOSE = 0.06;
/**
 * How far into the next call they are when one has ended `over` beats ago, or null if they have to wait for the band. It starts where the
 * last one ended if that was on a beat, and on the first beat since if it wasn't.
 */
export function startsAt(heard: number | null, over: number, past: number | null): number | null {
  if (heard === null || Math.abs((heard - over) - Math.round(heard - over)) <= CLOSE) return over;
  return past !== null && past <= over ? past : null;
}
