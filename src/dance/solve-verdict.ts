/**
 * 🧪 Keep or toss (2026-12-26): what Ryan decided about a solve made in `#review2`, and all that went into
 * it. The dev server (`vite.config.ts`) files it: a kept solve becomes the couple's bake, and either way
 * it's an example of what he likes for the model to start from.
 *
 * Imported by `vite.config.ts`, so nothing here may need the browser or Vite.
 */
import { isNumber, isRecord, isString } from "../services/json-guards.ts";

export const VERDICT_FORMAT = "townage-solve-verdict";

/** The calls whose bakes this may replace. The file name is made from it, so it's a list and not a pattern. */
const CALLS = ["star-thru"] as const;
const PAIRING = /^[a-z]+-[a-z]+$/;

/** As much of a `BakedTrack` as filing it needs. */
interface FiledBake {
  readonly format: string;
  readonly call: string;
  readonly pairing: string;
  readonly bodies: readonly string[];
  readonly keyframes: readonly { readonly t: number; readonly values: Readonly<Record<string, number>> }[];
}

export interface SolveVerdict<B extends FiledBake = FiledBake> {
  readonly format: typeof VERDICT_FORMAT;
  readonly version: 1;
  readonly verdict: "kept" | "tossed";
  /** The torso change it was solved with, 0–1. */
  readonly torso: number;
  /** The keyframes that steered it: only the dials he set. */
  readonly steers: readonly { readonly t: number; readonly weight: number; readonly set: Readonly<Record<string, number>> }[];
  /** What the comparison showed him, the bake it was up against first (m, and × for stretch). */
  readonly measured: { readonly before: object | undefined; readonly after: object | undefined };
  readonly bake: B;
}

const isMoment = (k: unknown) => isRecord(k) && isNumber(k["t"]) && k["t"] >= 0 && k["t"] <= 1 && isRecord(k["values"]) && Object.values(k["values"]).every(isNumber);

/** A verdict as it came over the wire, or what's wrong with it. */
export function readVerdict(raw: unknown): SolveVerdict | string {
  if (!isRecord(raw) || raw["format"] !== VERDICT_FORMAT || raw["version"] !== 1) return `not a ${VERDICT_FORMAT}`;
  if (raw["verdict"] !== "kept" && raw["verdict"] !== "tossed") return "neither kept nor tossed";
  if (!isNumber(raw["torso"]) || !Array.isArray(raw["steers"]) || !isRecord(raw["measured"])) return "missing what it was solved from";
  const bake = raw["bake"];
  if (!isRecord(bake) || bake["format"] !== "townage-baked-track") return "no bake in it";
  if (!CALLS.some((c) => c === bake["call"])) return `can't file a ${String(bake["call"])} solve`;
  if (!isString(bake["pairing"]) || !PAIRING.test(bake["pairing"])) return "not a couple's name";
  if (!Array.isArray(bake["bodies"]) || bake["bodies"].length !== 2 || !bake["bodies"].every(isString)) return "no bodies";
  if (!Array.isArray(bake["keyframes"]) || bake["keyframes"].length < 2 || !bake["keyframes"].every(isMoment)) return "its poses are damaged";
  return raw as unknown as SolveVerdict /* cast: every field filing reads was just checked (ADR-0071) */;
}

/**
 * The files a verdict makes, given the couple's bake as it stands. A bake is only ever replaced, by one
 * for the same call, couple and bodies. The example of a tossed solve leaves the poses out: what
 * was asked for and how it measured is the part worth learning from.
 */
export function filing(v: SolveVerdict, existing: unknown, stamp: string): { bake?: { name: string; body: unknown }; example: { name: string; body: unknown } } | string {
  const { call, pairing, bodies } = v.bake;
  if (!isRecord(existing) || existing["call"] !== call || existing["pairing"] !== pairing || JSON.stringify(existing["bodies"]) !== JSON.stringify(bodies)) return `${pairing} has no ${call} bake for these bodies to replace`;
  const { keyframes: _poses, ...unposed } = v.bake;
  const kept = v.verdict === "kept";
  return {
    ...(kept ? { bake: { name: bakeName(v), body: v.bake } } : {}),
    example: { name: `${call}.${pairing}.${stamp}.${v.verdict}.json`, body: { ...v, at: stamp, bake: kept ? v.bake : unposed } },
  };
}

export const bakeName = (v: SolveVerdict) => `${v.bake.call}.${v.bake.pairing}.json`;
