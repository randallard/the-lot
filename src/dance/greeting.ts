/**
 * 🧪 **Greetings** (2026-12-28, exploratory): who greets whom and how, and a handshake for any two bodies.
 *
 * Where the hands meet is a contact move's rules (ADR-0016), authored as {@link handshakeMove} beside the fist bump's: right
 * to right, at the height between their elbows, nearer whoever reaches less far. The arm there is two lengths and a bent elbow,
 * in dials, so it's drawn like everything else on the dance floor.
 */
import { lateralClearance, rigidParts, type CharacterBodyShape } from "../services/body-shapes";
import { armMetrics, gripHeight, type ArmMetrics } from "./arm-pose";
import { closestComfortable, makeAnchor, makeConstraint, makeContactMove, resolveConstraint, stancePlacements, type ContactMove } from "./contact-move";
import { bumpContact, maxSeparation } from "./fist-bump";
import { bodyOf, segSeg, type Body, type Vec } from "./whole-move";

/** What somebody is happy with, from least to most. */
const STYLES = ["none", "shake", "hug"] as const;
export type Style = (typeof STYLES)[number];

/** The most a dancer is happy with from someone who comes over, by a number of their own (0 to 1). Few mind either. */
export const styleOf = (n: number): Style => (n < 0.04 ? "none" : n < 0.18 ? "shake" : "hug");

/** What two people do: never more than either of them is happy with (consent is the receiver's, planning ADR-0010). */
export const agreed = (a: Style, b: Style): Style => STYLES[Math.min(STYLES.indexOf(a), STYLES.indexOf(b))] ?? "none";

/**
 * What the one going round offers, by Ryan's etiquette (2026-12-28): a beau shakes hands with a beau and hugs a belle, a belle
 * hugs both, and either might be someone who shakes hands with everyone.
 */
export const offers = (goer: "beau" | "belle", to: "beau" | "belle", shaker: boolean): Style =>
  shaker || (goer === "beau" && to === "beau") ? "shake" : "hug";

/**
 * What a couple gets: something each, or nobody touches either, "never just one of a couple and ignore the other" (Ryan).
 */
export function coupleGets(goer: "beau" | "belle", shaker: boolean, likes: readonly [beau: Style, belle: Style]): readonly [Style, Style] {
  const each = [agreed(offers(goer, "beau", shaker), likes[0]), agreed(offers(goer, "belle", shaker), likes[1])] as const;
  return each.includes("none") ? ["none", "none"] : each;
}

/** Seconds from a hand going out to it hanging again, and the ends of that. */
export const SHAKE = 1.9;
const REACH = 0.45;
const PUMPS = 3;
/** Comfortable: this much of the furthest they could stand and still touch. */
const COMFORTABLE = 0.82;

export function handshakeMove(): ContactMove {
  return makeContactMove("handshake", {
    id: "builtin-handshake",
    outOfRange: "reach",
    tags: ["greeting", "contact"],
    envelope: { extend: REACH, hold: SHAKE - 2 * REACH, withdraw: REACH },
    constraints: [makeConstraint({
      id: "builtin-handshake-hands",
      anchors: [makeAnchor("A", { side: "right", hand: "open" }), makeAnchor("B", { side: "right", hand: "open" })] as const,
      horizontal: "reach-fraction",
      vertical: "mean-elbow",
      aim: "natural",
    })],
  });
}
const MOVE = handshakeMove();

/** Air between two faces saying hello (m), measured from the noses `Dancer` draws: 1.23 head radii out from the head's middle. */
const FACES = 0.16;
const NOSE = 1.23;
/** How far apart two have to stand for that. Heads at different heights still count: a nose at someone's chest is as near. */
const faceRoom = (a: CharacterBodyShape, b: CharacterBodyShape): number => {
  const front = ({ head, body }: CharacterBodyShape) => Math.max(head.offsetZ + NOSE * head.radius, body.radius);
  return front(a) + front(b) + FACES;
};

/** One person's half: where their right hand goes, in their own frame (facing +z, left +x). */
interface Half { readonly body: Body; readonly hand: Vec; readonly roll: number; readonly nod: number }
export interface Handshake {
  /** How far apart they stand, middle to middle. */
  readonly apart: number;
  readonly a: Half;
  readonly b: Half;
  /** The longer-drawn arm, in times its own length; 1 or less is no stretch at all. */
  readonly stretch: number;
}

const D = 180 / Math.PI;
const smooth = (u: number) => { const t = Math.min(1, Math.max(0, u)); return t * t * (3 - 2 * t); };
const away = (p: Vec, q: Vec) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);

/** The handshake for these two. `room` is how close they may stand, if that's further than their bodies need. */
export function handshake(sa: CharacterBodyShape, sb: CharacterBodyShape, room = 0): Handshake {
  const ma = armMetrics(sa);
  const mb = armMetrics(sb);
  const c = MOVE.constraints[0];
  if (c === undefined) throw new RangeError("handshake: no constraint");
  const height = gripHeight(ma, mb);
  const apart = Math.max(closestComfortable(ma, mb), faceRoom(sa, sb), room, COMFORTABLE * maxSeparation(ma, mb, height));
  const { a: pa, b: pb } = stancePlacements(MOVE, apart);
  const at = resolveConstraint(bumpContact(), c, ma, mb, pa, pb);
  const ahead = Math.hypot(at.x - pa.x, at.z - pa.z);
  const half = (shape: CharacterBodyShape, m: ArmMetrics, other: ArmMetrics, z: number): Half => {
    const body = bodyOf(shape);
    // Palm to palm: each hand half a hand's thickness to its owner's right of the line between them.
    const thick = shape.hand.open.radius * shape.hand.open.flattenZ;
    const eyes = (x: ArmMetrics, s: CharacterBodyShape) => x.rigOriginY + bodyOf(s).head.c[1];
    const down = eyes(m, shape) - eyes(other, other === mb ? sb : sa);
    return { body, hand: [-thick, height - m.rigOriginY, z], roll: 90, nod: Math.max(-22, Math.min(22, Math.atan2(down, apart) * D)) };
  };
  const a = half(sa, ma, mb, ahead);
  const b = half(sb, mb, ma, apart - ahead);
  const stretch = Math.max(...[a, b].map((h) => away(h.hand, h.body.shoulder[1]) / (h.body.upper0 + h.body.fore0)));
  return { apart, a, b, stretch };
}

type Side = 0 | 1;
const SIDES = ["left", "right"] as const;
/** Which way an elbow goes for a handshake: back when the arm hangs, down when it reaches forward. */
const ELBOW: Vec = [-0.35, -1, -1];

/** Where the elbow and hand are for an arm with its hand at `to`, elbow toward `pole`. Too short for it, it's drawn longer, both halves alike. */
export function bent(body: Body, side: Side, to: Vec, pole: Vec): { e: Vec; h: Vec; u: number } {
  const s = body.shoulder[side];
  const d = Math.max(1e-6, away(to, s));
  const k = Math.max(1, d / (body.upper0 + body.fore0));
  const u = body.upper0 * k;
  const f = body.fore0 * k;
  const dir: Vec = [(to[0] - s[0]) / d, (to[1] - s[1]) / d, (to[2] - s[2]) / d];
  const reach = Math.min(u + f, Math.max(Math.abs(u - f) + 1e-6, d));
  const along = (reach * reach + u * u - f * f) / (2 * reach);
  const off = Math.sqrt(Math.max(0, u * u - along * along));
  const dot = pole[0] * dir[0] + pole[1] * dir[1] + pole[2] * dir[2];
  const out: Vec = [pole[0] - dot * dir[0], pole[1] - dot * dir[1], pole[2] - dot * dir[2]];
  const n = Math.max(1e-6, Math.hypot(...out));
  const at = (i: 0 | 1 | 2) => s[i] + dir[i] * along + (out[i] / n) * off;
  return { e: [at(0), at(1), at(2)], h: to, u };
}

interface ArmAngles { raise: number; toward: number; ulen: number; pitch: number; heading: number; flen: number }
/** An arm with its elbow at `e` and hand at `h`, in dials. */
function angles(body: Body, side: Side, at: Vec, to: Vec): ArmAngles {
  const s = body.shoulder[side];
  const e: Vec = [at[0] - s[0], at[1] - s[1], at[2] - s[2]];
  const w: Vec = [to[0] - at[0], to[1] - at[1], to[2] - at[2]];
  const u = Math.max(1e-6, Math.hypot(...e));
  const fl = Math.max(1e-6, Math.hypot(...w));
  const g = side === 0 ? 1 : -1;
  return {
    raise: Math.acos(Math.max(-1, Math.min(1, -e[1] / u))) * D,
    toward: Math.atan2(g * e[0], e[2]) * D,
    ulen: u * 100,
    pitch: Math.asin(Math.max(-1, Math.min(1, w[1] / fl))) * D,
    heading: Math.atan2(g * w[0], w[2]) * D,
    flen: fl * 100,
  };
}
/** The arm that puts its hand at `to`, in dials. */
export const armTo = (body: Body, to: Vec, side: Side = 1, pole: Vec = ELBOW): ArmAngles => angles(body, side, bent(body, side, to, pole).e, to);

export const armDials = (body: Body, side: Side, to: Vec, pole: Vec, d: number): Record<string, number> => placedArm(body, side, bent(body, side, to, pole).e, to, d);
/** The same for an elbow and hand already worked out. */
export function placedArm(body: Body, side: Side, e: Vec, h: Vec, d: number): Record<string, number> {
  const arm = angles(body, side, e, h);
  const k = String(d);
  const s = SIDES[side];
  return {
    [`${k}.upper-arm-${s}.raise`]: arm.raise,
    [`${k}.upper-arm-${s}.toward`]: arm.toward,
    [`${k}.upper-arm-${s}.length`]: arm.ulen,
    [`${k}.forearm-${s}.pitch`]: arm.pitch,
    [`${k}.forearm-${s}.heading`]: arm.heading,
    [`${k}.forearm-${s}.length`]: arm.flen,
  };
}
export const hanging = (body: Body, side: Side): Vec => { const s = body.shoulder[side]; return [s[0], s[1] - body.upper0 - body.fore0, s[2]]; };

/** How far out the hand is, 0 to 1, `t` seconds in. Everything else they were doing fades by it. */
export const shakeAt = (t: number): number => smooth(t / REACH) * smooth((SHAKE - t) / REACH);

/** Dials for dancer `d`'s right arm and head, `t` seconds into a handshake; none outside it. */
export function shakeDials(half: Half, t: number, d: number): Record<string, number> {
  const out = shakeAt(t);
  if (out <= 0) return {};
  const { body, hand } = half;
  // Both hands go up and down as one: the same height added to each.
  const pump = 0.05 * Math.sin(((t - REACH) / (SHAKE - 2 * REACH)) * PUMPS * 2 * Math.PI) * smooth((out - 0.8) / 0.2);
  const hang = hanging(body, 1);
  const at = (i: 0 | 1 | 2) => hang[i] + (hand[i] - hang[i]) * out + (i === 1 ? pump : 0);
  const k = String(d);
  return {
    ...armDials(body, 1, [at(0), at(1), at(2)], ELBOW, d),
    [`${k}.hand-right.roll`]: half.roll * out,
    [`${k}.head.nod`]: half.nod * out,
  };
}

// ── A hug ────────────────────────────────────────────────────────────────────────────────────

export const HUG = 2.3;
const OPEN = 0.65;
/**
 * They don't meet head on: each has the other a little to one side, and looks past them on the other. By symmetry it's the same
 * side for both, so one number does for two people.
 */
export const HUG_SKEW = 0.5;
const LOOK_PAST = -38;

interface Hold { readonly hand: Vec; readonly pole: Vec }
interface HugHalf { readonly body: Body; readonly arms: readonly [Hold, Hold]; readonly nod: number }
export interface Hug {
  readonly apart: number;
  readonly a: HugHalf;
  readonly b: HugHalf;
  readonly stretch: number;
  /** The deepest an arm goes into a body or a head (m). */
  readonly clip: number;
}

/** A hug for these two: bodies as near as they go without touching, each arm round the other as far as it reaches. */
export function hug(sa: CharacterBodyShape, sb: CharacterBodyShape, room = 0): Hug {
  const apart = Math.max(lateralClearance(rigidParts(sa), rigidParts(sb)) + 0.02, room);
  const [ba, bb] = [bodyOf(sa), bodyOf(sb)];
  const top = (b: Body) => b.torso.b[1] + b.torso.r;
  // The taller one's arms go over the shorter one's.
  const aOver = ba.shoulder[0][1] >= bb.shoulder[0][1];
  let stretch = 0;
  let clip = 0;
  const half = (me: Body, them: Body, over: boolean): HugHalf => {
    // Them in my frame: turned to face back at me, HUG_SKEW off to my left.
    const x = apart * Math.sin(HUG_SKEW);
    const z = apart * Math.cos(HUG_SKEW);
    const mine = me.shoulder[0][1];
    const high = Math.min(top(them) - 0.35 * them.torso.r, mine + 0.05);
    const low = them.torso.a[1];
    const y = Math.max(low, over ? high : Math.min(high, mine - 0.05, top(them) - them.torso.r) - 0.1);
    const solids = [
      { a: [x, them.torso.a[1], z], b: [x, them.torso.b[1], z], r: them.torso.r },
      { a: [x - them.head.c[0], them.head.c[1], z - them.head.c[2]], b: [x - them.head.c[0], them.head.c[1], z - them.head.c[2]], r: them.head.r },
      { a: me.torso.a, b: me.torso.b, r: me.torso.r },
      { a: me.head.c, b: me.head.c, r: me.head.r },
    ] as const satisfies readonly { a: Vec; b: Vec; r: number }[];
    const arm = (side: Side): Hold => {
      const g = side === 0 ? 1 : -1;
      const s = me.shoulder[side];
      const own = me.upper0 + me.fore0;
      const back = Math.atan2(-x, -z);
      let best: Hold & { cost: number; clip: number; stretch: number } = { hand: s, pole: ELBOW, cost: Infinity, clip: 0, stretch: 1 };
      // Round them from the side nearest me toward the middle of their back.
      for (let deg = 40; deg <= 150; deg += 10) for (const lift of [-0.9, -0.3, 0.4]) {
        const angle = back - g * (deg / D);
        const out = them.torso.r + 0.6 * me.handR;
        const hand: Vec = [x + Math.sin(angle) * out, y, z + Math.cos(angle) * out];
        const pole: Vec = [g, lift, 0.1];
        const { e } = bent(me, side, hand, pole);
        const deep = Math.max(0, ...solids.map((q, i) => q.r + 0.7 * me.forearmR - Math.min(segSeg(e, hand, q.a, q.b), i === 2 ? Infinity : segSeg(s, e, q.a, q.b))));
        const long = Math.max(1, away(hand, s) / own);
        const cost = 8 * deep + 0.55 * (long - 1) + 0.25 * Math.max(0, long - 1.6) * 4 + (150 - deg) / 400;
        if (cost < best.cost) best = { hand, pole, cost, clip: deep, stretch: long };
      }
      stretch = Math.max(stretch, best.stretch);
      clip = Math.max(clip, best.clip);
      return { hand: best.hand, pole: best.pole };
    };
    return { body: me, arms: [arm(0), arm(1)], nod: Math.max(-12, Math.min(18, (me.head.c[1] - them.head.c[1]) * 30)) };
  };
  return { apart, a: half(ba, bb, aOver), b: half(bb, ba, !aOver), stretch, clip };
}

export const hugAt = (t: number): number => smooth(t / OPEN) * smooth((HUG - t) / OPEN);

/** Dials for dancer `d`, `t` seconds into a hug: arms open on the way in and on the way out. */
export function hugDials({ body, arms, nod }: HugHalf, t: number, d: number): Record<string, number> {
  const u = hugAt(t);
  if (u <= 0) return {};
  const out: Record<string, number> = { [`${String(d)}.head.turn`]: LOOK_PAST * u, [`${String(d)}.head.nod`]: nod * u };
  for (const side of [0, 1] as const) {
    const from = hanging(body, side);
    const { hand, pole } = arms[side];
    const s = body.shoulder[side];
    const own = body.upper0 + body.fore0;
    const open: Vec = [s[0] + (side === 0 ? 1 : -1) * 0.9 * own, s[1] - 0.25 * own, s[2] + 0.5 * own];
    const at = (i: 0 | 1 | 2) => (1 - u) * (1 - u) * from[i] + 2 * u * (1 - u) * open[i] + u * u * hand[i];
    Object.assign(out, armDials(body, side, [at(0), at(1), at(2)], pole, d));
  }
  return out;
}
