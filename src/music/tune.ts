/**
 * 🧪 **The band's notes** (2026-12-29, exploratory): a drum, a bass and a tune of our own, 64 beats that go round again. Pure:
 * which notes start in any stretch of beats. Nothing here knows how fast it's played (`beat-clock.ts`) or how it sounds (`player.ts`).
 *
 * A beat is a dancer's step. Eight are a phrase, and sixteen fours are the tune: G, C and D, the first half and then the second.
 */
export const TUNE_BEATS = 64;
export type Part = "boom" | "chuck" | "bass" | "strum" | "melody";
export interface Note { readonly beat: number; readonly part: Part; /** Which note, as MIDI numbers it; a drum has none. */ readonly pitch?: number; /** How long, in beats. */ readonly long: number; /** 0 to 1. */ readonly loud: number; /** What a boom sounds like, if it isn't the plain one. */ readonly sound?: "boom" | "stomp" | "clap" | "block" }

const CHORDS = "G G C G G G D D C C G G D D G G".split(" ");
/** Root and fifth, low. */
const BASS: Readonly<Record<string, readonly [number, number]>> = { G: [43, 38], C: [48, 43], D: [38, 45] };
/** Four beats each, in half beats: a note, `-` to hold it, or `.` for a rest. */
const MELODY = [
  "d5 - b4 - g4 a4 b4 -", "d5 - e5 d5 b4 - - .", "e5 - c5 - e5 d5 c5 -", "d5 b4 g4 - b4 - - .",
  "g4 a4 b4 - d5 - b4 -", "d5 - e5 d5 b4 - g4 -", "a4 - b4 a4 f4 - a4 -", "d5 - - - a4 - - .",
  "g5 - e5 - c5 d5 e5 -", "e5 d5 c5 - e5 - - .", "d5 - b4 - g4 b4 d5 -", "b4 a4 g4 - d4 - - .",
  "f4 - a4 - d5 c5 a4 -", "c5 - a4 - f4 a4 c5 -", "b4 - d5 b4 a4 - f4 -", "g4 - - - g4 . . .",
];
/** In G, so every F is sharp. */
const STEPS: Readonly<Record<string, number>> = { c: 0, d: 2, e: 4, f: 6, g: 7, a: 9, b: 11 };
const midi = (name: string): number => 12 * (Number(name[1]) + 1) + (STEPS[name[0] ?? ""] ?? 0);

const melody = MELODY.flatMap((bar, k): Note[] => {
  const cells = bar.split(" ");
  return cells.flatMap((cell, i): Note[] => {
    if (cell === "-" || cell === ".") return [];
    let n = 1;
    while (cells[i + n] === "-") n++;
    return [{ beat: 4 * k + i / 2, part: "melody", pitch: midi(cell), long: n / 2, loud: i === 0 ? 1 : i % 2 === 0 ? 0.85 : 0.7 }];
  });
});
const bass = CHORDS.flatMap((chord, k): Note[] => (BASS[chord] ?? []).map((pitch, i) => ({ beat: 4 * k + 2 * i, part: "bass", pitch, long: 1.4, loud: i === 0 ? 1 : 0.85 })));
/** A boom on every step and a brush between, with a little run at the end of each phrase to say that it's coming round. */
const drums = Array.from({ length: TUNE_BEATS }, (_, b): Note[] => [
  { beat: b, part: "boom", long: 0.2, loud: b % 8 === 0 ? 1 : b % 2 === 0 ? 0.85 : 0.7 },
  { beat: b + 0.5, part: "chuck", long: 0.1, loud: 0.7 },
  ...(b % 8 === 7 ? [{ beat: b + 0.25, part: "chuck", long: 0.1, loud: 0.45 } as const, { beat: b + 0.75, part: "chuck", long: 0.1, loud: 0.9 } as const] : []),
]).flat();
/** Once round, in order. */
export const TUNE: readonly Note[] = [...drums, ...bass, ...melody].sort((a, b) => a.beat - b.beat);

/** Every note that starts from `from` up to, and not at, `to`, however many times round that is, of a tune `beats` long. */
export function goingRound(tune: readonly Note[], beats: number, from: number, to: number): readonly Note[] {
  const out: Note[] = [];
  for (let round = Math.floor(from / beats); round * beats < to; round++) for (const n of tune) {
    const beat = round * beats + n.beat;
    if (beat >= from && beat < to) out.push({ ...n, beat });
  }
  return out;
}
export const notesBetween = (from: number, to: number): readonly Note[] => goingRound(TUNE, TUNE_BEATS, from, to);
