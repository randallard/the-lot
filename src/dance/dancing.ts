/** 🧪 What dancers' arms do in a call (2026-12-30): shared by the squares page and `#learn`. From the call's plan, or from what was worked out ahead for a Star Thru. */
import { DANCERS, type Danced } from "square-one";
import type { CharacterBodyShape } from "../services/body-shapes";
import { blendPoses, sampleBaked, type BakedTrack } from "./baked-tracks";
import { STAR, type Called } from "./called";
import { fade, stride, type Idle } from "./idle";
import { coupleKey, theQuickFloor } from "./quick-floor";
import type { SquareSet } from "./square-set";
import { bodyOf, restArm, toDials } from "./whole-move";

/** Beats to raise the arms out of a hang, or drop them back. */
const ARMS = 1;

type Pair = readonly [CharacterBodyShape, CharacterBodyShape];
export interface Dance { readonly pair: Pair; readonly key: string; readonly rest: Record<string, number>; readonly sides: readonly [number, number] }

const danceOf = (a: CharacterBodyShape, b: CharacterBodyShape): Dance => {
  const rest: Record<string, number> = {};
  [a, b].forEach((shape, d) => {
    const arm = restArm(bodyOf(shape));
    for (const [key, v] of Object.entries(toDials({ x: 0, z: 0, yaw: 0, arms: [arm, arm] }, d))) if (!key.includes(".torso.")) rest[key] = v;
    for (const side of ["left", "right"]) rest[`${String(d)}.forearm-${side}.turn`] = 0;
    rest[`${String(d)}.offset.x`] = 0;
    rest[`${String(d)}.offset.z`] = 0;
  });
  return { pair: [a, b], key: coupleKey([a, b]), rest, sides: [a.forearm.radialSegments, b.forearm.radialSegments] };
};
const known = new WeakMap<SquareSet, Map<string, Dance>>();
/** Two of a square as a pair, him first. */
export function pairIn(set: SquareSet, beau: number, belle: number): Dance {
  const mine = known.get(set) ?? new Map<string, Dance>();
  known.set(set, mine);
  const name = `${String(beau)} ${String(belle)}`;
  const [a, b] = [set.shapes[beau], set.shapes[belle]];
  if (a === undefined || b === undefined) throw new RangeError("SquaresScene: a square without its eight");
  const dance = mine.get(name) ?? danceOf(a, b);
  mine.set(name, dance);
  return dance;
}
/** The pairs in this square who need their arms worked out for a call. */
export const starsOf = (set: SquareSet, { steps: [step] }: Danced): Dance[] => (step?.figure === "star-thru" ? step.pairs.map((two) => { const [a, b] = two.map((k) => DANCERS.indexOf(k)).sort((x, y) => (x % 2) - (y % 2)); return pairIn(set, a ?? 0, b ?? 1); }) : []);

export const bakeOf = (key: string): BakedTrack | undefined => {
  const a = theQuickFloor.answer(key);
  return typeof a === "object" ? a.bake : undefined;
};

/** The pair's arms, `t` through their call: out of a hang before it, back to one after. */
export function armsAt({ rest, sides }: Dance, bake: BakedTrack | undefined, t: number): Record<string, number> {
  if (bake === undefined) return rest;
  const away = (t < 0 ? -t : Math.max(0, t - 1)) * STAR / ARMS;
  if (away >= 1) return rest;
  const pose = sampleBaked(bake, t, sides);
  return away === 0 ? pose : blendPoses(pose, rest, away * away * (3 - 2 * away));
}

/** What someone's arms do in a call: a hand to each in turn, and a step to the beat, the arms swinging a little when they aren't giving one. */
export function armsIn(plan: Called, dancer: number, beat: number): { idle: Idle; hand: Record<string, number> } {
  const uses = plan.uses[dancer] ?? [];
  const free = (side: 0 | 1) => Math.min(1, ...uses.filter((a) => a.side === side).map((a) => Math.max(0, a.from - beat, beat - a.to) / 0.4));
  const step = stride(0.62 * beat, plan.active[dancer] === true ? 0.6 * Math.max(0, Math.min(1, beat, plan.beats - beat)) : 0);
  const [l, r] = [fade(step, free(0)).arms[0], fade(step, free(1)).arms[1]];
  return { idle: { ...step, arms: [l, r] }, hand: Object.assign({}, ...uses.filter((a) => beat > a.from && beat < a.to).map((a) => a.dials(beat, 0))) as Record<string, number> };
}

/** How long hands take to drop when a wave breaks up to go and chat (s). */
export const LET_GO = 0.35;
/** Dancer `i`'s joined hands, `u` of the way up from hanging. */
export function lowered(set: SquareSet, i: number, hands: Readonly<Record<string, number>>, u: number): Record<string, number> {
  if (u >= 1) return hands;
  const rest = pairIn(set, i, i).rest;
  const hang = Object.fromEntries(Object.keys(hands).map((k) => [k, rest[k] ?? 0]));
  return blendPoses(hang, hands, u * u * (3 - 2 * u));
}
