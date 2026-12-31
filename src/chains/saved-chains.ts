/**
 * 🧪 Chains of calls kept on this device (2026-12-29). A chain is every call from home to the next time everyone's home. Only the
 * calls are kept: square-one works out where they went, so an old chain gets every review there is, whenever it was danced.
 */
import { dance, type Danced, type SquareCall, type SquareSet } from "square-one";
import type { CallTime } from "./call-times";
import { arrayOf, isBoolean, isNumber, isRecord, isString, readStoredJson } from "../services/json-guards";

const WHERE = "square-dance-chains";
/** How many are kept without a star. A starred one stays until it's deleted. */
export const MOST = 60;
export interface Chain {
  /** When it was first danced (ms), which is also its name to the code. */
  readonly id: number;
  /** When it was last danced (ms), how often, and how fast (beats a minute). */
  readonly at: number;
  readonly times: number;
  readonly bpm: number;
  readonly star: boolean;
  readonly calls: readonly SquareCall[];
  /** Which of them were given right on the beat, the last time. */
  readonly onBeat?: readonly number[];
  /** When each was given, the last time, or null for one nobody timed. Left out if none were. */
  readonly timing?: readonly (CallTime | null)[];
}

const WHO: ReadonlySet<string> = new Set(["all", "couples", "heads", "sides", "centers", "outsides", "boys", "girls"]);
/** The right shape for a call: an Eight Chain Thru has up to eight hands. Whether it's one square-one still knows is for {@link danceChain} to say. */
const isCall = (x: unknown): x is SquareCall => isRecord(x) && isString(x.call) && isString(x.who) && WHO.has(x.who)
  && (x.count === undefined || (isNumber(x.count) && Number.isInteger(x.count) && x.count >= 1 && x.count <= 8)) && (x.way === undefined || x.way === "left" || x.way === "right") && (x.into === undefined || x.into === "middle" || x.into === "walking")
  && (x.face === undefined || x.face === "in" || x.face === "out" || x.face === "left" || x.face === "right") && (x.with === undefined || x.with === "partner" || x.with === "corner")
  && (x.rolls === undefined || (isString(x.rolls) && /^[lr-]{8}$/.test(x.rolls)))
  && (x.on === undefined || (isNumber(x.on) && [0.5, 1, 1.5, 2, 2.5, 3, 3.5].includes(x.on)));
const isTime = (x: unknown): x is CallTime | null => x === null || (isRecord(x) && (x.by === "voice" || x.by === "button") && [x.ahead, x.least, x.most, x.waiting].every(isNumber) && (x.said === undefined || (Array.isArray(x.said) && x.said.every(isNumber))) && (x.drowned === undefined || x.drowned === true));
const isChain = (x: unknown): x is Chain => isRecord(x) && isNumber(x.id) && isNumber(x.at) && isNumber(x.times) && isNumber(x.bpm) && x.bpm > 0 && isBoolean(x.star)
  && Array.isArray(x.calls) && x.calls.length > 0 && x.calls.every(isCall) && (x.onBeat === undefined || (Array.isArray(x.onBeat) && x.onBeat.every(isNumber))) && (x.timing === undefined || (Array.isArray(x.timing) && x.timing.length === x.calls.length && x.timing.every(isTime)));

/** Which calls they are. How far a star had turned before one isn't part of that: nobody called it. */
const keyOf = (calls: readonly SquareCall[]): string => calls.map(({ call, who, count, way, into, face, with: whom }) => [call, who, count, way, into, face, whom].join(" ")).join("/");

/** The chain with this one danced: a new one first, or the same calls again brought to the front. The oldest without a star go. */
export function withDanced(all: readonly Chain[], calls: readonly SquareCall[], bpm: number, now = Date.now(), onBeat: readonly number[] = [], timing: readonly (CallTime | null)[] = []): readonly Chain[] {
  const key = keyOf(calls);
  const known = all.find((c) => keyOf(c.calls) === key);
  // Two can't be danced in the same millisecond, but a clock can be put back.
  const id = known?.id ?? Math.max(now, ...all.map((c) => c.id + 1));
  const next = [{ id, at: now, times: (known?.times ?? 0) + 1, bpm, star: known?.star ?? false, calls, ...(onBeat.length > 0 ? { onBeat } : {}), ...(timing.length === calls.length && timing.some((t) => t !== null) ? { timing } : {}) }, ...all.filter((c) => c !== known)];
  let plain = 0;
  return next.filter((c) => c.star || ++plain <= MOST);
}

export const savedChains = (): readonly Chain[] => arrayOf(readStoredJson(WHERE), isChain);
/** Says whether they could be kept. */
export const storeChains = (all: readonly Chain[]): boolean => { try { localStorage.setItem(WHERE, JSON.stringify(all)); return true; } catch { return false; } };

/** The calls danced one after another from here, or null if one of them can't be, which a corrected call could do to an old chain. */
export function danceChain(from: SquareSet, calls: readonly SquareCall[]): readonly Danced[] | null {
  const out: Danced[] = [];
  let at = from;
  for (const call of calls) {
    const danced = dance(at, call);
    if (danced === null) return null;
    out.push(danced);
    at = danced.after;
  }
  return out;
}
