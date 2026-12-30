/**
 * 🧪 **By themselves along a path** (2026-12-30, exploratory), for the Plus calls where somebody goes ahead and round: a small circle on the spot (Follow Your Neighbor), one behind another round the others (Track 2), away from the
 * middle to a line (Peel Off), and in behind somebody, by the two who are coming, and round to face back (Linear Cycle). As in `in-twos.ts` each gives a middle, which moves when the set opens out.
 */
import type { CallStep } from "square-one";
import type { Middle } from "./in-twos";
import { route } from "./rounds";
import type { Spot } from "./square-set";

const FIGURES = ["loop", "track", "peel", "cycle", "round-outside", "load", "trade-ahead"] as const satisfies readonly CallStep["figure"][];
export type Trails = (typeof FIGURES)[number];
export const inTrails = (figure: CallStep["figure"]): figure is Trails => FIGURES.some((f) => f === figure);

const ease = (u: number) => { const t = Math.min(1, Math.max(0, u)); return t * t * (3 - 2 * t); };
const mix = (a: number, b: number, u: number) => a + (b - a) * u;

export interface Trail {
  readonly from: Spot;
  readonly to: Spot;
  /** Whether they're the first of their pair: who folds in behind. */
  readonly first: boolean;
  /** The way they turn. */
  readonly hand: "left" | "right" | "none";
  /** From the middle of the set to the nearer places and the farther ones (m), and what it takes to go by somebody. */
  readonly near: number;
  readonly home: number;
  readonly room: number;
}
/** Straight, or round part of a circle, at one walk: how far it is, and where that leaves them, from facing along z at nothing. */
type Leg = { readonly on: number } | { readonly by: number; readonly r: number };
/** Round anything tighter than this (m) they take as long as they would round this, or they'd spin. */
const SPIN = 0.35;
/** Along these from the start, a little stretched and turned to end where they should, facing as they should. */
function walked(from: Spot, to: Spot, legs: readonly Leg[]): (u: number) => Middle {
  const long = legs.map((leg) => ("on" in leg ? Math.abs(leg.on) : Math.abs(leg.by) * Math.max(leg.r, SPIN)));
  const total = long.reduce((a, b) => a + b, 0);
  const at = (far: number): Spot => {
    let [x, z, yaw, left] = [from.x, from.z, from.yaw, far];
    for (const [i, leg] of legs.entries()) {
      const mine = long[i] ?? 0;
      const u = mine === 0 ? 1 : Math.min(1, left / mine);
      if ("on" in leg) { x += leg.on * u * Math.sin(yaw); z += leg.on * u * Math.cos(yaw); }
      else {
        // The middle of it is off to that side.
        const s = Math.sign(leg.by) * leg.r;
        const next = yaw + leg.by * u;
        x += s * (Math.cos(yaw) - Math.cos(next));
        z += s * (Math.sin(next) - Math.sin(yaw));
        yaw = next;
      }
      left -= mine;
      if (left <= 0) break;
    }
    return { x, z, yaw };
  };
  const end = at(total);
  const off = { x: to.x - end.x, z: to.z - end.z, yaw: Math.atan2(Math.sin(to.yaw - end.yaw), Math.cos(to.yaw - end.yaw)) };
  return (u) => { const g = mix(u, ease(u), 0.6); const p = at(total * g); return { x: p.x + off.x * g, z: p.z + off.z * g, dx: 0, dz: 0, yaw: p.yaw + off.yaw * g }; };
}

/** Where they are, `u` (0–1) of the way through. How far ahead they go, how wide they turn and how soon are what leaves the most room, found by trying them on dancers of all sizes. */
export function trailWalk(figure: Trails, { from, to, first, hand, near, home, room }: Trail): (u: number) => Middle {
  const way = hand === "left" ? 1 : -1;
  const [sin, cos] = [Math.sin(from.yaw), Math.cos(from.yaw)];
  const [ahead, left] = [(to.x - from.x) * sin + (to.z - from.z) * cos, (to.x - from.x) * cos - (to.z - from.z) * sin];
  const aside = left * way;
  const Q = Math.PI / 2;
  const late = (walk: (u: number) => Middle, by: number) => (u: number) => walk(u ** by);
  switch (figure) {
    case "loop": {
      const r = 0.4 * room;
      return walked(from, to, [{ on: Math.max(0.1, ahead + 0.2 * near) }, { by: way * 3 * Q, r }]);
    }
    case "peel": {
      // Half round to that side, and as far ahead first, or after, as it takes.
      const inward = from.x * sin + from.z * cos < -0.1;
      // A Double Pass Thru's, whose two coming up behind stop short of the two across from them.
      const inwards = inward && Math.abs(from.x * sin + from.z * cos) > 2 * near;
      if (Math.abs(aside) < 0.3 * near) {
        const [k, pw] = inwards ? [0.035, 1.428] : [0.33, 0.614];
        const back = Math.min(k * room, Math.max(0, ahead));
        return late(walked(from, to, [{ on: Math.max(0, ahead) - back }, { by: way * 2 * Q, r: k * room }, { on: -back }]), pw);
      }
      if (inward && Math.hypot(from.x, from.z) < 2 * near) {
        const [k, pw] = [0.119, 0.783];
        return late(walked(from, to, [{ by: way * Q, r: k * room }, { on: Math.abs(aside) - 2 * k * room }, { by: way * Q, r: k * room }]), pw);
      }
      const [k, pw, e] = [0.327, 0.938, -0.577];
      return late(walked(from, to, [{ on: Math.max(0, ahead) + e * room }, { by: way * 2 * Q, r: Math.max(k * room, Math.abs(aside) / 2) }, { on: Math.max(0, -ahead) + e * room }]), pw);
    }
    case "track": {
      // From the middle of the set: how far out the way they face, and how far to the left of it, in places.
      const put = (f: number, l: number) => ({ x: (home + near * f) * sin + near * l * cos, z: (home + near * f) * cos - near * l * sin });
      const w = hand === "right" ? [0.876, 1.94, 3.427, -0.74, 0.124, -2.81] as const : [0.384, -0.687, 0.6, 0.473, -0.545, 0.814] as const;
      const walk = route([from, put(w[0], w[1]), put(w[2], w[3]), put(w[4], w[5]), to], from.yaw, to.yaw);
      return (u) => ({ ...walk(u), dx: 0, dz: 0 });
    }
    case "trade-ahead":
      // Half round whoever they have by the hand, and out of it.
      return walked(from, to, [{ by: way * 2 * Q, r: Math.abs(aside) / 2 }, { on: Math.max(0, -ahead) }]);
    case "round-outside": {
      // Those going round to the left are on the inside, so that everybody's passed by the right.
      const out = -way;
      const put = (a: number, f: number) => ({ x: a * out * cos + f * sin, z: -a * out * sin + f * cos });
      const w = way > 0 ? [0.115, 1.642, 1.835] as const : [1.322, 1.734, 2.74] as const;
      const walk = route([from, put(home + (w[0] - 1) * room, w[1] * near), put(0, near + w[2] * room), put(-home - (w[0] - 1) * room, w[1] * near), to], from.yaw, to.yaw);
      return (u) => ({ ...walk(u), dx: 0, dz: 0 });
    }
    case "load": {
      const [r, on] = [0.3 * near, 0.166 * near];
      const walk = walked(from, to, [{ on: 2 * near - r }, { by: way * Q, r }, { on }, { by: way * 2 * Q, r: near }, { on: 2 * near + r + on }]);
      // Each keeps left of the ones they meet, for right shoulders, by about a quarter of what it takes to go by.
      const over = (u: number) => Math.min(1, Math.exp(-(((u + 0.064) / 1.648) ** 2)) + Math.exp(-(((u - 0.383) / 0.698) ** 2))) * ease(u / 0.12) * ease((1 - u) / 0.12);
      return (u) => { const p = walk(u); const by = 0.258 * room * over(u); return { ...p, x: p.x + by * Math.cos(p.yaw), z: p.z - by * Math.sin(p.yaw) }; };
    }
    case "cycle": {
      // Fours end to end have each other to keep clear of too.
      const far = Math.max(Math.abs(from.x * sin + from.z * cos), Math.abs(to.x * sin + to.z * cos)) > 1.5 * near;
      const w = far ? [0.594, 0.786, 0.694, -0.273, 0.189, 1.2] as const : [0.284, 0.726, 0.783, 0.784, 0.3, 0.997] as const;
      if (!first) {
        const r = Math.max(0.3 * room, Math.abs(aside) / 2);
        return late(walked(from, to, [{ on: ahead + w[0] * near }, { by: way * 2 * Q, r }, { on: w[0] * near }]), w[1]);
      }
      // In behind whoever's beside them, and after them.
      return late(walked(from, to, [{ by: way * 2 * Q, r: near * w[2] }, { on: Math.max(0, -ahead) + w[3] * near }, { by: way * 2 * Q, r: w[4] * room }, { on: Math.max(0, w[3]) * near }]), w[5]);
    }
  }
}
