/**
 * 🧪 **Going round something** (2026-12-29, exploratory): fours round their own middle (Sweep a Quarter, a circle, a Flutterwheel), a couple
 * round theirs, and one dancer by themselves round the outside of the set (Cloverleaf, Separate), with those who let them by. As in
 * `in-twos.ts` each gives a middle, which moves when the set opens out, and where the dancer is from it.
 */
import type { CallStep, SquareCall } from "square-one";
import type { Middle } from "./in-twos";
import type { Spot } from "./square-set";

const FIGURES = ["wheel-around", "sweep", "circle", "open-out", "clover", "separate", "make-room", "split"] as const satisfies readonly CallStep["figure"][];
export type Rounds = (typeof FIGURES)[number];
export const inRounds = (figure: CallStep["figure"]): figure is Rounds => FIGURES.some((f) => f === figure);

const ease = (u: number) => { const t = Math.min(1, Math.max(0, u)); return t * t * (3 - 2 * t); };
const mix = (a: number, b: number, u: number) => a + (b - a) * u;
const short = (from: number, to: number) => Math.atan2(Math.sin(to - from), Math.cos(to - from));
/** From one angle to another going round by `way` (1 is to the left): all the way, rather than not at all. */
const round = (from: number, to: number, way: 1 | -1) => { const by = (((to - from) * way) % (2 * Math.PI) + 4 * Math.PI) % (2 * Math.PI); return way * (by < 1e-6 || by > 2 * Math.PI - 1e-6 ? 2 * Math.PI : by); };
interface Place { readonly x: number; readonly z: number }
const still = { dx: 0, dz: 0 };

/** Smoothly through these places at one walk, facing the way they go, from facing one way to facing another. */
export function route(places: readonly Place[], from: number, to: number): (u: number) => Spot {
  const at = (i: number): Place => places[Math.min(places.length - 1, Math.max(0, i))] ?? { x: 0, z: 0 };
  const points: Place[] = [];
  for (let i = 0; i < places.length - 1; i++) for (let k = 0; k < 16; k++) {
    const t = k / 16;
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    const on = (p: number, q: number, r: number, s: number) => 0.5 * (2 * q + (r - p) * t + (2 * p - 5 * q + 4 * r - s) * t * t + (3 * q - p - 3 * r + s) * t ** 3);
    points.push({ x: on(a.x, b.x, c.x, d.x), z: on(a.z, b.z, c.z, d.z) });
  }
  points.push(at(places.length - 1));
  const lengths = [0];
  const yaws: number[] = [];
  points.forEach((p, i) => {
    const q = points[i + 1];
    if (q === undefined) { yaws.push(yaws[i - 1] ?? from); return; }
    lengths.push((lengths[i] ?? 0) + Math.hypot(q.x - p.x, q.z - p.z));
    const last = yaws[i - 1] ?? from;
    yaws.push(last + short(last, Math.atan2(q.x - p.x, q.z - p.z)));
  });
  const long = lengths.at(-1) ?? 0;
  const finish = yaws.at(-1) ?? to;
  const turnIn = short(finish, to);
  return (u) => {
    const far = long * mix(u, ease(u), 0.5);
    const i = Math.min(points.length - 2, Math.max(0, lengths.findIndex((l) => l > far) - 1 < 0 ? points.length - 2 : lengths.findIndex((l) => l > far) - 1));
    const [p, q] = [points[i] ?? at(0), points[i + 1] ?? at(0)];
    const t = Math.min(1, Math.max(0, (far - (lengths[i] ?? 0)) / Math.max(1e-9, (lengths[i + 1] ?? 0) - (lengths[i] ?? 0))));
    const yaw = mix(yaws[i] ?? from, yaws[i + 1] ?? from, t);
    return { x: mix(p.x, q.x, t), z: mix(p.z, q.z, t), yaw: mix(from, yaw, ease(u / 0.2)) + turnIn * ease((u - 0.82) / 0.18) };
  };
}

export interface Around {
  readonly from: Spot;
  readonly to: Spot;
  readonly mate: { readonly from: Spot; readonly to: Spot } | null;
  readonly first: boolean;
  readonly hand: "left" | "right" | "none";
  /** How many quarters a circle goes, if that's been said. */
  readonly quarters?: number;
  readonly call: SquareCall;
  /** The middle of their four, before and after. */
  readonly middle: readonly [Place, Place];
  /** From the middle of the set to the nearer places and the farther ones, and how near two get hand in hand, and passing (m). */
  readonly near: number;
  readonly home: number;
  readonly close: number;
  readonly room: number;
}

/** Where they are, `u` (0–1) of the way through. */
export function roundWalk(figure: Rounds, g: Around): (u: number) => Middle {
  const { to, near, home, room } = g;
  // Somebody who separates from facing in turns away from whoever's beside them first, and it's as if they'd faced out.
  const turnsOut = figure === "separate" && g.from.x * Math.sin(g.from.yaw) + g.from.z * Math.cos(g.from.yaw) < 0;
  const from = turnsOut ? { ...g.from, yaw: g.from.yaw + Math.PI } : g.from;
  const [sin, cos] = [Math.sin(from.yaw), Math.cos(from.yaw)];
  switch (figure) {
    case "wheel-around": {
      const mate = g.mate ?? { from, to };
      const way = g.hand === "right" ? -1 : 1;
      const rel = (a: Spot, b: Spot) => ({ angle: Math.atan2(a.x - b.x, a.z - b.z), far: Math.hypot(a.x - b.x, a.z - b.z) / 2 });
      const [r0, r1] = [rel(from, mate.from), rel(to, mate.to)];
      const sweep = round(r0.angle, r1.angle, way);
      const off = short(to.yaw - sweep, from.yaw);
      const [m0, m1] = [{ x: (from.x + mate.from.x) / 2, z: (from.z + mate.from.z) / 2 }, { x: (to.x + mate.to.x) / 2, z: (to.z + mate.to.z) / 2 }];
      return (u) => {
        const e = ease(u);
        const angle = r0.angle + sweep * e;
        const far = mix(mix(r0.far, r1.far, e), Math.min(g.close / 2, r0.far, r1.far), ease(3 * u) * ease(3 * (1 - u)));
        return { x: mix(m0.x, m1.x, e), z: mix(m0.z, m1.z, e), dx: far * Math.sin(angle), dz: far * Math.cos(angle), yaw: to.yaw - sweep * (1 - e) + off * (1 - ease(3 * u)) };
      };
    }
    case "sweep": case "circle": {
      // Round to their left is clockwise, which is less and less yaw.
      const [c0, c1] = g.middle;
      const way = g.hand === "right" ? 1 : -1;
      const [a0, a1] = [Math.atan2(from.x - c0.x, from.z - c0.z), Math.atan2(to.x - c1.x, to.z - c1.z)];
      const [r0, r1] = [Math.hypot(from.x - c0.x, from.z - c0.z), Math.hypot(to.x - c1.x, to.z - c1.z)];
      // Told how many quarters, it's that far and whatever else gets them to where they end: in from home, the two alone can't tell all the way from nowhere.
      const told = g.quarters === undefined ? null : (way * g.quarters * Math.PI) / 2;
      const sweep = told === null ? round(a0, a1, way) : told + short(a0 + told, a1);
      const turn = told === null ? round(from.yaw, to.yaw, way) : told + short(from.yaw + told, to.yaw);
      // In a ring everybody faces the middle of it.
      const inward = short(from.yaw, a0 + Math.PI);
      return (u) => {
        const e = figure === "circle" ? mix(u, ease(u), 0.6) : ease(u);
        const angle = a0 + sweep * e;
        const r = mix(r0, r1, e);
        const ring = figure === "circle" ? inward * ease(3 * u) * ease(3 * (1 - u)) : 0;
        return { x: mix(c0.x, c1.x, e), z: mix(c0.z, c1.z, e), dx: r * Math.sin(angle), dz: r * Math.cos(angle), yaw: from.yaw + turn * e + ring };
      };
    }
    case "open-out": {
      // The couple nearer the middle of the set turn about where they are, her round behind him, and the other two come up beside them.
      const about = Math.cos(to.yaw - from.yaw) < 0;
      const far = Math.hypot(to.x - from.x, to.z - from.z);
      const turn = about ? Math.PI : short(from.yaw, to.yaw);
      const by = about && far > 0.5 ? -1.2 * room : 0;
      return (u) => {
        const e = about ? ease(1.5 * u - 0.2) : ease((u - 0.3) / 0.7);
        const bow = by * Math.sin(Math.PI * e) ** 2;
        return { x: mix(from.x, to.x, e), z: mix(from.z, to.z, e), dx: bow * sin, dz: bow * cos, yaw: from.yaw + turn * e };
      };
    }
    case "split": {
      // Those going through close up, and those they go between move apart, for as long as it takes.
      const mine = from.x * cos - from.z * sin;
      const side = Math.sign(mine);
      const by = g.first ? side * room * 0.52 - mine : side * room * 1.55 - mine;
      return (u) => {
        const [e, bow] = [ease(g.first ? u : u * 1.1 - 0.1), by * ease(3.2 * u) * ease(3.2 * (1 - u))];
        return { x: mix(from.x, to.x, e), z: mix(from.z, to.z, e), dx: bow * cos, dz: -bow * sin, yaw: from.yaw };
      };
    }
    case "make-room": {
      const turn = short(from.yaw, to.yaw);
      const moved = Math.hypot(to.x - from.x, to.z - from.z) > 0.3;
      const between = g.call.call === "separate" && g.call.into === "middle" && g.call.count === 1;
      const mine = from.x * cos - from.z * sin;
      const by = between ? Math.sign(mine) * 1.55 * room - mine : 0;
      return (u) => {
        const e = moved ? ease((u - 0.12) / 0.6) : ease(u);
        const bow = by * ease((u - 0.3) / 0.3) * ease((1 - u) / 0.2);
        return { x: mix(from.x, to.x, e), z: mix(from.z, to.z, e), dx: bow * cos, dz: -bow * sin, yaw: from.yaw + turn * e };
      };
    }
    case "clover": case "separate": {
      // `o` is out, the way they face, and `e` away from whoever's beside them.
      const side = Math.sign(from.x * cos - from.z * sin) || 1;
      const place = (o: number, e: number): Place => ({ x: o * sin + e * side * cos, z: o * cos - e * side * sin });
      const [qo, qe] = [to.x * sin + to.z * cos, (to.x * cos - to.z * sin) * side];
      const po = from.x * sin + from.z * cos;
      const wide = home + 0.55 * room;
      let places: Place[];
      if (figure === "clover") places = [...(po < near + 0.2 ? [place(home, near)] : []), place(wide, home), place(home * 0.8, wide + 0.35), ...(qe < near + 0.2 ? [place(qo, home)] : [])];
      else if (qe > near + 0.2) places = [place(home + 0.45 * room, near + room), place(home * 0.75, home)];
      else {
        // Two are going round each side of the set, one each way: they pass right shoulders behind whoever's standing there.
        const lane = home + room * 1.25 + (Math.sin(Math.atan2(side * cos, -side * sin) - (from.yaw + Math.PI)) > 0 ? 0.8 : -0.25) * room;
        const { count = 1, into } = g.call;
        const corner = place(home + 0.6 * room, home * 0.75);
        places = count === 1
          ? into === "middle" ? [corner, place(home * 0.7, home + room), place(0.55 * room, home + 0.4 * room)] : [corner, place(home * 0.75, home + 0.7 * room), place(near, home)]
          : into === "middle" ? [corner, place(home * 0.6, lane), place(-home * 0.6, lane), place(-(home + 1.1 * room), home * 0.7)] : [corner, place(home * 0.6, lane), place(-home * 0.6, lane), place(-home, home * 0.9)];
      }
      const walk = route([from, ...places, to], from.yaw, to.yaw);
      return (u) => { const at = walk(u); return { ...at, yaw: at.yaw + (turnsOut ? side * Math.PI * (1 - ease(u / 0.16)) : 0), ...still }; };
    }
  }
}

export interface Flutter {
  /** Whoever leads, and the one they pick up on the way back, before it and after it. */
  readonly lead: readonly [Spot, Spot];
  readonly other: readonly [Spot, Spot];
  readonly middle: readonly [Place, Place];
  readonly hand: "left" | "right" | "none";
  /** Half the way between the two leading, arm in arm, and how far out from them whoever they bring is (m). */
  readonly arm: number;
  readonly out: number;
}
/** Where each of two in a Flutterwheel is, `u` (0–1) of the way through all of it. */
export function flutterWalk(who: "lead" | "other", { lead, other, middle: [c0, c1], hand, arm, out }: Flutter): (u: number) => Middle {
  const s = hand === "left" ? -1 : 1;
  const [sin, cos] = [Math.sin(lead[0].yaw), Math.cos(lead[0].yaw)];
  /** Round from straight ahead of the one leading, by the way they turn. */
  const on = (beta: number, r: number) => { const [f, l] = [r * Math.cos(beta), -s * r * Math.sin(beta)]; return { dx: f * sin + l * cos, dz: f * cos - l * sin }; };
  const Q = Math.PI / 2;
  const polar = (v: Spot) => { const [dx, dz] = [v.x - c0.x, v.z - c0.z]; return { r: Math.hypot(dx, dz), beta: Math.atan2(-s * (dx * cos - dz * sin), dx * sin + dz * cos) }; };
  // The one leading starts behind the middle and across from it, and goes round to where she started from, and a little on.
  const mine = polar(lead[0]);
  const from = mine.beta < 0 ? mine.beta + 4 * Q : mine.beta;
  // These times are the ones that leave the most room without the set opening out for it, found by trying them on dancers of all sizes, and tried on 40 other squares.
  // Into the middle first, clear of whoever's beside them, and then round.
  const into = mine.r > 1.3 ? 0.112 : 0;
  const beta = (u: number) => { const v = Math.max(0, (u - into) / (1 - into)); return mix(from, 6 * Q, mix(v, ease(v), 0.524)); };
  /** Turned, by the way they go: straight ahead until they're beside the middle. */
  const heading = (u: number) => mix(0, beta(u) - 3 * Q, ease((u - into) / 0.25));
  const half = Math.hypot(lead[1].x - other[1].x, lead[1].z - other[1].z) / 2;
  const ends = { dx: (lead[1].x + other[1].x) / 2 - c1.x, dz: (lead[1].z + other[1].z) / 2 - c1.z };
  /** The two of them, once they're together: whoever's leading is on the inside, and they turn in as one at the end. */
  const couple = (u: number) => {
    const o = ease((u - 0.761) / 0.193);
    const m = on(beta(u), arm * (1 + 0.775 * Math.sin(Math.PI * o)) + (out / 2) * (1 + 0.09 * Math.sin(Math.PI * o)));
    const yaw = mix(beta(u) - 3 * Q, 4 * Q, o);
    const h = mix(out / 2, half, o) * (who === "lead" ? 1 : -1);
    // To the right of the way they face, or to the left for a Reverse.
    const [f, l] = [-h * Math.sin(yaw), -s * h * Math.cos(yaw)];
    // Where they end up opens out with the set, and how they are round each other doesn't.
    return { x: ends.dx * o, z: ends.dz * o, dx: m.dx * (1 - o) + f * sin + l * cos, dz: m.dz * (1 - o) + f * cos - l * sin, yaw };
  };
  const wait = { dx: other[0].x - c0.x, dz: other[0].z - c0.z };
  return (u) => {
    const center = { x: mix(c0.x, c1.x, u), z: mix(c0.z, c1.z, u) };
    const now = couple(u);
    if (who === "lead") {
      const [i, e] = [ease((u - 0.45) / 0.15), ease(u / (into + 0.2))];
      const own = on(beta(u), mix(mine.r, arm, e));
      const w = (1 - e) * (1 - i);
      return { x: center.x + own.dx * w + now.x * i, z: center.z + own.dz * w + now.z * i, dx: own.dx * (1 - i - w) + now.dx * i, dz: own.dz * (1 - i - w) + now.dz * i, yaw: lead[0].yaw - s * mix(heading(u), now.yaw, i) };
    }
    const i = ease((u - 0.5) / 0.28);
    const back = 1 + 0.337 * ease(6 * u);
    // Whoever's picked up is facing them when it starts.
    return { x: center.x + wait.dx * back * (1 - i) + now.x * i, z: center.z + wait.dz * back * (1 - i) + now.z * i, dx: now.dx * i, dz: now.dz * i, yaw: lead[0].yaw - s * mix(2 * Q, now.yaw, i) };
  };
}

/** How far round the middle each of these four has to go for them to be evenly round it, in the order they're in. */
export function evenly(four: readonly Place[], middle: Place): readonly number[] {
  const angles = four.map((p) => Math.atan2(p.x - middle.x, p.z - middle.z));
  const order = [...angles.keys()].sort((a, b) => (angles[a] ?? 0) - (angles[b] ?? 0));
  const off = order.map((k, i) => (angles[k] ?? 0) - (i * Math.PI) / 2);
  const mean = off.reduce((a, b) => a + b, 0) / off.length;
  return angles.map((_, k) => mean - (off[order.indexOf(k)] ?? 0));
}
/**
 * Round a star with that hand in the middle of it, `quarters` of the way: in, turning to go round it, and out again to face as they did. `tight` is how far from the middle they go round, and
 * `enter` how much of the time (0–1) it takes to get there, and to get out again. `spread` is how far round each has to move, before and after, for the four of them to be evenly round it.
 */
export function starWalk({ from, to, middle: [c0, c1], hand, quarters, tight, enter, spread }: { readonly from: Spot; readonly to: Spot; readonly middle: readonly [Place, Place]; readonly hand: "left" | "right"; readonly quarters: number; readonly tight: number; readonly enter: number; readonly spread: readonly [number, number] }): (u: number) => Middle {
  // By the right is clockwise, with the middle on their right.
  const way = hand === "right" ? -1 : 1;
  const [a0, a1] = [Math.atan2(from.x - c0.x, from.z - c0.z), Math.atan2(to.x - c1.x, to.z - c1.z)];
  const [r0, r1] = [Math.hypot(from.x - c0.x, from.z - c0.z), Math.hypot(to.x - c1.x, to.z - c1.z)];
  const sweep = (way * quarters * Math.PI) / 2 + short(a0 + (way * quarters * Math.PI) / 2, a1);
  const along = (way * Math.PI) / 2;
  const [turnIn, turnOut] = [short(from.yaw, a0 + along), short(a1 + along, to.yaw)];
  return (u) => {
    const g = Math.min(1, Math.max(0, (u - 0.25 * enter) / (1 - 0.5 * enter)));
    const [inside, out] = [ease(u / enter), ease((u - 1 + enter) / enter)];
    const [fan0, fan1] = [ease((1.25 * u) / enter), ease((1.25 * (1 - u)) / enter)];
    // From where they came in to where they'll go out, evenly round it between.
    const by = spread[0] * fan0 * (1 - g) + spread[1] * fan1 * g + sweep * mix(g, ease(g), 0.5);
    const r = mix(mix(r0, tight, inside), r1, out);
    const e = ease(u);
    return { x: mix(c0.x, c1.x, e), z: mix(c0.z, c1.z, e), dx: r * Math.sin(a0 + by), dz: r * Math.cos(a0 + by), yaw: from.yaw + turnIn * inside + by + turnOut * out };
  };
}
