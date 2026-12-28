/**
 * 🧪 What Ryan thought of the made-up couples on `#judge` (2026-12-28), kept in the browser until it's sent.
 */
import { isRecord, isString } from "../services/json-guards";
import type { CharacterBodyShape } from "../services/body-shapes";
import { isBakedTrack, type BakedTrack } from "./baked-tracks";

export const JUDGE_FORMAT = "townage-judge";
export const LOOKS = ["fine", "almost", "wrong"] as const;
export type Look = (typeof LOOKS)[number];
export interface Answer { readonly look: Look | null; readonly note: string; /** The option on screen when he said so. */ readonly option?: string }
/** By the couple's sample number, so an answer can't land on another couple if the set is reordered. */
export type Answers = Readonly<Record<string, Answer>>;

/** A couple (`samplePair`'s number, under 25 the stock pairings, or a far one from 2000) and the dances made for them to choose from. */
export interface JudgeCouple { readonly sample: number; readonly shapes: readonly [CharacterBodyShape, CharacterBodyShape]; readonly options: readonly { readonly label: string; readonly bake: BakedTrack }[] }

export function readCouples(raw: unknown): readonly JudgeCouple[] {
  if (!isRecord(raw) || raw.format !== "townage-judge-set" || !Array.isArray(raw.couples)) return [];
  return raw.couples.filter((c): c is JudgeCouple =>
    isRecord(c) && typeof c.sample === "number" && Array.isArray(c.shapes) && c.shapes.length === 2 &&
    Array.isArray(c.options) && c.options.length > 0 && c.options.every((o) => isRecord(o) && isString(o.label) && isBakedTrack(o.bake)));
}

export function readAnswers(raw: unknown): Answers {
  if (!isRecord(raw)) return {};
  return Object.fromEntries(Object.entries(raw).flatMap(([id, a]) =>
    isRecord(a) && isString(a.note) ? [[id, { look: LOOKS.find((l) => l === a.look) ?? null, note: a.note, ...(isString(a.option) ? { option: a.option } : {}) }]] : []));
}
