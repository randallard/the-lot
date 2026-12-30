/**
 * 🧪 **Couples going somewhere as one, and everybody's small moves by themselves** (2026-12-29, exploratory): Veer, Lead, Couples Trade,
 * the ones who go into the middle in a Ferris Wheel, Zoom, Half Sashay and Rollaway, and U-Turn Back. Like `in-twos.ts`, each is
 * worked out directly from where they start and finish, and gives a middle, which moves when the set opens out, and where they are from it.
 */
import type { CallStep } from "square-one";
import type { Middle } from "./in-twos";
import type { Spot } from "./square-set";

const FIGURES = ["veer", "lead", "couples-trade", "wheel-in", "zoom", "slide", "turn-back"] as const satisfies readonly CallStep["figure"][];
export type InCouples = (typeof FIGURES)[number];
export const inCouples = (figure: CallStep["figure"]): figure is InCouples => FIGURES.some((f) => f === figure);
/** The ones they do with inside hands joined. */
export const HAND_IN_HAND: ReadonlySet<CallStep["figure"]> = new Set<CallStep["figure"]>(["veer", "lead", "couples-trade", "wheel-in", "wheel-around", "sweep", "go", "couples-hinge", "cast-couple"]);

const ease = (u: number) => { const t = Math.min(1, Math.max(0, u)); return t * t * (3 - 2 * t); };
const mix = (a: number, b: number, u: number) => a + (b - a) * u;
const short = (from: number, to: number) => Math.atan2(Math.sin(to - from), Math.cos(to - from));
/** From one angle to another, going round by `way`: 1 is to the left. */
const round = (from: number, to: number, way: 1 | -1) => { const by = (((to - from) * way) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI); return way * (by < 1e-6 ? 2 * Math.PI : by); };

export interface Going {
  readonly from: Spot;
  readonly to: Spot;
  /** The other one in the couple, or who's in front or behind in a Zoom. None in a U-Turn Back. */
  readonly mate: { readonly from: Spot; readonly to: Spot } | null;
  /** Whether they're the first of the pair: on the left, or in front. */
  readonly first: boolean;
  /** How far apart these two are with hands joined, and what it takes to go round each other (m). */
  readonly close: number;
  readonly room: number;
  /** Who's beside them, which is the side nobody in a Zoom goes out by, and the side they turn back by. */
  readonly beside: Spot | null;
  /** What it takes for them to go by the couple whose places they're going to (m). */
  readonly across: number;
  /** From a line of theirs already half past, in a Veer: they go ahead before they go across. */
  readonly onward: boolean;
  readonly rolls: boolean;
}

/** Where they are, `u` (0–1) of the way through. */
export function goingWalk(figure: InCouples, g: Going): (u: number) => Middle {
  const { from, to, close, room } = g;
  const mate = g.mate ?? { from, to };
  const [sin, cos] = [Math.sin(from.yaw), Math.cos(from.yaw)];
  const along = (v: { x: number; z: number }) => v.x * sin + v.z * cos;
  const left = (v: { x: number; z: number }) => v.x * cos - v.z * sin;
  const put = (f: number, l: number) => ({ x: f * sin + l * cos, z: f * cos - l * sin });
  const middle = (a: Spot, b: Spot) => ({ x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 });
  const [m0, m1] = [middle(from, mate.from), middle(to, mate.to)];
  const half = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.z - b.z) / 2;
  const [h0, h1] = [half(from, mate.from), half(to, mate.to)];
  /** Which way they are from their middle, as they face: 1 is the left. */
  const side = g.first ? 1 : -1;
  const still = { dx: 0, dz: 0 };

  switch (figure) {
    case "turn-back": {
      // Toward whoever's beside them; by the right with nobody there.
      const way = g.beside !== null && left(g.beside) > left(from) ? 1 : -1;
      const turn = round(from.yaw, to.yaw, way);
      return (u) => ({ x: mix(from.x, to.x, ease(u)), z: mix(from.z, to.z, ease(u)), ...still, yaw: from.yaw + turn * ease(u) });
    }
    case "slide":
      // In a circle the next place over faces the middle from somewhere else.
      // Past each other side by side, her in front of him. In a Rollaway she turns all the way round to him as she goes.
      return (u) => {
        const e = ease(u);
        const off = put((g.first ? -0.5 : 0.5) * room * Math.sin(Math.PI * e), 0);
        return { x: mix(from.x, to.x, e), z: mix(from.z, to.z, e), dx: off.x, dz: off.z, yaw: from.yaw + short(from.yaw, to.yaw) * e + (g.rolls && !g.first ? 2 * Math.PI * e : 0) };
      };
    case "zoom": {
      if (!g.first) return (u) => { const e = ease((u - 0.1) / 0.9); return { x: mix(from.x, to.x, e), z: mix(from.z, to.z, e), ...still, yaw: from.yaw }; };
      // Out, away from whoever's beside them, back past the one behind, and round into their place.
      const way = g.beside !== null && left(g.beside) > left(from) ? -1 : 1;
      return (u) => {
        const e = mix(u, ease(u), 0.6);
        const f = mix(along(from), along(to), ease((e - 0.12) / 0.8)) + 0.25 * Math.sin(Math.PI * Math.min(1, e / 0.35));
        const out = put(0, way * (room + 0.1) * Math.sin(Math.PI * e) ** 0.8);
        const on = put(f, mix(left(from), left(to), e));
        return { ...on, dx: out.x, dz: out.z, yaw: from.yaw + way * 2 * Math.PI * ease(u) };
      };
    }
    case "veer": {
      // Across first when they're face to face with another couple, and ahead first once they're beside them.
      return (u) => {
        const [quick, slow] = [ease(1.35 * u), ease(1.35 * u - 0.35)];
        const [f, l] = g.onward ? [quick, slow] : [slow, quick];
        const m = put(mix(along(m0), along(m1), f), mix(left(m0), left(m1), l));
        const own = put(0, side * mix(h0, h1, ease(u)));
        return { ...m, dx: own.x, dz: own.z, yaw: from.yaw };
      };
    }
    case "lead": {
      // In a little, and round to the side, as one.
      const turn = short(from.yaw, to.yaw);
      const bend = { x: mix(m1.x, m0.x, 0.55), z: mix(m1.z, m0.z, 0.55) };
      return (u) => {
        const e = ease(u);
        const at = (a: number, b: number, c: number) => (1 - e) ** 2 * a + 2 * e * (1 - e) * b + e * e * c;
        const yaw = from.yaw + turn * e;
        const own = side * mix(mix(h0, h1, e), Math.min(close / 2, h0, h1), Math.sin(Math.PI * e));
        return { x: at(m0.x, bend.x, m1.x), z: at(m0.z, bend.z, m1.z), dx: own * Math.cos(yaw), dz: -own * Math.sin(yaw), yaw };
      };
    }
    case "couples-trade": {
      // Half round the middle of the line, ahead and across: the couple in the other half does the same, on the other side.
      const c = middle(from, to);
      const [vx, vz] = [from.x - c.x, from.z - c.z];
      const inner = Math.hypot(vx, vz) < Math.hypot(mate.from.x - c.x, mate.from.z - c.z);
      const deep = Math.max(0.5 * close, 0.5 * g.across + 0.03) + (inner ? 0 : close);
      const way = left({ x: -vx, z: -vz }) > 0 ? 1 : -1;
      const turn = round(from.yaw, to.yaw, way);
      return (u) => {
        const e = ease(u);
        // Both of a couple are on the one arm of it, so they stay side by side as it shortens and lengthens.
        const [far, start] = [mix(Math.hypot(vx, vz), deep, Math.sin(Math.PI * e)), Math.hypot(vx, vz)];
        const out = put(far * Math.sin(Math.PI * e), 0);
        const k = (far / start) * Math.cos(Math.PI * e);
        return { ...c, dx: vx * k + out.x, dz: vz * k + out.z, yaw: from.yaw + turn * e };
      };
    }
    case "wheel-in": {
      // Up into a line across the middle, then half round whoever's nearer the center of it.
      const pivots = Math.abs(left(from) - left(to)) < Math.abs(left(mate.from) - left(mate.to));
      const [c0, c1, e0, e1] = pivots ? [from, to, mate.from, mate.to] : [mate.from, mate.to, from, to];
      const way = left(c0) > left(e0) ? 1 : -1;
      const out = Math.atan2(e0.x - c0.x, e0.z - c0.z);
      const sweep = round(out, Math.atan2(e1.x - c1.x, e1.z - c1.z), way);
      const [far0, far1] = [Math.hypot(e0.x - c0.x, e0.z - c0.z), Math.hypot(e1.x - c1.x, e1.z - c1.z)];
      const turn = round(from.yaw, to.yaw, way);
      return (u) => {
        const [go, e] = [ease(u / 0.85), ease((u - 0.25) / 0.75)];
        const angle = out + sweep * e;
        const far = mix(mix(far0, far1, e), Math.min(close, far0, far1), Math.sin(Math.PI * e) ** 2);
        const [hx, hz] = [(far / 2) * Math.sin(angle), (far / 2) * Math.cos(angle)];
        const s = pivots ? -1 : 1;
        return { x: mix(c0.x, c1.x, go) + hx, z: mix(c0.z, c1.z, go) + hz, dx: s * hx, dz: s * hz, yaw: from.yaw + turn * e };
      };
    }
  }
}
