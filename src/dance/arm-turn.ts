/**
 * 🧪 **The forearm hold** (2026-12-28, exploratory), for any two bodies turning by the left (by the right it's the same in the mirror): side by side facing opposite ways,
 * each hand at the other's elbow. Worked out directly, like `pull-by.ts`, with nothing solved. The two forearms lie along the
 * line between the elbows, so it slopes when one dancer is taller, and nobody has to change size to make it level
 * (`forearm-hold.ts` has the solver's own hold, which does).
 */
import type { CharacterBodyShape } from "../services/body-shapes";
import { lateralClearance, rigidParts } from "../services/body-shapes";
import { armDials, bent, hanging, placedArm } from "./greeting";
import { armPoints, bodyOf, fromDials, type Body, type Vec } from "./whole-move";

/** How far an upper arm is raised toward the other: this for two of a height, and within these for two who aren't (radians). */
const RAISE = { usual: 0.35, least: 0.1, most: 1.3 } as const;
/** Air between the two bodies at the least (m). */
const AIR = 0.05;
/** Beats for the arm to come up, and to go down again. */
const UP = 0.9;
const DOWN = 0.7;

interface Half { readonly body: Body; readonly hand: Vec; readonly pole: Vec }
export interface ArmTurn {
  /** Between the two of them, middle to middle (m), while they turn. */
  readonly apart: number;
  readonly halves: readonly [Half, Half];
  /** The longer-drawn arm, in times its own length. */
  readonly stretch: number;
}

const smooth = (u: number) => { const t = Math.min(1, Math.max(0, u)); return t * t * (3 - 2 * t); };
const away = (p: Vec, q: Vec) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);

export function armTurn(sa: CharacterBodyShape, sb: CharacterBodyShape): ArmTurn {
  const [a, b] = [bodyOf(sa), bodyOf(sb)];
  // Both elbows as near one height as their arms let them be.
  const low = (x: Body) => x.shoulder[0][1] - x.upper0 * Math.cos(RAISE.usual);
  const height = (low(a) + low(b)) / 2;
  const elbow = (x: Body): Vec => {
    const [s, u] = [x.shoulder[0], x.upper0];
    const raise = Math.acos(Math.min(Math.cos(RAISE.least), Math.max(Math.cos(RAISE.most), (s[1] - height) / u)));
    return [s[0] + u * Math.sin(raise), s[1] - u * Math.cos(raise), s[2]];
  };
  const [ea, eb] = [elbow(a), elbow(b)];
  const clasp = 0.6 * Math.max(a.handR + b.forearmR, b.handR + a.forearmR);
  const long = Math.max(a.fore0, b.fore0);
  // The other faces the opposite way with me on their left too, so their place (x, z) is my (apart − x, −z).
  const across = Math.sqrt(Math.max(0, long ** 2 - (ea[1] - eb[1]) ** 2 - (ea[2] + eb[2]) ** 2));
  const apart = Math.max(ea[0] + eb[0] + across, lateralClearance(rigidParts(sa), rigidParts(sb)) + AIR);
  const half = (me: Body, e: Vec, them: Body, theirs: Vec): Half => {
    const to: Vec = [apart - theirs[0], theirs[1], -theirs[2]];
    const far = Math.max(1e-6, away(e, to));
    // At the other's elbow, or as far up their forearm as mine reaches; past half way whatever it takes.
    const reach = Math.max(Math.min(me.fore0, far - 0.5 * clasp), far - them.fore0, 0.55 * far);
    const u = reach / far;
    // Side by side, each a little to their own front of the other's.
    const hand: Vec = [e[0] + (to[0] - e[0]) * u, e[1] + (to[1] - e[1]) * u, e[2] + (to[2] - e[2]) * u + (me.forearmR + them.forearmR) / 2];
    const s = me.shoulder[0];
    return { body: me, hand, pole: [e[0] - s[0], e[1] - s[1], e[2] - s[2]] };
  };
  const halves = [half(a, ea, b, eb), half(b, eb, a, ea)] as const;
  return { apart, halves, stretch: Math.max(...halves.map((h) => away(h.hand, h.body.shoulder[0]) / (h.body.upper0 + h.body.fore0))) };
}

/** A body's other side: the same place in the mirror. */
const mirrored = ([x, y, z]: Vec): Vec => [-x, y, z];
const HAND = ["left", "right"] as const;

/** The left arm `beat` beats in, for a hold from `join` to `release`: where its hand is, and how much of the way there. */
function handAt({ body, hand }: Half, join: number, release: number, beat: number): { at: Vec; out: number } | null {
  const out = smooth((beat - join + UP) / UP) * smooth((release + DOWN - beat) / DOWN);
  if (out <= 0) return null;
  const hang = hanging(body, 0);
  const bow = 0.12 * Math.sin(Math.PI * out);
  const at = (i: 0 | 1 | 2) => hang[i] + (hand[i] - hang[i]) * out;
  return { at: [at(0) + bow, at(1), at(2)], out };
}
/** The dials for it, for the left arm (`side` 0) or the right. */
export function turnArm(half: Half, join: number, release: number, side: 0 | 1 = 0): (beat: number, d: number) => Record<string, number> {
  return (beat, d) => {
    const now = handAt(half, join, release, beat);
    if (now === null) return {};
    const [at, pole] = side === 0 ? [now.at, half.pole] : [mirrored(now.at), mirrored(half.pole)];
    return { ...armDials(half.body, side, at, pole, d), [`${String(d)}.hand-${HAND[side]}.roll`]: 90 * now.out };
  };
}
/** Where the elbow and hand are, in the dancer's own frame, for checking what they run into. */
export function turnPoints(half: Half, join: number, release: number): (beat: number) => { readonly s: Vec; readonly e: Vec; readonly h: Vec } | null {
  return (beat) => { const now = handAt(half, join, release, beat); return now === null ? null : { s: half.body.shoulder[0], e: bent(half.body, 0, now.at, half.pole).e, h: now.at }; };
}

/** An arm going from the hand it's holding, in `held`, to the forearm hold in `to`, there by `join`: elbow and hand each straight across. */
export function slidingUp(shape: CharacterBodyShape, held: Readonly<Record<string, number>>, to: (beat: number, d: number) => Record<string, number>, join: number, side: 0 | 1 = 0): (beat: number, d: number) => Record<string, number> {
  const body = bodyOf(shape);
  const [a, b] = [held, to(join, 0)].map((dials) => armPoints(body, side, fromDials(dials, 0, body).arms[side])) as [ReturnType<typeof armPoints>, ReturnType<typeof armPoints>];
  const across = (p: Vec, q: Vec, u: number): Vec => [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u, p[2] + (q[2] - p[2]) * u];
  return (beat, d) => {
    if (beat >= join) return to(beat, d);
    const t = Math.max(0, beat / join);
    const u = t * t * (3 - 2 * t);
    return { ...placedArm(body, side, across(a.e, b.e, u), across(a.h, b.h, u), d), [`${String(d)}.hand-${HAND[side]}.roll`]: 90 * u };
  };
}
