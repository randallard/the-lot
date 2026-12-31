/**
 * 🧪 **Teacup Chain** (2026-12-30, exploratory): four ladies going a man on at a time, two of them by a star in the middle while the other two walk round the outside, and each turned by whoever they come to.
 * Everybody's worked out from how each lady comes to a man and leaves him: with a left hand she keeps him on her left, so where she is round him says which way she's going.
 */
import { DANCERS, type CallPart, type CallStep, type Danced } from "square-one";
import { closeOf } from "./joined";
import type { Spot, SquareSet } from "./square-set";
import { nth } from "./walking";

const ease = (u: number) => { const t = Math.min(1, Math.max(0, u)); return t * t * (3 - 2 * t); };
const mix = (a: number, b: number, u: number) => a + (b - a) * u;
const short = (from: number, to: number) => Math.atan2(Math.sin(to - from), Math.cos(to - from));
const Q = Math.PI / 2;
const partsOf = (step: CallStep): readonly CallPart[] => [step, ...(step.also ?? [])];
const partOf = (step: CallStep, d: number): CallPart | undefined => { const key = nth(DANCERS, d); return partsOf(step).find((p) => p.alone?.includes(key) === true || p.pairs.some((two) => two.includes(key))); };
const mateIn = (step: CallStep, d: number): number => { const key = nth(DANCERS, d); const two = partOf(step, d)?.pairs.find((pair) => pair.includes(key)); return two === undefined ? d : DANCERS.indexOf(two[0] === key ? two[1] : two[0]); };
interface Place { readonly x: number; readonly z: number }

/** Where one of them is, and which way they face. `at` is when each step starts, and the last ends. */
export function cupWalk(s: SquareSet, { steps }: Danced, { start, end, at, beats }: { readonly start: readonly Spot[]; readonly end: readonly Spot[]; readonly at: readonly number[]; readonly beats: number }, d: number): (beat: number, open: number) => Spot {
  const lady = d % 2 === 1;
  /** Where each man turns whoever comes to him: between where he stands and where whoever's beside him does, who may not be his partner. */
  const middleOf = (man: number): Place => { const p = nth(start, man); const q = [1, 3, 5, 7].map((girl) => nth(start, girl)).reduce((best, v) => (Math.hypot(v.x - p.x, v.z - p.z) < Math.hypot(best.x - p.x, best.z - p.z) ? v : best)); return { x: (p.x + q.x) / 2, z: (p.z + q.z) / 2 }; };
  const out = (man: number) => { const c = middleOf(man); return Math.atan2(c.x, c.z); };
  const turns = [1, 3, 5, 7].map((i) => nth(steps, i));
  /** For the lady in a turn: where she comes to it, round the man's place, and how far she goes round it. */
  const turning = (n: number, girl: number) => {
    const step = nth(turns, n);
    const man = mateIn(step, girl);
    const by = partOf(step, girl)?.hand === "right" ? -1 : 1;
    const starred = (i: number) => partOf(nth(steps, i), girl)?.figure === "cup-star";
    const phi = out(man);
    // On her way out from the middle, or on round.
    const from = starred(2 * n) ? phi - by * Q : by === 1 ? phi : phi + Math.PI;
    // In to the middle next, on round, or home beside him.
    const to = n === 3 ? phi + Q : starred(2 * n + 2) ? phi + by * Q : by === 1 ? phi : phi + Math.PI;
    let sweep = by * ((((to - from) * by) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
    // A quarter's no turn at all: once round and that. But home it's only as far as it takes.
    if (Math.abs(sweep) < 2 && n !== 3) sweep += by * 2 * Math.PI;
    return { man, by, from, sweep, half: closeOf(s, Math.min(man, girl), Math.max(man, girl)) / 2 };
  };
  const girlOf = (n: number) => (lady ? d : mateIn(nth(turns, n), d));
  const round = (c: Place, r: number, a: number): Place => ({ x: c.x + r * Math.sin(a), z: c.z + r * Math.cos(a) });
  /** In a turn, `u` (0–1) of the way through it. */
  const inTurn = (n: number, u: number): Spot => {
    const girl = girlOf(n);
    const t = turning(n, girl);
    const c = middleOf(t.man);
    const g = mix(u, ease(u), 0.3);
    const a = t.from + t.sweep * g;
    const home = n === 3 ? ease((u - 0.3) / 0.7) : 0;
    const mine = lady ? a : a + Math.PI;
    const p = round(c, t.half, mine);
    const e = nth(end, d);
    const yaw = mine + t.by * Q;
    // Home side by side: he backs up, and they're both facing in.
    const last = n === 3 && !lady ? yaw + short(yaw, e.yaw) * ease(u / 0.8) : yaw;
    return { x: mix(p.x, e.x, home), z: mix(p.z, e.z, home), yaw: last + (n === 3 ? short(last, e.yaw) * home : 0) };
  };
  const star = Math.max(...s.need.flat()) / 2 + 0.05;
  /** On to the next: from where they are to where they'll take hold. */
  const going = (n: number, u: number): Spot => {
    const [p, q] = [n === 0 ? nth(start, d) : inTurn(n - 1, 1), inTurn(n, 0)];
    // He's clear of the one who's leaving first, and there before the next.
    if (!lady) { const e = ease(n === 0 ? (u - 0.35) / 0.5 : (u - 0.2) / 0.6); return { x: mix(p.x, q.x, e), z: mix(p.z, q.z, e), yaw: p.yaw + short(p.yaw, q.yaw) * e }; }
    const part = partOf(nth(steps, 2 * n), d);
    const [a0, a1] = [Math.atan2(p.x, p.z), Math.atan2(q.x, q.z)];
    const [r0, r1] = [Math.hypot(p.x, p.z), Math.hypot(q.x, q.z)];
    const inStar = part?.figure === "cup-star";
    const told = !inStar ? Q : part.hand === "right" ? -3 * Q : 5 * Q;
    const by = told + short(a0 + told, a1);
    const where = (v: number): Place => {
      const w = Math.min(1, Math.max(0, v));
      if (!inStar) return round({ x: 0, z: 0 }, mix(r0, r1, w), a0 + by * w);
      const near = mix(mix(r0, star, ease(w / 0.4)), r1, ease((w - 0.6) / 0.4));
      return round({ x: 0, z: 0 }, near, a0 + by * ease((w - 0.06) / 0.88));
    };
    // At one walk, however the way there winds.
    const far = [0];
    for (let k = 1; k <= 40; k++) { const [v, w] = [where((k - 1) / 40), where(k / 40)]; far.push(nth(far, k - 1) + Math.hypot(w.x - v.x, w.z - v.z)); }
    const gone = nth(far, 40) * mix(u, ease(u), n === 0 ? 0.6 : 0.2);
    const k = Math.max(1, far.findIndex((f) => f >= gone));
    const e = (k - 1 + (gone - nth(far, k - 1)) / Math.max(1e-9, nth(far, k) - nth(far, k - 1))) / 40;
    const [now, ahead, behind] = [where(e), where(e + 0.02), where(e - 0.02)];
    const way = Math.atan2(ahead.x - behind.x, ahead.z - behind.z);
    // Out of one turn and into the next they're going the way they face, near enough: what's left is taken up at each end.
    const [into, from] = [1 - ease(u / 0.25), ease((u - 0.75) / 0.25)];
    return { ...now, yaw: way + short(way, p.yaw) * into + short(way, q.yaw) * from };
  };
  return (beat, open) => {
    const b = Math.min(beats, Math.max(0, beat));
    const i = at.slice(1, -1).filter((t) => t <= b).length;
    const u = (b - nth(at, i)) / (nth(at, i + 1) - nth(at, i));
    const p = i % 2 === 0 ? going(i / 2, u) : inTurn((i - 1) / 2, u);
    const k = 1 + open * ease(b / 2) * ease((beats - b) / 2);
    return { x: p.x * k, z: p.z * k, yaw: p.yaw };
  };
}
