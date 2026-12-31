/**
 * 🧪 **The long Plus calls** (2026-12-30, exploratory): Relay the Deucey and the two Gears calls, danced from square-one's steps one after another. Each step's `after` says where everybody is by then, on a grid of
 * their own that has room for a wave down the middle, so all there is to work out here is the way from one place to the next: half or three quarters round somebody, on round the outside, in beside a star,
 * round it, or out of it and round the other one.
 */
import { DANCERS, type CallPart, type CallStep, type Danced, type SquareSet as Placements } from "square-one";
import { closeOf } from "./joined";
import type { Spot, SquareSet } from "./square-set";
import { nth } from "./walking";

export const LONG: ReadonlySet<Danced["call"]["call"]> = new Set<Danced["call"]["call"]>(["relay-the-deucey", "spin-chain-the-gears", "spin-chain-and-exchange-the-gears"]);
const ease = (u: number) => { const t = Math.min(1, Math.max(0, u)); return t * t * (3 - 2 * t); };
const mix = (a: number, b: number, u: number) => a + (b - a) * u;
const short = (from: number, to: number) => Math.atan2(Math.sin(to - from), Math.cos(to - from));
interface Place { readonly x: number; readonly z: number }
type Leg = (u: number, open: number) => Spot;

/** The part of a step a dancer's in. */
const partOf = (step: CallStep, d: number): CallPart | undefined => { const key = nth(DANCERS, d); return [step, ...(step.also ?? [])].find((p) => p.alone?.includes(key) === true || p.pairs.some((two) => two.includes(key))); };
/** How big a place on the grid is (m): as in any wave, or as much as it takes for four in a star to go round it with another star beside them. */
const gridOf = (s: SquareSet, { call }: Danced): number => { const most = Math.max(...s.need.flat()) + 0.04; return Math.max(s.near, call.call === "relay-the-deucey" ? most / 2 : 0.72 * most); };

export function longWalk(s: SquareSet, danced: Danced, { start, end, at, beats }: { readonly start: readonly Spot[]; readonly end: readonly Spot[]; readonly at: readonly number[]; readonly beats: number }, d: number): (beat: number, open: number) => Spot {
  const { steps } = danced;
  const size = gridOf(s, danced);
  const on = (set: Placements, k: number): Spot => { const p = set[nth(DANCERS, k)]; return { x: p.x * size, z: -p.y * size, yaw: ((p.facing + 90) * Math.PI) / 180 }; };
  const spots = steps.map((step, i) => (i === steps.length - 1 ? end : DANCERS.map((_, k) => on(step.after, k))));
  const before = (i: number) => (i === 0 ? start : nth(spots, i - 1));
  const legs = steps.map((step, i): Leg => {
    const [p, q] = [nth(before(i), d), nth(nth(spots, i), d)];
    const part = partOf(step, d);
    const still: Leg = (u) => ({ x: mix(p.x, q.x, ease(u)), z: mix(p.z, q.z, ease(u)), yaw: p.yaw });
    // Up to a wave from facing couples, or waiting.
    if (part === undefined || part.figure === "step-to-wave") return still;
    const [sin, cos] = [Math.sin(p.yaw), Math.cos(p.yaw)];
    const way = part.hand === "left" ? 1 : -1;
    const key = nth(DANCERS, d);
    const flow = (u: number) => mix(u, ease(u), 0.45);
    if (part.pairs.length > 0) {
      const other = DANCERS.indexOf(nth(part.pairs.filter((two) => two.includes(key)).flat().filter((k) => k !== key), 0));
      const [o, r] = [nth(before(i), other), nth(nth(spots, i), other)];
      const mid = (a: Spot, b: Spot): Place => ({ x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 });
      const [m0, m1] = [mid(p, o), mid(q, r)];
      const [a0, a1] = [Math.atan2(p.x - m0.x, p.z - m0.z), Math.atan2(q.x - m1.x, q.z - m1.z)];
      const told = way * (part.figure === "cast" ? 1.5 : 1) * Math.PI;
      const sweep = told + short(a0 + told, a1);
      const [r0, r1] = [Math.hypot(p.x - m0.x, p.z - m0.z), Math.hypot(q.x - m1.x, q.z - m1.z)];
      const arm = closeOf(s, d, other) / 2;
      return (u) => {
        const g = flow(u);
        const far = mix(mix(r0, arm, ease(4 * u)), r1, ease(4 * u - 3));
        const m = { x: mix(m0.x, m1.x, g), z: mix(m0.z, m1.z, g) };
        return { x: m.x + far * Math.sin(a0 + sweep * g), z: m.z + far * Math.cos(a0 + sweep * g), yaw: p.yaw + told * g };
      };
    }
    // How far ahead of where they started the way they faced, and to the left.
    const [f, l] = [(q.x - p.x) * sin + (q.z - p.z) * cos, (q.x - p.x) * cos - (q.z - p.z) * sin];
    const put = (ahead: number, left: number, yaw: number): Spot => ({ x: p.x + ahead * sin + left * cos, z: p.z + ahead * cos - left * sin, yaw: p.yaw + yaw });
    if (part.figure === "half-circulate") {
      const by = short(p.yaw, q.yaw);
      if (Math.abs(by) < 0.1) return (u) => put(f * flow(u), l * flow(u), 0);
      return (u) => { const a = (Math.PI / 2) * flow(u); return put(f * Math.sin(a), l * (1 - Math.cos(a)), Math.sign(by) * a); };
    }
    if (part.figure === "flip") {
      const deep = Math.max(size, Math.abs(l) / 2) * 0.8;
      // In once those who are turning have gone by, or out before they come.
      const inward = Math.abs(q.x) + Math.abs(q.z) < Math.abs(p.x) + Math.abs(p.z);
      const when = (u: number) => Math.min(1, Math.max(0, inward ? (u - 0.4) / 0.6 : u / 0.6));
      return (v) => { const u = when(v); const g = Math.PI * flow(u); return put(mix(0, f, flow(u)) + deep * Math.sin(g), (l * (1 - Math.cos(g))) / 2, Math.sign(l) * g); };
    }
    const four = (part.alone ?? []).map((k) => DANCERS.indexOf(k));
    const c = { x: four.reduce((n, k) => n + nth(before(i), k).x / 4, 0), z: four.reduce((n, k) => n + nth(before(i), k).z / 4, 0) };
    const [a0, r0] = [Math.atan2(p.x - c.x, p.z - c.z), Math.hypot(p.x - c.x, p.z - c.z)];
    if (part.figure === "gear") return (u) => { const g = way * 1.5 * Math.PI * flow(u); return { x: c.x + r0 * Math.sin(a0 + g), z: c.z + r0 * Math.cos(a0 + g), yaw: p.yaw + g }; };
    // Out of their own star where its first one left it, and round the other's place the other way.
    const n = four.indexOf(d);
    const there = { x: -c.x, z: -c.z };
    const exit = a0 + (way * n * Math.PI) / 2;
    const big = 3 * size;
    const near0 = Math.atan2(c.x + r0 * Math.sin(exit) - there.x, c.z + r0 * Math.cos(exit) - there.z);
    const [mine, theirs] = [(n * Math.PI) / 2, ((3 - n) * Math.PI) / 2];
    const [lap, round] = [mine * r0, theirs * big];
    const [e0, e1] = [{ x: there.x + big * Math.sin(near0 - way * theirs), z: there.z + big * Math.cos(near0 - way * theirs) }, q];
    const headed = p.yaw + way * mine - way * theirs;
    const turn = -way * (n % 2 === 0 ? Math.PI : Math.PI / 2);
    // The first and third turn in from where they are, and the others go on a quarter to be beside them.
    const last = n % 2 === 0 ? Math.PI * size : (Math.PI / 2) * big * 0.75;
    const total = lap + round + last;
    return (u) => {
      const gone = total * mix(u, ease(u), 0.25);
      if (gone <= lap) { const g = way * (gone / r0); return { x: c.x + r0 * Math.sin(a0 + g), z: c.z + r0 * Math.cos(a0 + g), yaw: p.yaw + g }; }
      if (gone <= lap + round) { const g = (gone - lap) / big; return { x: there.x + big * Math.sin(near0 - way * g), z: there.z + big * Math.cos(near0 - way * g), yaw: p.yaw + way * mine - way * g }; }
      const v = Math.min(1, (gone - lap - round) / last);
      const [hs, hc] = [Math.sin(headed), Math.cos(headed)];
      const [ahead, left] = [(e1.x - e0.x) * hs + (e1.z - e0.z) * hc, (e1.x - e0.x) * hc - (e1.z - e0.z) * hs];
      const [fw, lf] = n % 2 === 0 ? [ahead * v + 0.8 * size * Math.sin(Math.PI * v), (left * (1 - Math.cos(Math.PI * v))) / 2] : [ahead * Math.sin((Math.PI / 2) * v), left * (1 - Math.cos((Math.PI / 2) * v))];
      return { x: e0.x + fw * hs + lf * hc, z: e0.z + fw * hc - lf * hs, yaw: headed + turn * v };
    };
  });
  return (beat, open) => {
    const b = Math.min(beats, Math.max(0, beat));
    const i = at.slice(1, -1).filter((t) => t <= b).length;
    const [a, z] = [nth(at, i), nth(at, i + 1)];
    const p = nth(legs, i)((b - a) / (z - a), open);
    const k = 1 + open * ease(b / 2) * ease((beats - b) / 2);
    return { x: p.x * k, z: p.z * k, yaw: p.yaw };
  };
}
