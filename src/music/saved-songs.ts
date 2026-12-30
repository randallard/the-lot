/** 🧪 Tunes kept on this device, by name (2026-12-29). Anything that isn't a tune any more is left out. */
import { arrayOf, isBoolean, isNumber, isRecord, isString, readStoredJson } from "../services/json-guards";
import { inBounds } from "./beat-clock";
import { BARS, chordsIn, PHRASE, phraseNotes, SLOTS, TOP, type Beat, type Played, type Song } from "./song";

const WHERE = "square-dance-tunes";
export interface Saved { readonly name: string; readonly song: Song }

const oneOf = <T extends string | number>(all: readonly T[]) => (x: unknown): x is T => all.some((a) => a === x);
const listOf = <T>(x: unknown, n: number, ok: (v: unknown) => v is T): x is readonly T[] => Array.isArray(x) && x.length === n && x.every(ok);
const isPlayed = (x: unknown): x is Played => isRecord(x) && isNumber(x.beat) && x.beat >= 0 && x.beat < PHRASE && isNumber(x.long) && x.long > 0 && isNumber(x.step) && Number.isInteger(x.step) && x.step >= 0 && x.step <= TOP;
const isBeat = (x: unknown): x is Beat => isRecord(x) && listOf(x.steps, 8, oneOf(["strong", "soft", "off"])) && oneOf(["boom", "stomp", "clap", "block"])(x.down) && oneOf(["brush", "strum", "both", "nothing"])(x.between) && oneOf(["alternate", "home", "none"])(x.bass) && isBoolean(x.run);
export const isSong = (x: unknown): x is Song =>
  isRecord(x) && isNumber(x.key) && Number.isInteger(x.key) && x.key >= 0 && x.key < 12 && isBoolean(x.minor) && listOf(x.chords, BARS, oneOf(chordsIn(x.minor))) && isBeat(x.beat)
  && isNumber(x.bpm) && inBounds(x.bpm) === x.bpm && Array.isArray(x.melody) && x.melody.every(isPlayed)
  && isRecord(x.tidy) && oneOf([0, 1, 0.5, 0.25])(x.tidy.grid) && isBoolean(x.tidy.tight) && isBoolean(x.tidy.fit) && listOf(x.slots, SLOTS, oneOf(["tune", "home", "high", "band"]));
/**
 * A tune as text, for sending to somebody who can look into how it sounds: everything it's made of, and what comes out in each quarter.
 * `beat` is where it was in the 64 when this was asked for, if it was playing.
 */
export const asText = (name: string, song: Song, beat: number | null): string => JSON.stringify({
  tune: name === "" ? "no name" : name, beat, song,
  heard: song.slots.map((slot) => ({ slot, notes: phraseNotes(song, slot).filter((n) => n.part === "melody").map(({ beat: at, long, pitch, loud }) => [at, long, pitch, loud].map((n) => Math.round((n ?? 0) * 100) / 100)) })),
});
const isSaved = (x: unknown): x is Saved => isRecord(x) && isString(x.name) && x.name !== "" && isSong(x.song);

export const savedSongs = (): readonly Saved[] => arrayOf(readStoredJson(WHERE), isSaved);
const put = (all: readonly Saved[]): boolean => { try { localStorage.setItem(WHERE, JSON.stringify(all)); return true; } catch { return false; } };
/** Under a name that's been used, it takes that one's place. Says whether it could be kept. */
export const saveSong = (name: string, song: Song): boolean => put([{ name, song }, ...savedSongs().filter((s) => s.name !== name)]);
export const deleteSong = (name: string): boolean => put(savedSongs().filter((s) => s.name !== name));
