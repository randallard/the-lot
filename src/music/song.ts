/**
 * 🧪 **A tune somebody's making** (2026-12-29, `#music`): the key, four bars of chords, the beat, a melody, and how it goes round.
 * Pure. The melody is kept as it was played, in steps of the scale, so another key moves it, and cleaning it up can be undone.
 */
import { rng } from "../dance/body-sample";
import type { Note } from "./tune";

export const [BAR, BARS, SLOTS] = [4, 4, 4] as const;
/** A phrase, and the whole tune: 64 beats, as long as a figure in a singing call. */
export const PHRASE = BAR * BARS;
export const WHOLE = PHRASE * SLOTS;

export interface Played { readonly beat: number; readonly long: number; /** Steps of the scale up from home. */ readonly step: number }
export type Stress = "strong" | "soft" | "off";
export type DownBeat = "boom" | "stomp" | "clap" | "block";
export interface Beat {
  /** Eight beats, over and over. */
  readonly steps: readonly Stress[];
  /** What the strong ones sound like. */
  readonly down: DownBeat;
  readonly between: "brush" | "strum" | "both" | "nothing";
  readonly bass: "alternate" | "home" | "none";
  /** A little run at the end of the phrase. */
  readonly run: boolean;
}
export interface Tidy { /** To the nearest this many beats; 0 leaves it as it was played. */ readonly grid: 0 | 1 | 0.5 | 0.25; /** All the way, or half way there. */ readonly tight: boolean; /** Move what lands on a strong place to a note of the chord. */ readonly fit: boolean }
/** Four phrases: the tune, the tune coming home at the end, the tune up high, or just the band. */
export type Slot = "tune" | "home" | "high" | "band";
export interface Song {
  /** Semitones up from C. */
  readonly key: number;
  readonly minor: boolean;
  /** One a bar, as a step of the scale. */
  readonly chords: readonly number[];
  readonly beat: Beat;
  readonly bpm: number;
  readonly melody: readonly Played[];
  readonly tidy: Tidy;
  readonly slots: readonly Slot[];
}

const SCALE = { major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10] } as const;
const mod = (a: number, n: number): number => ((a % n) + n) % n;

/** Which strings there are to play: five notes that go with nearly anything, or the whole scale. */
export const padsOf = (minor: boolean, easy: boolean): readonly number[] => (!easy ? [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] : minor ? [0, 2, 3, 4, 6, 7, 9, 10] : [0, 1, 2, 4, 5, 7, 8, 9]);
export const TOP = 10;

export const NEW_SONG: Song = {
  key: 7, minor: false, chords: [0, 3, 4, 0], bpm: 126, melody: [],
  beat: { steps: ["strong", "soft", "soft", "soft", "strong", "soft", "soft", "soft"], down: "boom", between: "both", bass: "alternate", run: true },
  tidy: { grid: 0, tight: true, fit: false }, slots: ["tune", "home", "tune", "home"],
};

// Keys and chords, by name.

const LETTERS = "CDEFGAB";
const NATURAL = [0, 2, 4, 5, 7, 9, 11];
const KEYS = { major: "C D♭ D E♭ E F F♯ G A♭ A B♭ B".split(" "), minor: "C C♯ D E♭ E F F♯ G G♯ A B♭ B".split(" ") };
export const keyName = ({ key, minor }: Pick<Song, "key" | "minor">): string => KEYS[minor ? "minor" : "major"][key] ?? "";
/** A step of the scale by its letter, spelled as the key spells it. */
export function noteName(song: Pick<Song, "key" | "minor">, step: number): string {
  const letter = mod(LETTERS.indexOf(keyName(song)[0] ?? "C") + step, 7);
  const off = mod(song.key + (SCALE[song.minor ? "minor" : "major"][mod(step, 7)] ?? 0) - (NATURAL[letter] ?? 0) + 6, 12) - 6;
  return `${LETTERS[letter] ?? ""}${(off < 0 ? "♭" : "♯").repeat(Math.abs(off))}`;
}
/** Semitones from home. */
const semis = (minor: boolean, step: number): number => 12 * Math.floor(step / 7) + (SCALE[minor ? "minor" : "major"][mod(step, 7)] ?? 0);
const third = (minor: boolean, chord: number): number => semis(minor, chord + 2) - semis(minor, chord);
export const chordName = (song: Pick<Song, "key" | "minor">, chord: number): string => `${noteName(song, chord)}${third(song.minor, chord) === 3 ? "m" : ""}`;
/** The six chords that are in the key and easy on the ear: all but the one with a squeezed fifth. */
export const chordsIn = (minor: boolean): readonly number[] => [0, 1, 2, 3, 4, 5, 6].filter((c) => semis(minor, c + 4) - semis(minor, c) === 7);
/** What a chord does: it's home, it's somewhere else, or it wants to go home. */
export type Pull = "home" | "away" | "back";
export const pullOf = (minor: boolean, chord: number): Pull => (chord === 0 ? "home" : chord === 4 || (minor && chord === 6) ? "back" : "away");
export const inChord = (chord: number, step: number): boolean => [0, 2, 4].includes(mod(step - chord, 7));

export interface Progression { readonly name: string; readonly feels: string; readonly chords: readonly number[] }
export const PROGRESSIONS: Readonly<Record<"major" | "minor", readonly Progression[]>> = {
  major: [
    { name: "Three-chord trip", feels: "Out, further out, and home. Plenty of fiddle tunes take it.", chords: [0, 3, 4, 0] },
    { name: "Front porch", feels: "Stays home a while, then leans hard on coming back round.", chords: [0, 0, 3, 4] },
    { name: "Fifties", feels: "Sweet, with a sad chord second.", chords: [0, 5, 3, 4] },
    { name: "Singalong", feels: "Big and open. Everyone knows how it goes.", chords: [0, 4, 5, 3] },
    { name: "Back and forth", feels: "Bouncy and simple. Leaves the melody plenty of room.", chords: [0, 4, 0, 4] },
    { name: "Long way home", feels: "Starts away and walks back.", chords: [5, 1, 4, 0] },
  ],
  minor: [
    { name: "Mountain", feels: "Dark and driving. Never quite settles.", chords: [0, 6, 5, 6] },
    { name: "Old ballad", feels: "Goes away quietly and comes home.", chords: [0, 3, 6, 0] },
    { name: "Wide open", feels: "Minor, but hopeful in the middle.", chords: [0, 5, 2, 6] },
    { name: "Slow burn", feels: "Holds still, then pulls.", chords: [0, 0, 3, 4] },
  ],
};
/** The same song in the other mode, with any chord it hasn't got swapped for one that does the same job. */
export const inMode = (song: Song, minor: boolean): Song => ({ ...song, minor, chords: song.chords.map((c) => (chordsIn(minor).includes(c) ? c : minor ? 3 : 4)) });

// Notes.

/** Home, for the melody: between A3 and G♯4. */
const tonic = (key: number): number => 57 + mod(key - 9, 12);
export const pitchOf = (song: Pick<Song, "key" | "minor">, step: number): number => tonic(song.key) + semis(song.minor, step);
/** A chord in the middle, close together, lowest first. */
export const strumOf = (song: Pick<Song, "key" | "minor">, chord: number): readonly number[] => [0, 2, 4].map((s) => 53 + mod(pitchOf(song, chord + s) - 53, 12)).sort((a, b) => a - b);
/**
 * A chord on its own, for a tap. In seconds, not beats, and louder than the same notes are in the band, as there's nothing else to hear:
 * with the octave above, since a phone's speaker is weak down where the chords are.
 */
export const tapOf = (song: Pick<Song, "key" | "minor">, chord: number, at = 0, loud = 1): readonly Note[] => strumOf(song, chord).flatMap((pitch): Note[] => [
  { beat: at, part: "strum", pitch, long: 1.4, loud: 3.4 * loud },
  { beat: at, part: "melody", pitch: pitch + 12, long: 0.9, loud: 0.6 * loud },
]);
/** What a key's like: up its home chord, and then all of it, softer than by itself, as it comes in on top of what's before it. */
export const chimeOf = (song: Pick<Song, "key" | "minor">): readonly Note[] => [
  ...[0, 2, 4, 7].map((step, i): Note => ({ beat: i * 0.22, part: "melody", pitch: pitchOf(song, step), long: 0.34, loud: 2.2 })),
  ...tapOf(song, 0, 1.05, 0.55),
];
/** Root and fifth, low. */
export function bassOf(song: Pick<Song, "key" | "minor">, chord: number): readonly [number, number] {
  const root = 38 + mod(pitchOf(song, chord) - 38, 12);
  return [root, root - 5 >= 36 ? root - 5 : root + 7];
}

/** The melody as it's to be heard: snapped as far as was asked, one note at a time. */
export function cleaned({ melody, tidy, chords }: Pick<Song, "melody" | "tidy" | "chords">): readonly Played[] {
  const { grid, tight, fit } = tidy;
  if (grid === 0) return inOrder(melody);
  const moved = melody.map(({ beat, long, step }): Played => {
    const to = Math.round(beat / grid) * grid;
    const length = Math.max(grid, Math.round(long / grid) * grid);
    // Whatever's nearest the end of the phrase is early for the start of the next.
    const at = mod(tight ? to : (beat + to) / 2, PHRASE);
    const strong = mod(to, 2) === 0;
    return { beat: at, long: tight ? length : (long + length) / 2, step: fit && strong ? nearestIn(chords[Math.floor(mod(to, PHRASE) / BAR)] ?? 0, step) : step };
  });
  return inOrder(moved);
}
export function nearestIn(chord: number, step: number): number {
  for (const by of [0, -1, 1]) if (inChord(chord, step + by) && step + by >= 0 && step + by <= TOP) return step + by;
  return step;
}
/** First to last, each stopping where the next starts; of two at once, the later played. */
function inOrder(notes: readonly Played[]): readonly Played[] {
  const by = new Map(notes.map((n) => [n.beat, n]));
  const all = [...by.values()].sort((a, b) => a.beat - b.beat);
  return all.map((n, i) => ({ ...n, long: Math.min(n.long, (all[i + 1]?.beat ?? PHRASE) - n.beat) }));
}
/** How far off the nearest half beat it was played, on average, and which way that leans (beats; more than 0 is late). */
export function looseness(melody: readonly Played[]): { readonly off: number; readonly lean: number } {
  const by = melody.map(({ beat }) => beat - Math.round(beat * 2) / 2);
  const mean = (all: readonly number[]) => (all.length === 0 ? 0 : all.reduce((a, b) => a + b, 0) / all.length);
  return { off: mean(by.map(Math.abs)), lean: mean(by) };
}

/** The chords of one phrase: the one that comes home ends there. */
export const chordsFor = (song: Pick<Song, "chords">, slot: Slot): readonly number[] => song.chords.map((c, i) => (slot === "home" && i === BARS - 1 ? 0 : c));
/** The last bar home: the chord, and the last note played in it (or one put there if there's none). */
function comingHome(song: Song, melody: readonly Played[]): { readonly chords: readonly number[]; readonly melody: readonly Played[] } {
  const last = PHRASE - BAR;
  const chords = chordsFor(song, "home");
  if (melody.length === 0) return { chords, melody };
  const inLast = melody.filter((n) => n.beat >= last);
  const end = inLast.at(-1);
  const near = (step: number) => (step >= 4 ? 7 : 0);
  if (end === undefined) return { chords, melody: [...melody.map((n) => ({ ...n, long: Math.min(n.long, last - n.beat) })), { beat: last, long: 2, step: near(melody.at(-1)?.step ?? 0) }] };
  return { chords, melody: melody.map((n) => (n === end ? { ...n, step: near(n.step), long: Math.max(n.long, Math.min(2, PHRASE - n.beat)) } : n)) };
}

/** Everything in one phrase, from beat 0, with or without its melody. */
export function phraseNotes(song: Song, slot: Slot): readonly Note[] {
  const plain = slot === "band" ? [] : cleaned(song);
  const { chords, melody } = slot === "home" ? comingHome(song, plain) : { chords: song.chords, melody: plain };
  const { beat } = song;
  const out: Note[] = melody.map((n) => ({ beat: n.beat, part: "melody", pitch: pitchOf(song, n.step) + (slot === "high" ? 12 : 0), long: n.long, loud: mod(n.beat, 2) < 0.05 ? 1 : 0.85 }));
  for (let b = 0; b < PHRASE; b++) {
    const stress = beat.steps[b % beat.steps.length] ?? "soft";
    if (stress !== "off") out.push({ beat: b, part: "boom", long: 0.2, loud: stress === "strong" ? 1 : 0.6, sound: stress === "strong" ? beat.down : "boom" });
    if (beat.between === "brush" || beat.between === "both") out.push({ beat: b + 0.5, part: "chuck", long: 0.1, loud: 0.7 });
  }
  if (beat.run) for (const at of [14.25, 14.75, 15.25, 15.75]) out.push({ beat: at, part: "chuck", long: 0.1, loud: at > 15 ? 0.95 : 0.6 });
  for (const [k, chord] of chords.entries()) {
    const strum = strumOf(song, chord);
    // Always once at the start of the bar, so the chord's heard whatever the beat is.
    for (const pitch of strum) out.push({ beat: BAR * k, part: "strum", pitch, long: 1, loud: 0.8 });
    if (beat.between === "strum" || beat.between === "both") for (const b of [0.5, 1.5, 2.5, 3.5]) for (const pitch of strum) out.push({ beat: BAR * k + b, part: "strum", pitch, long: 0.4, loud: 0.6 });
    const [root, fifth] = bassOf(song, chord);
    if (beat.bass !== "none") for (const b of [0, 2]) out.push({ beat: BAR * k + b, part: "bass", pitch: b === 0 || beat.bass === "home" ? root : fifth, long: 1.4, loud: b === 0 ? 1 : 0.85 });
  }
  return out.sort((a, b) => a.beat - b.beat);
}
export const wholeNotes = (song: Song): readonly Note[] => song.slots.flatMap((slot, i) => phraseNotes(song, slot).map((n) => ({ ...n, beat: n.beat + PHRASE * i })));

/** A melody to start from, when nothing comes to mind: chord notes where it's strong, and steps between them. Another `seed`, another melody. */
export function idea(song: Pick<Song, "chords" | "minor">, seed: number): readonly Played[] {
  const random = rng(seed);
  const pads = padsOf(song.minor, true);
  const rhythms = [[0, 1, 2, 3], [0, 1, 1.5, 2, 3], [0, 0.5, 1, 2], [0, 1.5, 2, 3], [0, 2, 2.5, 3], [0, 1, 2]] as const;
  // The first and third bars go the same, so there's something to remember.
  const [first, second] = [rhythms[Math.floor(random() * rhythms.length)] ?? rhythms[0], rhythms[Math.floor(random() * rhythms.length)] ?? rhythms[0]];
  let at = Math.floor(random() * 4) + 2;
  const out: Played[] = [];
  for (const [k, chord] of song.chords.entries()) {
    const starts = k === BARS - 1 ? [0, 1, 2] : k % 2 === 0 ? first : second;
    for (const [i, start] of starts.entries()) {
      if (start % 2 === 0) { const to = at + random() * 4 - 2; at = [...Array(TOP).keys()].filter((s) => inChord(chord, s)).sort((a, b) => Math.abs(a - to) - Math.abs(b - to))[0] ?? at; }
      else { const near = pads.filter((p) => p !== at && Math.abs(p - at) <= 2); at = near[Math.floor(random() * near.length)] ?? at; }
      const next = starts[i + 1] ?? BAR;
      out.push({ beat: BAR * k + start, long: k === BARS - 1 && i === starts.length - 1 ? 1.5 : next - start, step: at });
    }
  }
  return out;
}
