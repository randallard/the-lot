/** 🧪 `#beat-test`'s state (2026-12-29): the same ten calls with no music, with it on the speaker, and in headphones. One pure reducer; times are passed in. */
import { hearCalls } from "../voice/sound-alike";

export type With = "nothing" | "speaker" | "headphones";
/** The ten, by the vocabulary's names, all with a different sound. */
export const TEN = ["star-thru", "swing-thru", "allemande-left", "square-thru", "bend-the-line", "right-and-left-thru", "pass-the-ocean", "california-twirl", "veer-left", "promenade"] as const;

export interface Said { readonly call: string; readonly shown: number; /** When it was named, or null if he said it wasn't. */ readonly named: number | null; /** When speech last ended before that, by the level meter. */ readonly quiet: number | null; /** Everything the recogniser wrote meanwhile. */ readonly wrote: readonly string[] }
export interface Round { readonly music: With; readonly bpm: number; readonly said: readonly Said[]; /** The room's level, with nobody talking (band-passed RMS). */ readonly room: number | null }
export interface BeatTest { readonly rounds: readonly Round[]; readonly now: (Round & { readonly shown: number; readonly quiet: number | null; readonly wrote: readonly string[] }) | null; readonly notice: string | null }
export type BeatTestAction =
  | { readonly type: "start"; readonly music: With; readonly bpm: number; readonly at: number }
  | { readonly type: "wrote"; readonly text: string; readonly at: number }
  | { readonly type: "quiet"; readonly at: number }
  | { readonly type: "room"; readonly level: number }
  | { readonly type: "bpm"; readonly bpm: number }
  | { readonly type: "missed"; readonly at: number }
  | { readonly type: "stop" }
  | { readonly type: "notice"; readonly text: string | null };

export const NOT_STARTED: BeatTest = { rounds: [], now: null, notice: null };
export const callNow = (s: BeatTest): string | null => (s.now === null ? null : (TEN[s.now.said.length] ?? null));

function next(s: BeatTest, named: number | null, at: number): BeatTest {
  const call = callNow(s);
  if (s.now === null || call === null) return s;
  const { shown, quiet, wrote, ...round } = s.now;
  const said = [...round.said, { call, shown, named, quiet, wrote }];
  return said.length < TEN.length
    ? { ...s, now: { ...round, said, shown: at, quiet: null, wrote: [] } }
    // Done again, it's the latest that counts.
    : { ...s, now: null, rounds: [...s.rounds.filter((r) => r.music !== round.music), { ...round, said }] };
}
export function reduceBeatTest(s: BeatTest, a: BeatTestAction): BeatTest {
  if (a.type === "notice") return { ...s, notice: a.text };
  if (a.type === "start") return { ...s, notice: null, now: { music: a.music, bpm: a.bpm, said: [], room: null, shown: a.at, quiet: null, wrote: [] } };
  if (s.now === null) return s;
  switch (a.type) {
    case "stop": return { ...s, now: null };
    case "bpm": return { ...s, now: { ...s.now, bpm: a.bpm } };
    // The quietest it's been: that's the music getting in, or nothing.
    case "room": return { ...s, now: { ...s.now, room: Math.min(s.now.room ?? Infinity, a.level) } };
    case "quiet": return { ...s, now: { ...s.now, quiet: a.at } };
    case "missed": return next(s, null, a.at);
    case "wrote": {
      const wrote = s.now.wrote.at(-1) === a.text ? s.now.wrote : [...s.now.wrote, a.text];
      const heard = { ...s, now: { ...s.now, wrote } };
      return hearCalls(a.text, null).some(({ call }) => call.id === callNow(s)) ? next(heard, a.at, a.at) : heard;
    }
  }
}
