/**
 * 🧪 **From waves and lines** (2026-12-29, exploratory): going ahead and round to face back (Fold, Cross Fold, Cross Run, Recycle), a line of four
 * round its own middle (Couples Hinge, and the ends of a Spin the Top), and ahead to turn half by the arm and back (Scoot Back). As in
 * `in-twos.ts` each gives a middle, which moves when the set opens out, and where the dancer is from it.
 */
import type { CallStep } from "square-one";
import type { Middle } from "./in-twos";
import { route } from "./rounds";
import type { Spot } from "./square-set";

const FIGURES = ["fold", "cross-fold", "cross-run", "trade-over", "recycle", "flip", "couples-hinge", "orbit", "scoot"] as const satisfies readonly CallStep["figure"][];
export type Folds = (typeof FIGURES)[number];
export const inFolds = (figure: CallStep["figure"]): figure is Folds => FIGURES.some((f) => f === figure);

const ease = (u: number) => { const t = Math.min(1, Math.max(0, u)); return t * t * (3 - 2 * t); };
const mix = (a: number, b: number, u: number) => a + (b - a) * u;
/** From one angle to another going round by `way`: 1 is to the left. */
const round = (from: number, to: number, way: 1 | -1) => { const by = (((to - from) * way) % (2 * Math.PI) + 4 * Math.PI) % (2 * Math.PI); return way * (by < 1e-6 || by > 2 * Math.PI - 1e-6 ? 2 * Math.PI : by); };
const still = { dx: 0, dz: 0 };
interface Place { readonly x: number; readonly z: number }

export interface Folding {
  readonly from: Spot;
  readonly to: Spot;
  /** Whether they're the one the call's about: who folds or runs, or leads a Recycle. */
  readonly first: boolean;
  readonly hand: "left" | "right" | "none";
  /** What they go round: the middle of their line, or halfway between the two who turn. */
  readonly middle: readonly [Place, Place];
  /** From the middle of the set to the nearer places (m), what it takes to go by somebody, and half the way between two arm in arm. */
  readonly near: number;
  readonly room: number;
  readonly arm: number;
  /** What it takes the biggest two in the square to go by each other: two who pass both go by it, so that a small one doesn't cut in on a big one. */
  readonly lane: number;
  /** Whether everybody in their line faces the same way. */
  readonly alike: boolean;
  /** Whether everybody in their line is changing places at once. */
  readonly busy: boolean;
  /** Where whoever they go round, or to, is as it starts: they turn that way. */
  readonly other: Place | null;
  /** Whether they face into the middle of the set, where the other line's are coming too. */
  readonly inward: boolean;
  /** Whether somebody's coming the other way ahead of the same line, so that they pass right shoulders. */
  readonly meets: boolean;
}

/** Ahead, round, and back to face the way they came, `deep` further ahead than where they end. */
function hook(from: Spot, to: Spot, way: 1 | -1, deep: number, lead = 1): (u: number) => Middle {
  const [sin, cos] = [Math.sin(from.yaw), Math.cos(from.yaw)];
  const ahead = (to.x - from.x) * sin + (to.z - from.z) * cos;
  const [a, b] = [Math.max(0, ahead) + deep, Math.max(0, -ahead) + deep];
  const turn = round(from.yaw, to.yaw, way);
  return (u) => {
    const t = lead === 1 ? mix(u, ease(u), 0.7) : ease(u) ** lead;
    const [k0, k1, k2, k3] = [(1 - t) ** 3, 3 * t * (1 - t) ** 2, 3 * t * t * (1 - t), t ** 3];
    const at = (p: number, q: number, dir: number) => k0 * p + k1 * (p + a * dir) + k2 * (q + b * dir) + k3 * q;
    return { x: at(from.x, to.x, sin), z: at(from.z, to.z, cos), ...still, yaw: from.yaw + turn * ease((u - 0.1) / 0.8) };
  };
}

/** Half round to where somebody else was, `deep` out at the most: a rounder path than {@link hook}'s, to clear whoever's between. */
function over(from: Spot, to: Spot, way: 1 | -1, deep: number, flat: number): (u: number) => Middle {
  const [sin, cos] = [Math.sin(from.yaw), Math.cos(from.yaw)];
  return (u) => {
    const t = (ease(u) + u) / 2;
    const [along, f] = [(1 - Math.cos(Math.PI * t)) / 2, deep * Math.sin(Math.PI * t) ** flat];
    return { x: mix(from.x, to.x, along), z: mix(from.z, to.z, along), dx: f * sin, dz: f * cos, yaw: from.yaw + way * Math.PI * ease((u - 0.05) / 0.9) };
  };
}

/** Where they are, `u` (0–1) of the way through. How far out they go, and when, are what leaves the most room, found by trying them on dancers of all sizes. */
export function foldWalk(figure: Folds, g: Folding): (u: number) => Middle {
  const { from, to, near, room } = g;
  const [sin, cos] = [Math.sin(from.yaw), Math.cos(from.yaw)];
  const there = g.other ?? to;
  const left = (there.x - from.x) * cos - (there.z - from.z) * sin;
  const toward = left > 0 ? 1 : -1;
  const slide = (u: number): Middle => ({ x: mix(from.x, to.x, ease(u)), z: mix(from.z, to.z, ease(u)), ...still, yaw: from.yaw });
  switch (figure) {
    case "fold": return g.first ? hook(from, to, toward, 0.9 * near) : slide;
    case "cross-run":
      if (!g.first) return slide;
      // Two of a line going the same way meet, as in a Trade.
      return g.meets ? over(from, to, toward, (toward < 0 ? 2.4 : 1.1) * room, 0.7) : hook(from, to, toward, 1.1 * room);
    case "trade-over":
      // Both of them, over whoever's between. Facing the same way they meet, so whoever's going to their right is further out for right shoulders.
      if (!g.meets) return over(from, to, toward, 1.05 * room, 1);
      if (g.inward && !g.busy) {
        // Into the middle, where two of the other line are crossing too.
        const middle = Math.abs(from.x * cos - from.z * sin) < 1.6 * near;
        // With everybody facing in, whoever's going to their right from the middle of the line, and whoever they're changing with, set off a little after the lines have moved apart.
        if (g.alike && middle === toward < 0) { const walk = over(from, to, toward, (toward < 0 ? 1.787 : 0.956) * g.lane, toward < 0 ? 0.999 : 0.972); return (u) => walk(u ** (toward < 0 ? 1.775 : 1.346)); }
        // Out of a wave it's the other two, and they go promptly, to be home before the lines close up again.
        if (!g.alike && middle !== toward < 0) { const walk = over(from, to, toward, (toward < 0 ? 1.773 : 0.964) * g.lane, toward < 0 ? 0.774 : 1.437); return (u) => walk(u ** (toward < 0 ? 0.533 : 0.682)); }
        return over(from, to, toward, (toward < 0 ? 2.24 : 1.1) * g.lane, 1.17);
      }
      return over(from, to, toward, (toward < 0 ? 2.29 : 1.06) * room, 1.27);
    case "cross-fold":
      // Whoever's going to their right is the further out, so they go by with right shoulders.
      return g.first ? hook(from, to, toward, (g.inward ? 0.41 : 1.03) * room + (g.meets ? (toward < 0 ? 0.8 : -0.1) * room : 0), 0.61) : slide;
    case "flip": return hook(from, to, toward, 0.9 * near);
    case "recycle": {
      const way = g.hand === "left" ? 1 : -1;
      if (g.first) return hook(from, to, way, (g.inward ? 0.2 : 1.29) * room, 0.71);
      // Round behind the one who was beside them, the same way, and up alongside.
      const put = (f: number, l: number): Place => ({ x: from.x + f * sin - way * l * cos, z: from.z + f * cos + way * l * sin });
      const walk = route([from, put(0.48 * near, -1.12 * near), put(-0.94 * near, -2.6 * near), put(-2.12 * near, -1.91 * near), to], from.yaw, to.yaw);
      return (u) => ({ ...walk(ease((u - 0.12) / 0.88) * 0.5 + 0.5 * Math.max(0, (u - 0.12) / 0.88)), ...still, yaw: from.yaw + 2 * Math.PI * way * ease((u - 0.05) / 0.9) });
    }
    case "couples-hinge": case "orbit": {
      const [c0, c1] = g.middle;
      const way = g.hand === "left" ? 1 : -1;
      const [a0, a1] = [Math.atan2(from.x - c0.x, from.z - c0.z), Math.atan2(to.x - c1.x, to.z - c1.z)];
      const [r0, r1] = [Math.hypot(from.x - c0.x, from.z - c0.z), Math.hypot(to.x - c1.x, to.z - c1.z)];
      const [sweep, turn] = [round(a0, a1, way), round(from.yaw, to.yaw, way)];
      return (u) => {
        // The two lines get clear of each other as they start to turn.
        const [e, m] = [ease(u), ease(1.25 * u)];
        const [angle, r] = [a0 + sweep * e, mix(r0, r1, e)];
        return { x: mix(c0.x, c1.x, m), z: mix(c0.z, c1.z, m), dx: r * Math.sin(angle), dz: r * Math.cos(angle), yaw: from.yaw + turn * e };
      };
    }
    case "scoot": {
      // In to each other, half round by the arm, and back beside where they were.
      const [c0] = g.middle;
      const way = g.hand === "left" ? 1 : -1;
      const [a0, a1] = [Math.atan2(from.x - c0.x, from.z - c0.z), Math.atan2(to.x - c0.x, to.z - c0.z)];
      const r0 = Math.hypot(from.x - c0.x, from.z - c0.z);
      const sweep = round(a0, a1, way);
      const turn = round(from.yaw, to.yaw, way);
      /** How much of it is getting beside each other, at either end. */
      const lead = (Math.abs(sweep) - Math.PI) / 2;
      return (u) => {
        const e = mix(u, ease(u), 0.4);
        const angle = a0 + sweep * e;
        // On the way in they walk straight ahead, which is as far from the middle as it takes to be going by it.
        const gone = Math.min(Math.abs(sweep) * e, Math.abs(sweep) * (1 - e));
        const straight = gone < lead ? 1 - ease(gone / lead) : 0;
        const r = mix(g.arm, r0, straight);
        return { x: c0.x, z: c0.z, dx: r * Math.sin(angle), dz: r * Math.cos(angle), yaw: from.yaw + turn * ease((Math.abs(sweep) * e - 0.7 * lead) / (Math.PI + 0.6 * lead)) };
      };
    }
  }
}
