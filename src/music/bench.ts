/** 🧪 `#music`'s state (2026-12-29): which step it's at, the tune so far, and what's been undone. One pure reducer (ADR-0065). */
import { inBounds } from "./beat-clock";
import { cleaned, idea, inMode, NEW_SONG, PHRASE, TOP, type Beat, type Played, type Slot, type Song, type Stress, type Tidy } from "./song";

export const STEPS = ["Key", "Chords", "Beat", "Melody", "Clean up", "Loop"] as const;
export type Step = (typeof STEPS)[number];
export interface Bench {
  readonly step: Step;
  readonly song: Song;
  /** The tune before each change, latest last. */
  readonly past: readonly Song[];
  /** Listening to the pads. */
  readonly recording: boolean;
  /** Which note's picked, by where it is in the melody as it was played. */
  readonly picked: number | null;
  readonly ideas: number;
}
export type BenchAction =
  | { readonly type: "go"; readonly step: Step }
  | { readonly type: "key"; readonly key: number }
  | { readonly type: "mode"; readonly minor: boolean }
  | { readonly type: "chords"; readonly chords: readonly number[] }
  | { readonly type: "chord"; readonly bar: number; readonly chord: number }
  | { readonly type: "stress"; readonly at: number }
  | { readonly type: "beat"; readonly to: Partial<Beat> }
  | { readonly type: "bpm"; readonly bpm: number }
  /** `fresh` starts the melody again; otherwise what's played is added to it. */
  | { readonly type: "record"; readonly fresh: boolean }
  | { readonly type: "played"; readonly note: Played }
  | { readonly type: "recorded" }
  | { readonly type: "idea" }
  | { readonly type: "pick"; readonly at: number | null }
  | { readonly type: "nudge"; readonly up?: number; readonly later?: number }
  | { readonly type: "remove" }
  | { readonly type: "tidy"; readonly to: Partial<Tidy> }
  | { readonly type: "slot"; readonly at: number; readonly slot: Slot }
  | { readonly type: "undo" }
  | { readonly type: "open"; readonly song: Song };

export const NEW_BENCH: Bench = { step: "Key", song: NEW_SONG, past: [], recording: false, picked: null, ideas: 0 };
const KEEP = 40;
const NEXT: Readonly<Record<Stress, Stress>> = { strong: "soft", soft: "off", off: "strong" };

function change(b: Bench, to: Partial<Song>): Bench {
  return { ...b, song: { ...b.song, ...to }, past: [...b.past, b.song].slice(-KEEP) };
}
/** A note played just before the count's done is early for the first beat; one after the end isn't kept. */
function kept({ beat, long, step }: Played): Played | null {
  if (beat < -0.5 || beat >= PHRASE) return null;
  const at = Math.max(0, beat);
  return { beat: at, long: Math.max(0.1, Math.min(long, PHRASE - at)), step };
}

export function reduceBench(b: Bench, a: BenchAction): Bench {
  const { song } = b;
  switch (a.type) {
    case "go": return { ...b, step: a.step, recording: false, picked: null };
    case "key": return change(b, { key: a.key });
    case "mode": return a.minor === song.minor ? b : change(b, inMode(song, a.minor));
    case "chords": return change(b, { chords: a.chords });
    case "chord": return change(b, { chords: song.chords.map((c, i) => (i === a.bar ? a.chord : c)) });
    // The first beat's the down beat: it can be quiet, but it's always there.
    case "stress": return change(b, { beat: { ...song.beat, steps: song.beat.steps.map((s, i) => (i !== a.at ? s : i === 0 && s === "soft" ? "strong" : NEXT[s])) } });
    case "beat": return change(b, { beat: { ...song.beat, ...a.to } });
    case "bpm": return { ...b, song: { ...song, bpm: inBounds(a.bpm) } };
    case "record": return { ...change(b, a.fresh ? { melody: [] } : {}), recording: true, picked: null };
    case "played": {
      const note = kept(a.note);
      return !b.recording || note === null ? b : { ...b, song: { ...song, melody: [...song.melody, note] } };
    }
    case "recorded": return { ...b, recording: false };
    case "idea": return { ...change(b, { melody: idea(song, b.ideas + 1), tidy: { ...song.tidy, grid: 0 } }), ideas: b.ideas + 1, picked: null, recording: false };
    case "pick": return { ...b, picked: a.at };
    case "nudge": {
      const { picked } = b;
      const from = picked === null ? undefined : song.melody[picked];
      if (from === undefined) return b;
      // Moved from where it's heard, which may be where it was cleaned up to.
      const heard = asHeard(song, from);
      const note = { beat: (heard.beat + (a.later ?? 0) + PHRASE) % PHRASE, long: heard.long, step: Math.min(TOP, Math.max(0, heard.step + (a.up ?? 0))) };
      return change(b, { melody: song.melody.map((n, i) => (i === picked ? note : n)) });
    }
    case "remove": return b.picked === null ? b : { ...change(b, { melody: song.melody.filter((_, i) => i !== b.picked) }), picked: null };
    case "tidy": return change(b, { tidy: { ...song.tidy, ...a.to } });
    case "slot": return change(b, { slots: song.slots.map((s, i) => (i === a.at ? a.slot : s)) });
    case "undo": { const last = b.past.at(-1); return last === undefined ? b : { ...b, song: last, past: b.past.slice(0, -1), picked: null, recording: false }; }
    case "open": return { ...change(b, a.song), picked: null, recording: false };
  }
}
/** Where one note ends up once it's cleaned up. */
export const asHeard = (song: Song, note: Played): Played => cleaned({ ...song, melody: [note] })[0] ?? note;
