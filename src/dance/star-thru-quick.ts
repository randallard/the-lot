/**
 * 🧪 A Star Thru for a couple nobody has solved, fast enough to make when they arrive (2026-12-28): start from the
 * nearest solved couples in the library, polish each a little, and keep the cheapest that would pass Ryan's eye. Measured on unseen couples in
 * `journal/2026-12-28-2-ryans-eye-and-an-even-stretch.md`.
 */
import { isNumber, isRecord, isString } from "../services/json-guards";
import type { CharacterBodyShape } from "../services/body-shapes";
import type { BakedTrack } from "./baked-tracks";
import { SOLVE_WEIGHTS, starThruBake, starThruProblem, type StarThruMetrics } from "./star-thru-solve";
import { features } from "./twirl-model";
import { PER, solve } from "./whole-move";

const LIBRARY_FORMAT = "townage-solve-library";
/** What one step of a stored number is worth: half a millimetre, or 0.03°. */
const STEP = 0.0005;

export interface Example { readonly x: readonly number[]; readonly v: Float64Array }
export interface Library { readonly examples: readonly Example[]; readonly mean: readonly number[]; readonly std: readonly number[] }

/** Solved couples as one small file: 16 bits a number, base64. */
export function packLibrary(examples: readonly Example[]) {
  const outputs = examples[0]?.v.length ?? 0;
  const bytes = new DataView(new ArrayBuffer(examples.length * outputs * 2));
  examples.forEach((e, i) => {
    e.v.forEach((x, k) => {
      const q = Math.round(x / STEP);
      if (Math.abs(q) > 32767) throw new RangeError(`packLibrary: ${String(x)} doesn't fit`);
      bytes.setInt16((i * outputs + k) * 2, q, true);
    });
  });
  let text = "";
  for (let i = 0; i < bytes.byteLength; i++) text += String.fromCharCode(bytes.getUint8(i));
  return { format: LIBRARY_FORMAT, version: 1, call: "star-thru", outputs, x: examples.map((e) => e.x.map((f) => Math.round(f * 1e5) / 1e5)), v: btoa(text) };
}

/** A packed library, or null if it isn't one this solver can start from. */
export function readLibrary(raw: unknown): Library | null {
  if (!isRecord(raw) || raw.format !== LIBRARY_FORMAT || !isNumber(raw.outputs) || raw.outputs === 0 || raw.outputs % PER !== 0 || !Array.isArray(raw.x) || !isString(raw.v)) return null;
  const outputs = raw.outputs;
  const xs = raw.x.filter((x): x is number[] => Array.isArray(x) && x.every(isNumber));
  const text = atob(raw.v);
  if (xs.length === 0 || xs.length !== raw.x.length || text.length !== xs.length * outputs * 2) return null;
  const bytes = new DataView(Uint8Array.from(text, (c) => c.charCodeAt(0)).buffer);
  const examples = xs.map((x, i) => ({ x, v: Float64Array.from({ length: outputs }, (_, k) => bytes.getInt16((i * outputs + k) * 2, true) * STEP) }));
  const width = xs[0]?.length ?? 0;
  const over = (f: (x: number, j: number) => number) => Array.from({ length: width }, (_, j) => xs.reduce((s, x) => s + f(x[j] ?? 0, j), 0) / xs.length);
  const mean = over((x) => x);
  const std = over((x, j) => (x - (mean[j] ?? 0)) ** 2).map((s) => Math.sqrt(s) || 1);
  return { examples, mean, std };
}

/** The `count` solved couples most like this one, nearest first. */
export function nearest(lib: Library, x: readonly number[], count: number): readonly Example[] {
  const far = (e: Example) => e.x.reduce((s, f, j) => s + (((x[j] ?? 0) - f) / (lib.std[j] ?? 1)) ** 2, 0);
  return lib.examples.map((e) => ({ e, d: far(e) })).sort((a, b) => a.d - b.d).slice(0, count).map(({ e }) => e);
}

/** 🧪 What Ryan passes by eye, as numbers (2026-12-28; metres, and times the arm's built length). */
const HIS_LINE = { clip: 0.063, hands: 0.072, jerk: 0.33, stretch: 3.2 } as const;
export const insideHisLine = (m: StarThruMetrics): boolean =>
  m.clip <= HIS_LINE.clip && m.holdGap <= HIS_LINE.hands && m.jerk <= HIS_LINE.jerk && m.stretch <= HIS_LINE.stretch;

export const QUICK = { starts: 3, more: 3, iterations: 300 } as const;

/**
 * The cheapest answer inside his line, or the cheapest of all if none is. The solver's cost and his line don't always
 * agree, so a dearer one can be the one that passes; and only a couple with none gets `more` starts. On 120 unseen
 * couples, 98 passed taking the cheapest of three, 102 the cheapest that passes, and 108 with three more (12-28).
 */
export function quickStarThru(lib: Library, shapes: readonly [CharacterBodyShape, CharacterBodyShape], iterations: number = QUICK.iterations): { bake: BakedTrack; ok: boolean } {
  const p = starThruProblem({ pairing: "quick", shapes, steers: [] });
  const starts = nearest(lib, features(p.bodies, p.paths), QUICK.starts + QUICK.more);
  const from = (examples: readonly Example[]) => examples.map(({ v }) => {
    const solved = solve(p.move, { init: v, iterations, rate: 0.01, rateEnd: 0.001, weights: SOLVE_WEIGHTS });
    const { bake, m } = starThruBake(p, solved, `a library couple and ${String(iterations)} steps`);
    return { bake, ok: insideHisLine(m), cost: solved.cost };
  }).sort((a, b) => a.cost - b.cost);
  const first = from(starts.slice(0, QUICK.starts));
  const passes = first.find((a) => a.ok);
  if (passes !== undefined) return passes;
  const all = [...first, ...from(starts.slice(QUICK.starts))].sort((a, b) => a.cost - b.cost);
  const best = all.find((a) => a.ok) ?? all[0];
  if (best === undefined) throw new Error("quickStarThru: the library is empty");
  return best;
}
