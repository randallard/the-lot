/**
 * 🧪 **By themselves along a path** (2026-12-30, exploratory), for the Plus calls where somebody goes ahead and round: a small circle on the spot (Follow Your Neighbor), one behind another round the others (Track 2), away from the
 * middle to a line (Peel Off), and in behind somebody, by the two who are coming, and round to face back (Linear Cycle). As in `in-twos.ts` each gives a middle, which moves when the set opens out.
 */
import type { CallStep } from "square-one";
import type { Middle } from "./in-twos";
import { route } from "./rounds";
import type { Spot } from "./square-set";

const FIGURES = ["loop", "track", "peel", "cycle", "round-outside", "load", "trade-ahead", "coordinate", "spread", "diamond", "slide-trade"] as const satisfies readonly CallStep["figure"][];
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
  /** Half the way between them and whoever they have by the hand (m). */
  readonly arm: number;
  /** What the two biggest of the eight need (m). */
  readonly most: number;
  /** Whether whoever they do it with faces the other way. */
  readonly opposite: boolean;
  /** Where whoever they do it with starts and ends. */
  readonly mate: { readonly from: Spot; readonly to: Spot } | null;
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
export function trailWalk(figure: Trails, { from, to, first, hand, near, home, room, arm, most, opposite, mate }: Trail): (u: number) => Middle {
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
      const w = hand === "right" ? [0.135, 1.824, 1.374, 0.753, 0.38, -2.932] as const : [-0.631, -0.741, -0.651, 0.314, -1.743, 0.921] as const;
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
      const w = way > 0 ? [-0.206, -0.284, 1.358, 1.392] as const : [1.174, 0.122, 2.296, 1.039] as const;
      // Both lanes go by the biggest two in the square, so that a small one outside doesn't cut in on a big one.
      const lane = most + 0.06;
      const walk = route([from, put(home + w[0] * lane, w[1] * near), put(w[3] * home, near + w[2] * lane), put(-w[3] * home, near + w[2] * lane), put(-home - w[0] * lane, w[1] * near), to], from.yaw, to.yaw);
      // Round the outside they've no need to open out with the ones in the middle.
      // They turn in beside the other one evenly, whatever the last step of the way does.
      const last = walk(0.8).yaw;
      const turnIn = Math.atan2(Math.sin(to.yaw - last), Math.cos(to.yaw - last));
      return (u) => { const p = walk(u); const g = ease(u / 0.1) * ease((1 - u) / 0.1); return { x: p.x * (1 - g), z: p.z * (1 - g), dx: p.x * g, dz: p.z * g, yaw: u < 0.8 ? p.yaw : last + turnIn * ease((u - 0.8) / 0.2) }; };
    }
    case "load": {
      // Up past the ones across from them, a quarter out, half round whoever's beside them there, one inside and one outside, and across.
      const out = way;
      const [r, on] = [0.3 * near, 0.146 * near];
      const legs = [2 * near - r, Q * SPIN, on, Math.PI * near, 2 * near + r + on] as const;
      const total = legs.reduce((a, b) => a + b, 0);
      const bulge = (way > 0 ? 0.306 : -0.627) * room;
      const passes = (u: number) => 0.255 * Math.exp(-(((u - 0.203) / 0.151) ** 2)) + 0.25 * Math.exp(-(((u - 0.911) / 0.511) ** 2));
      return (u) => {
        const gone = total * mix(u, ease(u), 0.6);
        /** How much of a leg they've done. */
        const done = (n: number) => { const before = legs.slice(0, n).reduce((x, y) => x + y, 0); return Math.min(1, Math.max(0, (gone - before) / (legs[n] ?? 1))); };
        const [a, b, o, c, e] = [done(0), done(1), done(2), done(3), done(4)];
        const turned = Q * b + Math.PI * c;
        const ahead = c > 0 ? near * Math.cos(Math.PI * c) : b > 0 ? near - r + r * Math.sin(Q * b) : -near + a * legs[0];
        const aside = near + r * (1 - Math.cos(Q * b)) + on * o + bulge * Math.sin(Math.PI * c) - e * legs[4];
        const yaw = from.yaw + way * turned;
        // Each keeps left of the ones they meet, for right shoulders.
        const left = room * passes(u) * ease(u / 0.12) * ease((1 - u) / 0.12);
        return { x: aside * out * cos + ahead * sin + left * Math.cos(yaw), z: -aside * out * sin + ahead * cos - left * Math.sin(yaw), dx: 0, dz: 0, yaw };
      };
    }
    case "diamond": {
      // A quarter of the way round, with the turn in the middle of it.
      const turn = Math.atan2(Math.sin(to.yaw - from.yaw), Math.cos(to.yaw - from.yaw));
      const bow = 0.12 * room;
      // And to the outside of it.
      const wide = -way * 0.42 * room;
      return (u) => { const g = mix(u, ease(u), 0.6); const off = bow * Math.sin(Math.PI * g); const over = wide * Math.sin(Math.PI * g); return { x: mix(from.x, to.x, g) + off * sin + over * cos, z: mix(from.z, to.z, g) + off * cos - over * sin, dx: 0, dz: 0, yaw: from.yaw + turn * g }; };
    }
    case "slide-trade": {
      // In along the line till they've hands, half round, and a place each from there.
      const half = (a: Spot, b: Spot) => ({ x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 });
      const [c0, c1] = mate === null ? [from, to] : [half(from, mate.from), half(to, mate.to)];
      const side = Math.sign((from.x - c0.x) * cos - (from.z - c0.z) * sin);
      const [r0, r1] = [Math.hypot(from.x - c0.x, from.z - c0.z), Math.hypot(to.x - c1.x, to.z - c1.z)];
      return (u) => {
        const [e, h, o] = [ease(u / 0.55), ease((u - 0.42) / 0.5), ease((u - 0.82) / 0.18)];
        const yaw = from.yaw + way * Math.PI * h;
        const r = side * mix(mix(r0, arm, e), r1, o);
        // Each a little ahead as they come in, out of the way of the center who's going to where they were.
        const by = 0.5 * room * Math.sin(Math.PI * e);
        return { x: mix(c0.x, c1.x, e), z: mix(c0.z, c1.z, e), dx: r * Math.cos(yaw) + by * sin, dz: -r * Math.sin(yaw) + by * cos, yaw };
      };
    }
    case "spread": {
      // In front of whoever's coming the other way, or behind them; and both in front if they face opposite ways, nose to nose.
      const by = (first ? 0.5 : opposite ? 0.5 : -0.5) * room;
      return (u) => { const e = ease(u); const off = by * Math.sin(Math.PI * e); return { x: mix(from.x, to.x, e), z: mix(from.z, to.z, e), dx: off * sin, dz: off * cos, yaw: from.yaw }; };
    }
    case "coordinate": {
      // How far ahead of the middle they are, and how far out from the line down it: to the left by the right hand.
      const [f0, f1, l0, l1] = [from.x * sin + from.z * cos, to.x * sin + to.z * cos, -way * (from.x * cos - from.z * sin), -way * (to.x * cos - to.z * sin)];
      // The three pairs are far enough apart for two of them side on, halfway through their Trades. They start those at t1, and are out of them at t2.
      const [m, t1, t2] = [2.05 * most, 0.45, 0.7] as const;
      const put = (f: number, l: number, yaw: number): Middle => ({ x: f * sin, z: f * cos, dx: -way * l * cos, dz: way * l * sin, yaw: from.yaw + way * yaw });
      // In their own frame, along z and out along x, going round to the right.
      const path = (places: readonly (readonly [number, number])[], end: number) => { const walk = route(places.map(([f, l]) => ({ x: -l, z: f })), 0, -end); return (u: number) => { const p = walk(Math.min(1, Math.max(0, u))); return { f: p.z, l: -p.x, yaw: -p.yaw }; }; };
      if (f0 > 0 && f0 < 1.5 * near) {
        const walk = path([[f0, l0], [m + 0.7 * room, 1.3 * near], [m + room, -1.3 * near], [f1, l1]], 2 * Q);
        return (u) => { const p = walk(u); return put(p.f, p.l, p.yaw); };
      }
      const front = f0 > 0;
      const middle = front || f0 > -1.5 * near ? m : 0;
      const side = front ? -1 : 1;
      const round = front ? path([[f0, l0], [f0 + 0.33 * room, 0], [Math.max(m + 0.3 * room, f0 - 0.1 * room), -arm - 0.1 * room], [m, -arm]], 2 * Q) : null;
      return (u) => {
        const g = u / t1;
        const before = round === null ? { f: mix(f0, middle, mix(Math.min(1, g), ease(g), 0.5)), l: mix(l0, arm, ease((g - 0.4) / 0.6)), yaw: 0 } : round(g);
        if (u <= t1) return put(before.f, before.l, before.yaw);
        const h = ease((u - t1) / (t2 - t1));
        const yaw = (front ? 2 * Q : 0) + 2 * Q * h;
        const e = ease((u - t2) / (1 - t2));
        const angle = 2 * Q * h;
        const [f, l] = [middle + side * arm * Math.sin(angle), side * arm * Math.cos(angle)];
        return put(mix(f, f1, e), mix(l, l1, e), yaw);
      };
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
