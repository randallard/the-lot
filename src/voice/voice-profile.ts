/** 🧪 What the page has learned about people who call: kept on this device, and nowhere else (2026-12-29). */
import { arrayOf, isNumber, isRecord, isString, readStoredJson } from "../services/json-guards";
import type { Learned } from "./floor-calls";

export interface Voice {
  readonly name: string;
  readonly learned: readonly Learned[];
  /** From when they stop talking to when the call's been written down (ms), or null if it couldn't be timed. */
  readonly lag: number | null;
  /** How long to wait for the rest of a call (ms). */
  readonly pause: number;
}
export interface Voices { readonly all: readonly Voice[]; /** Whose is in use, by name. */ readonly using: string | null }
export const NO_VOICES: Voices = { all: [], using: null };

export const inUse = ({ all, using }: Voices): Voice | null => all.find((v) => v.name === using) ?? null;
/** Keeps a voice, in place of any by the same name, and uses it. */
export const keep = ({ all }: Voices, voice: Voice): Voices => ({ all: [...all.filter((v) => v.name !== voice.name), voice], using: voice.name });
export const forget = ({ all, using }: Voices, name: string): Voices => ({ all: all.filter((v) => v.name !== name), using: using === name ? null : using });

const isLearned = (x: unknown): x is Learned => isRecord(x) && isString(x.id) && Array.isArray(x.words) && x.words.length > 0 && x.words.every(isString);
const isVoice = (x: unknown): x is Voice => isRecord(x) && isString(x.name) && x.name !== "" && Array.isArray(x.learned) && (x.lag === null || isNumber(x.lag)) && isNumber(x.pause) && x.pause >= 200 && x.pause <= 2000;
/** Whatever was stored, as far as it makes sense. */
export function readVoices(stored: unknown): Voices {
  if (!isRecord(stored)) return NO_VOICES;
  const all = arrayOf(stored.all, isVoice).map((v) => ({ ...v, learned: arrayOf(v.learned, isLearned) }));
  return { all, using: isString(stored.using) && all.some((v) => v.name === stored.using) ? stored.using : null };
}

const KEY = "square-dance-voices";
export const loadVoices = (): Voices => readVoices(readStoredJson(KEY));
/** False if the browser won't keep it (a private window, say): it still works until the page is closed. */
export function saveVoices(voices: Voices): boolean {
  try { localStorage.setItem(KEY, JSON.stringify(voices)); return true; } catch { return false; }
}
