/**
 * 🧪 **A call, danced by these eight from wherever they are** (2026-12-28, exploratory): square-one says who does what with whom
 * and where it leaves them (its `square.ts`), and this walks the bodies through it and gives them their hands. Every path is
 * worked out directly, for any eight people, so any call can follow any other. Only a Star Thru's arms are solved, elsewhere.
 *
 * Everyone keeps to their own left to pass right shoulders, and their right to pass left. When a formation is too tight for the
 * people in it, everybody dancing opens out from the middle for the length of the call, just as far as they need to.
 */
import { DANCERS, formationOf, slotOf, type CallPart, type CallStep, type Danced, type SquareCall, type SquareSet as Placements } from "square-one";
import type { CharacterBodyShape } from "../services/body-shapes";
import { armMetrics, gripHeight } from "./arm-pose";
import { armTurn, slidingUp, turnArm } from "./arm-turn";
import { goingWalk, HAND_IN_HAND, inCouples } from "./in-couples";
import { REVIEW2_SIZING, type PathSample } from "./baked-tracks";
import { figurePaths } from "./engine-paths";
import { armDials, hanging } from "./greeting";
import { holding, inTwos, loneWalk, UP, twoWalk, type Middle } from "./in-twos";
import { courtesyHold } from "./courtesy";
import { closeOf, joinedIn, standingHands, type Joined } from "./joined";
import { passingClearance } from "./passing";
import { pullArm, pullBy, type PullBy } from "./pull-by";
import { allStanding, halfOf, nth, onGrid, ringAngle, standing, type Spot, type SquareSet } from "./square-set";
import { bodyOf, type Vec } from "./whole-move";

/** The calls with nothing to draw them yet: somebody goes under an arm in each, which takes a solve like a Star Thru's. */
const UNDER: ReadonlySet<SquareCall["call"]> = new Set<SquareCall["call"]>(["california-twirl", "box-the-gnat", "dive-thru"]);
/** The calls there are paths and hands for. */
export const drawn = ({ call }: SquareCall): boolean => !UNDER.has(call);
/** Passes that end in something more, or have others trading beside them, and take what the engine says. */
const AS_CHARTED: ReadonlySet<SquareCall["call"]> = new Set<SquareCall["call"]>(["trade-by", "slide-thru"]);

/** One use of an arm: which, from when to when, and its dials, in beats of the call. */
export interface Use { readonly side: 0 | 1; readonly from: number; readonly to: number; readonly dials: (beat: number, d: number) => Record<string, number> }
/** Two dancers in a Star Thru: him, her, and when they start it. */
export interface Star { readonly pair: readonly [number, number]; readonly from: number }
export interface Called {
  readonly beats: number;
  readonly spot: (dancer: number, beat: number) => Spot;
  /** What each dancer's arms do. */
  readonly uses: readonly (readonly Use[])[];
  readonly stars: readonly Star[];
  /** Whether each of them has anything to do. */
  readonly active: readonly boolean[];
  /** The pull-bys, for checking, with who gives the hand: whoever's first in each is 0. */
  readonly pulls: readonly { readonly who: readonly [number, number]; readonly pull: PullBy }[];
  /** How much they open out, and how far anyone's still short of the room they need (m). */
  readonly open: number;
  readonly short: number;
}

const ease = (u: number) => { const t = Math.min(1, Math.max(0, u)); return t * t * (3 - 2 * t); };
const mix = (a: number, b: number, u: number) => a + (b - a) * u;
const between = (a: Spot, b: Spot, u: number): Spot => ({ x: mix(a.x, b.x, u), z: mix(a.z, b.z, u), yaw: mix(a.yaw, b.yaw, u) });
/** `angle`, whole turns away from itself, nearest to `to`. */
const near = (angle: number, to: number) => angle + 2 * Math.PI * Math.round((to - angle) / (2 * Math.PI));
/** The short way round from one to the other. */
const turn = (from: number, to: number) => { const by = near(to, from) - from; return by > Math.PI - 1e-9 ? Math.PI : by; };

/** A Star Thru's own beats, which are the solve's, and the one after it to open out. */
export const STAR = 4;
const STAR_OUT = 1;
/** An arm turn's, from the start: when they have each other's forearms, and when they let go. */
const JOIN = 1.5;
const RELEASE = 6.3;
/** Nobody's hands are together sooner than this, so that they come up after the call starts (beats). */
const ARMS_FROM = 0.6;
/** There's no hurry about a hand let go of as a call starts, or taken for the wait after it (beats). */
const EASY = 1.2;
/** In a short call the same arm may go from one hand to another, so one's down before the next comes up. */
const easy = (beats: number): number => Math.min(EASY, 0.4 * beats);
/** Out to the ring for a Grand. From a right-hand wave half of them have three quarters of the way round to go first, by the hand they have. */
const outOf = (from: Placements): number => { const f = formationOf(from); return f === "rlg-circle" ? 0 : f === "rh-parallel-waves" ? 3 : 2; };
/** A promenade's, more than the chart's four a quarter: getting together, and turning in at home. */
const PROMENADE = { gather: 2, wheel: 2.5, more: 2 } as const;

/** How long each step takes these dancers, which is near the engine's and near the chart's: from home there's a walk in first. */
export function lengthsOf(from: Placements, { call, steps }: Danced): readonly number[] {
  const home = call.who === "heads" || call.who === "sides";
  return steps.map(({ figure, from: a, to: b }, i) => {
    switch (figure) {
      case "pull-by": return i > 0 ? (call.call === "right-and-left-grand" && i === 3 ? 3 : 2) : call.call === "right-and-left-grand" ? 3 + outOf(from) : home ? 4 : 3;
      // From a wave they're a beat on already, and those outside have as far to go as ever: they take it in the first pass.
      case "pass": return call.call === "double-pass-thru" ? b - a + (steps.length === 2 && i === 0 ? 1 : 0) : AS_CHARTED.has(call.call) ? b - a : home ? 4 : 3;
      case "star-thru": return (home ? 2.5 : 1.5) + STAR + STAR_OUT;
      case "dosado": return home ? 8 : 6;
      case "promenade": return b - a + PROMENADE.more;
      case "back-out": return 2;
      case "trade": case "arm-turn": case "courtesy-turn": case "step-to-wave": case "wave-turn": case "run": case "bend": case "circulate": case "extend":
      case "veer": case "lead": case "couples-trade": case "wheel-in": case "zoom": case "slide": case "turn-back": case "dive": case "box": return b - a;
      case "touch": return 3;
      case "wheel": return 5;
    }
  });
}

/** Where they are; `open` is how far those dancing open out, and `aside` how far anyone standing still does. */
type Walk = (beat: number, open: number, aside: number) => Spot;
interface Way { readonly walk: Walk; /** When this dancer is level with each one they give a hand to. */ readonly levels?: readonly number[] }

/** Where everybody is before each step, and after the last. */
interface Stops { readonly start: readonly Spot[]; readonly end: readonly Spot[]; readonly at: readonly number[]; readonly beats: number }

/** Whether they go anywhere in it, with somebody or alone. */
const moves = (step: CallStep, d: number): boolean => partOf(step, d) !== undefined;
/** Everything going on in a step: what the call's about, and what the others do meanwhile. */
const partsOf = (step: CallStep): readonly CallPart[] => [step, ...(step.also ?? [])];
/** The part of it this dancer's in. */
const partOf = (step: CallStep, d: number): CallPart | undefined => { const key = nth(DANCERS, d); return partsOf(step).find((p) => p.alone?.includes(key) === true || p.pairs.some((two) => two.includes(key))); };
const partnerIn = (step: CallStep, d: number): number | undefined => {
  const key = nth(DANCERS, d);
  const pair = partOf(step, d)?.pairs.find((p) => p.includes(key));
  return pair && DANCERS.indexOf(pair[0] === key ? pair[1] : pair[0]);
};
/** Everybody opening out, all but the first and last beat. */
const opened = (beat: number, beats: number, by: number, over = 1) => 1 + by * ease(beat / over) * ease((beats - beat) / over);

/** Passes, pulls, trades and dosados: from place to place, bowing out round whoever they pass. */
function straight(s: SquareSet, from: Placements, { steps }: Danced, { start, end, at, beats }: Stops, d: number): Way {
  /** Where they'd be going straight, and how far out of that they are to pass: opening out is for the first and not the second. */
  const legs: ((b: number) => { x: number; z: number; bow: { x: number; z: number } })[] = [];
  const NONE = { x: 0, z: 0 };
  const turns: { from: number; to: number; by: number }[] = [];
  let yaw = nth(start, d).yaw;
  const first = yaw;
  const turnTo = (to: number, a: number, b: number) => { const by = turn(yaw, to); if (Math.abs(by) > 1e-9) { turns.push({ from: a, to: b, by }); yaw += by; } };
  steps.forEach((step, i) => {
    const [a, b] = [nth(at, i), nth(at, i + 1)];
    const here = i === 0 ? from : nth(steps, i - 1).after;
    const p = i === 0 ? nth(start, d) : onGrid(s, here, d);
    const last = i === steps.length - 1;
    const q = last ? nth(end, d) : onGrid(s, step.after, d);
    const other = partnerIn(step, d);
    const { figure, hand: by } = partOf(step, d) ?? step;
    // Speeding up out of a standstill, slowing down into one, and nearly steady between.
    const pace = (t: number) => { const u = Math.min(1, Math.max(0, t)); const go = (v: number) => (3 * v * v - v ** 3) / 2; return i === 0 && last ? ease(u) : i === 0 ? go(u) : last ? 1 - go(1 - u) : mix(u, ease(u), 0.25); };
    if (other === undefined) { legs.push((x) => { const u = pace((x - a) / (b - a)); return { x: mix(p.x, q.x, u), z: mix(p.z, q.z, u), bow: NONE }; }); return; }
    const o = i === 0 ? nth(start, other) : onGrid(s, here, other);
    if (figure === "courtesy-turn") {
      // Round their own middle to the left, him backing up and her going forward.
      const r1 = last ? nth(end, other) : onGrid(s, step.after, other);
      const [m0, m1] = [{ x: (p.x + o.x) / 2, z: (p.z + o.z) / 2 }, { x: (q.x + r1.x) / 2, z: (q.z + r1.z) / 2 }];
      const angle = Math.atan2(p.x - o.x, p.z - o.z);
      const [far0, far1] = [Math.hypot(p.x - o.x, p.z - o.z), Math.hypot(q.x - r1.x, q.z - r1.z)];
      // As near as their bodies go: with his arm round her, it isn't arms that keep them apart.
      const close = Math.min(far0, far1, nth(nth(s.need, d), other) + 0.05);
      legs.push((x) => {
        const u = Math.min(1, Math.max(0, (x - a) / (b - a)));
        const g = ease(u);
        const half = mix(mix(far0, far1, g), close, ease(3 * u) * ease(3 * (1 - u))) / 2;
        const [dx, dz] = [half * Math.sin(angle + Math.PI * g), half * Math.cos(angle + Math.PI * g)];
        // Opening out moves the couple, and not the two of them apart: that comes on as they close in.
        const w = 1 - ease(3 * u);
        return { x: mix(m0.x, m1.x, g) + dx * w, z: mix(m0.z, m1.z, g) + dz * w, bow: { x: dx * (1 - w), z: dz * (1 - w) } };
      });
      turnTo(q.yaw, a, b);
      return;
    }
    if (figure === "step-to-wave") {
      // Up to each other, once they've turned in.
      const r = last ? nth(end, other) : onGrid(s, step.after, other);
      const mine = d < other;
      const walk = twoWalk(figure, by, mine ? [p, o] : [o, p], mine ? [q, r] : [r, q], closeOf(s, d, other), 0);
      legs.push((x) => { const m = walk(mine ? 0 : 1, (x - a) / (b - a)); return { x: m.x, z: m.z, bow: { x: m.dx, z: m.dz } }; });
      turnTo(q.yaw, a, b);
      return;
    }
    const trade = figure === "trade";
    // On the ring, facing somebody is along the ring, and they turn to each other from there.
    const ring = i === 0 && formationOf(from) === "rlg-circle";
    const way = trade ? Math.atan2(q.x - p.x, q.z - p.z) : ring ? Math.atan2(o.x - p.x, o.z - p.z) : p.yaw;
    if (ring) turnTo(way, 0, 0.8);
    const [sin, cos] = [Math.sin(way), Math.cos(way)];
    const along = (v: { x: number; z: number }) => v.x * sin + v.z * cos;
    const left = (v: { x: number; z: number }) => v.x * cos - v.z * sin;
    // Whoever's nearest beside them, on either side, gets a wide berth: they lean that way less, and the one they're passing leans more.
    const beside = DANCERS.flatMap((_, k) => {
      if (k === d || k === other) return [];
      const v = i === 0 ? nth(start, k) : onGrid(s, here, k);
      return Math.abs(along(v) - along(p)) < 0.4 ? [left(v) - left(p)] : [];
    }).sort((x, y) => Math.abs(x) - Math.abs(y))[0];
    const mate = beside === undefined ? 0 : Math.sign(beside);
    const room = Math.max(passingClearance(nth(s.shapes, d), nth(s.shapes, other)), nth(nth(s.need, d), other) + 0.05);
    const aside = (side: 1 | -1) => side * room * (mate === 0 ? 0.5 : mate === side ? 0.25 : 0.75);
    const hand = by === "left" ? -1 : 1;
    const level = (along(p) + along(o)) / 2;
    const put = (f: number, l: number) => ({ x: f * sin + l * cos, z: f * cos - l * sin });
    if (figure === "dosado") {
      // In to each other if they came from home, then right shoulders, back to back, and backing up past left.
      const come = Math.max(0, b - a - 6);
      const [f0, l0] = [along(onGrid(s, step.after, d)), left(onGrid(s, step.after, d))];
      legs.push((x) => {
        const u = come === 0 ? 1 : ease((x - a) / come);
        const phase = 2 * Math.PI * mix((x - a - come) / 6, ease((x - a - come) / 6), 0.6);
        if (x - a < come) return { ...put(mix(along(p), f0, u), mix(left(p), l0, u)), bow: NONE };
        const settle = last ? ease((x - b + 1) / 1) : 0;
        const base = come === 0 ? { f: along(p), l: left(p) } : { f: f0, l: l0 };
        const now = put(base.f + (level - base.f) * (1 - Math.cos(phase)), base.l);
        return { x: mix(now.x, q.x, settle), z: mix(now.z, q.z, settle), bow: put(0, (phase < Math.PI ? aside(1) : -aside(-1)) * Math.sin(phase)) };
      });
      return;
    }
    if (i === 0 && Math.abs(along(p) - along(o)) < 0.1) {
      // Side by side already, as in a wave: they just step past each other, and in behind.
      legs.push((x) => { const u = pace((x - a) / (b - a)); return { ...put(mix(along(p), along(q), u), mix(left(p), left(q), ease((u - 0.3) / 0.7))), bow: NONE }; });
      return;
    }
    const w = Math.max(0.2, Math.min(Math.abs(along(p) - level), Math.abs(along(q) - level)));
    legs.push((x) => {
      const u = pace((x - a) / (b - a));
      const f = mix(along(p), along(q), u);
      const l = mix(left(p), left(q), ease(2 * u));
      const v = Math.min(1, Math.max(0, (f - level + w) / (2 * w)));
      return { ...put(f, l), bow: put(0, aside(hand) * Math.sin(Math.PI * v) ** 1.2) };
    });
    if (trade) { turnTo(way, a, a + 1.4); turnTo(q.yaw, b - 1.4, b); } else turnTo(q.yaw, last ? b - 1 : b - 0.5, last ? b : b + 0.5);
  });
  turnTo(nth(end, d).yaw, beats - 1, beats);
  const dances = steps.some((step) => partnerIn(step, d) !== undefined);
  // A courtesy turn is what needs the room, so they open out all the way to it.
  const turnsAt = steps.findIndex(({ figure }) => figure === "courtesy-turn");
  const opens = turnsAt < 0 ? opened : (beat: number, _: number, by: number) => 1 + by * ease(beat / (0.8 * nth(at, turnsAt))) * ease((nth(at, turnsAt + 1) - beat) / 2);
  return {
    walk: (beat, open, aside) => {
      const b = Math.min(beats, Math.max(0, beat));
      const i = at.slice(1, -1).filter((t) => t <= b).length;
      const p = nth(legs, i)(b);
      const k = opens(b, beats, dances ? open : aside);
      return { x: p.x * k + p.bow.x, z: p.z * k + p.bow.z, yaw: first + turns.reduce((y, t) => y + t.by * ease((b - t.from) / (t.to - t.from)), 0) };
    },
  };
}

/** Everything in twos: from place to place in each step, the two of them round their own middle, which is what opens out. */
function twos(s: SquareSet, { call, steps }: Danced, { start, end, at, beats }: Stops, d: number, was: Placements): Way {
  const stops = steps.map((step, i) => (i === steps.length - 1 ? end : allStanding(s, step.after)));
  const legs = steps.map((step, i): ((b: number) => Middle) => {
    const [a, b] = [nth(at, i), nth(at, i + 1)];
    const [from, to] = [i === 0 ? start : nth(stops, i - 1), nth(stops, i)];
    const other = partnerIn(step, d);
    const [p, q] = [nth(from, d), nth(to, d)];
    const { figure, hand, pairs } = partOf(step, d) ?? { ...step, pairs: [] };
    const first = pairs.some(([k]) => k === nth(DANCERS, d));
    if (inCouples(figure) && moves(step, d)) {
      const placed = i === 0 ? null : nth(steps, i - 1).after;
      const near = [...from].map((o, k) => ({ o, k })).filter(({ o, k }) => k !== d && Math.abs((o.x - p.x) * Math.sin(p.yaw) + (o.z - p.z) * Math.cos(p.yaw)) < 0.3).sort((m, n) => Math.hypot(m.o.x - p.x, m.o.z - p.z) - Math.hypot(n.o.x - p.x, n.o.z - p.z))[0];
      const walk = goingWalk(figure, {
        from: p, to: q, first, mate: other === undefined ? null : { from: nth(from, other), to: nth(to, other) },
        close: other === undefined ? 0 : closeOf(s, d, other), room: other === undefined ? 0 : Math.max(passingClearance(nth(s.shapes, d), nth(s.shapes, other)), nth(nth(s.need, d), other) + 0.06),
        beside: near?.o ?? null, across: Math.max(0, ...DANCERS.flatMap((_, k) => ([d, other].some((m) => m !== undefined && Math.hypot(nth(from, k).x - nth(to, m).x, nth(from, k).z - nth(to, m).z) < 0.01) ? [nth(nth(s.need, d), k), other === undefined ? 0 : nth(nth(s.need, other), k)] : []))), onward: placed === null && formationOf(was)?.endsWith("two-faced-lines") === true, rolls: call.call === "rollaway",
      });
      return (x) => walk(Math.min(1, Math.max(0, (x - a) / (b - a))));
    }
    // In an Extend everybody goes straight ahead to their place, and only then has somebody by the hand.
    if (figure === "extend" || moves(step, d) && other === undefined) { const walk = loneWalk(p, q); return (x) => walk(Math.min(1, Math.max(0, (x - a) / (b - a)))); }
    if (other === undefined || !inTwos(figure)) return (x) => ({ ...between(p, { ...q, yaw: near(q.yaw, p.yaw) }, ease((x - a) / (b - a))), dx: 0, dz: 0 });
    // The first of the pair is the one who runs.
    const who = first ? 0 : 1;
    const [one, two] = who === 0 ? [d, other] : [other, d];
    const room = Math.max(passingClearance(nth(s.shapes, d), nth(s.shapes, other)), nth(nth(s.need, d), other) + 0.06);
    const close = closeOf(s, d, other);
    const walk = twoWalk(figure, hand, [nth(from, one), nth(from, two)], [nth(to, one), nth(to, two)], close, room);
    return (x) => walk(who, Math.min(1, Math.max(0, (x - a) / (b - a))));
  });
  const dances = steps.some((step) => moves(step, d));
  // Changing places in a couple, or half round as one, takes the room halfway through, so they've time to make it.
  const over = steps.some((step) => step.figure === "slide" || step.figure === "couples-trade") ? beats / 2 : 1;
  return {
    walk: (beat, open, aside) => {
      const b = Math.min(beats, Math.max(0, beat));
      const m = nth(legs, at.slice(1, -1).filter((t) => t <= b).length)(b);
      const k = opened(b, beats, dances ? open : aside, over);
      return { x: m.x * k + m.dx, z: m.z * k + m.dz, yaw: m.yaw };
    },
  };
}

/** Double Pass Thru: two files in each lane, straight through each other at one steady walk, right shoulders all the way. */
function files(s: SquareSet, { start, end, beats }: Stops, d: number): Way {
  const [p, q] = [nth(start, d), nth(end, d)];
  const [sin, cos] = [Math.sin(p.yaw), Math.cos(p.yaw)];
  const along = (v: Spot) => v.x * sin + v.z * cos;
  const left = (v: Spot) => v.x * cos - v.z * sin;
  // They lean away from the file beside them, as in any pass, and as far for the widest they'll meet.
  const beside = end.find((o, k) => k !== d && Math.cos(o.yaw - q.yaw) > 0.9 && Math.abs(along(o) - along(q)) < 0.4);
  const against = end.flatMap((o, k) => (Math.cos(o.yaw - q.yaw) < -0.9 && Math.abs(left(o) - left(q)) < 0.4 ? [k] : []));
  const room = Math.max(...against.map((k) => Math.max(passingClearance(nth(s.shapes, d), nth(s.shapes, k)), nth(nth(s.need, d), k) + 0.05)));
  const lean = room * (beside === undefined ? 0.5 : left(beside) > left(q) ? 0.25 : 0.75);
  return {
    walk: (beat, open) => {
      const u = Math.min(1, Math.max(0, beat / beats));
      const [f, l] = [mix(along(p), along(q), mix(u, ease(u), 0.9)), mix(left(p), left(q), ease(2 * u))];
      const bow = lean * ease(5 * u) * ease(5 * (1 - u));
      // Only the lanes move apart. Further along would be backing up again at the end.
      const across = l * opened(u * beats, beats, open) + bow;
      return { x: f * sin + across * cos, z: f * cos - across * sin, yaw: p.yaw };
    },
  };
}

/** How much of a Grand's weave they turn with. The rest is in their feet. */
const TURN_WITH = 0.6;
/** By the right hand already, as in a right-hand wave: level with their first, and half of that hand done. */
const inRightHands = (from: Placements): boolean => formationOf(from) === "rh-parallel-waves";
/** Right and Left Grand: round the ring, weaving past one after another. */
function grand(s: SquareSet, from: Placements, { steps }: Danced, { start, end, beats }: Stops, d: number): Way {
  const way = d % 2 === 0 ? 1 : -1;
  // One place back from where the first hand leaves them, whatever they start from.
  const slot = (slotOf(nth(steps, 0).after[nth(DANCERS, d)]) ?? 0) - way;
  const out = outOf(from);
  const had = inRightHands(from) ? 0.5 : 0;
  const hands = steps.length;
  const v = (hands - had) / (beats - out - 1);
  const given = (b: number) => (b < 1 ? had + (v * b * b) / 2 : b > beats - out - 1 ? hands - (v * (beats - out - b) ** 2) / 2 : had + v * (b - 0.5));
  const sway = steps.map((step) => passingClearance(nth(s.shapes, d), nth(s.shapes, partnerIn(step, d) ?? d)) / 2);
  // From the sway of one hand to the next's, halfway between them.
  const aside = (x: number) => {
    const k = Math.min(hands - 1, Math.max(0, x - 0.5));
    const i = Math.min(hands - 2, Math.floor(k));
    return -way * mix(nth(sway, i), nth(sway, i + 1), ease(k - i)) * Math.sin(Math.PI * x);
  };
  const facing = ringAngle(slot) + (way * Math.PI) / 2;
  const on = (x: number, turning: number, ring: number): Spot => {
    const angle = ringAngle(slot + way * x);
    const r = ring + aside(x);
    const slope = (aside(x + 0.01) - aside(x - 0.01)) / 0.02 / ((ring * Math.PI) / 4);
    return { x: r * Math.sin(angle), z: r * Math.cos(angle), yaw: angle + way * (Math.PI / 2 - turning * TURN_WITH * Math.atan(slope)) };
  };
  const home = nth(start, d);
  // By the right hand already, the two of them wheel round it until they're along the ring.
  const mate = nth(start, partnerIn(nth(steps, 0), d) ?? d);
  const wheel = (u: number): Spot => {
    const to = on(had, 0, s.ring);
    const r = { angle: Math.atan2(home.x - mate.x, home.z - mate.z), far: Math.hypot(home.x - mate.x, home.z - mate.z) };
    const middle = ringAngle(slot + way * had);
    const far = passingClearance(nth(s.shapes, d), nth(s.shapes, partnerIn(nth(steps, 0), d) ?? d));
    const round = ((((r.angle - middle - (way > 0 ? Math.PI : 0)) % (2 * Math.PI)) + 2 * Math.PI + 1e-6) % (2 * Math.PI)) - 1e-6;
    const angle = r.angle - round * u;
    const half = mix(r.far, far, u) / 2;
    return {
      x: mix((home.x + mate.x) / 2, s.ring * Math.sin(middle), u) + half * Math.sin(angle),
      z: mix((home.z + mate.z) / 2, s.ring * Math.cos(middle), u) + half * Math.cos(angle),
      yaw: near(home.yaw - round, to.yaw) + round * (1 - u),
    };
  };
  return {
    levels: steps.map((_, n) => out + Math.max(0, (n + 0.5 - had) / v + (n + 0.5 > had ? 0.5 : 0))),
    walk: (beat, open) => {
      const b = Math.min(beats, Math.max(0, beat));
      if (b < out) return had > 0 ? wheel(ease(b / out)) : between({ ...home, yaw: near(home.yaw, facing) }, on(0, 0, s.ring), ease(b / out));
      if (b >= beats) return nth(end, d);
      return on(given(b - out), ease((b - out) / 0.8) * ease((beats - b) / 0.8), s.ring * opened(b - out, beats - out, open));
    },
  };
}

/** Allemande Left: in to each other, round by the forearm, and away to the ring. */
function allemande(apart: number, beats: number, [a0, b0]: readonly [Spot, Spot], [a1, b1]: readonly [Spot, Spot], beau: boolean): Walk {
  const from = Math.atan2(a0.x - b0.x, a0.z - b0.z);
  // By the left is round to the left: on until they're where the ring has them, most of a turn at least.
  let to = Math.atan2(a1.x - b1.x, a1.z - b1.z);
  while (to < from + 1.4 * Math.PI) to += 2 * Math.PI;
  const [cx, cz] = [(a1.x + b1.x) / 2, (a1.z + b1.z) / 2];
  const [s, e] = beau ? [a0, a1] : [b0, b1];
  return (beat, open) => {
    const u = Math.min(1, Math.max(0, beat / beats));
    const angle = mix(from, to, mix(u, ease(u), 0.35)) + (beau ? 0 : Math.PI);
    // Each pair makes for its own corner of the square first, where there's room to turn.
    const m = ease(2.5 * u);
    const off = 1 + open * ease(2.5 * u) * ease(2.5 * (1 - u));
    const [x, z] = [mix((a0.x + b0.x) / 2, cx * off, m), mix((a0.z + b0.z) / 2, cz * off, m)];
    const on: Spot = { x: x + (apart / 2) * Math.sin(angle), z: z + (apart / 2) * Math.cos(angle), yaw: angle + Math.PI / 2 };
    const come = between({ ...s, yaw: near(s.yaw, on.yaw) }, on, ease(beat / JOIN));
    return between(come, { ...e, yaw: near(e.yaw, on.yaw) }, ease((beat - RELEASE) / (beats - RELEASE)));
  };
}

/** Promenade: side by side, him on the inside, round to his home, and turn in together. */
function promenade(s: SquareSet, slot: number, width: number, quarters: number, beats: number, end: Spot, beau: boolean): Walk {
  const r = Math.min(s.ring, s.home - width / 2);
  const long = (quarters * Math.PI) / 2;
  const [go, stop] = [0.6, beats - 1.2];
  // Up to speed in a beat, and down again.
  const v = 1 / (stop - go - 1);
  const gone = (b: number) => { const t = Math.min(stop - go, Math.max(0, b - go)); return t < 1 ? (v * t * t) / 2 : t > stop - go - 1 ? 1 - (v * (stop - go - t) ** 2) / 2 : v * (t - 0.5); };
  return (beat, open) => {
    const b = Math.min(beats, Math.max(0, beat));
    const angle = ringAngle(slot + 0.5) + long * gone(b);
    const u = ease((b - beats + PROMENADE.wheel) / PROMENADE.wheel);
    const heading = angle + (Math.PI / 2) * (1 + u);
    const c = mix(r * opened(b, beats, open), s.home, u);
    // From facing him she turns round to him, as he comes up inside her: the two of them go round each other into place.
    const g = ease(b / PROMENADE.gather);
    const out = mix(s.ring * Math.cos(Math.PI / 8), c, g);
    const side = ((beau ? 1 : -1) * mix(2 * s.ring * Math.sin(Math.PI / 8), width, g)) / 2;
    const toHim = heading + (Math.PI / 2) * (2 - g);
    const turned = beau ? heading : heading + Math.PI * (1 - g);
    // On the ring each faces along it from where they are, an eighth of a turn from each other.
    const yaw = turned + (1 - g) * (beau ? -1 : 1) * (Math.PI / 8);
    return b >= beats ? { ...end, yaw: near(end.yaw, yaw) } : { x: out * Math.sin(angle) + side * Math.sin(toHim), z: out * Math.cos(angle) + side * Math.cos(toHim), yaw };
  };
}
/** Both hands in front of them, right in right over left in left, as near their own sides as their arms allow. */
function promenadeHold(sa: CharacterBodyShape, sb: CharacterBodyShape, width: number, join: number, release: number): readonly [readonly Use[], readonly Use[]] {
  const bodies = [bodyOf(sa), bodyOf(sb)] as const;
  const height = gripHeight(armMetrics(sa), armMetrics(sb));
  const ahead = Math.max(...bodies.map((b) => b.torso.r)) + 0.16;
  // In the couple's frame: him at +width/2 to the left, and her at −width/2.
  const own = (who: 0 | 1, x: number): number => x - (who === 0 ? 0.5 : -0.5) * width;
  const clasp = (side: 0 | 1, apart: number): Vec => [side === 0 ? apart : -apart, height + (side === 1 ? 0.05 : -0.05), ahead + (side === 1 ? 0.04 : -0.04)];
  const reach = (apart: number) => Math.max(...([0, 1] as const).flatMap((who) => ([0, 1] as const).map((side) => {
    const [c, b] = [clasp(side, apart), bodies[who]];
    const sh = b.shoulder[side];
    return Math.hypot(own(who, c[0]) - sh[0], c[1] - sh[1], c[2] - sh[2]) / (b.upper0 + b.fore0);
  })));
  let apart = 0.16;
  while (apart > 0.05 && reach(apart) > 0.95) apart -= 0.01;
  const uses = (who: 0 | 1): Use[] => ([0, 1] as const).map((side): Use => {
    const [body, c] = [bodies[who], clasp(side, apart)];
    const hang = hanging(body, side);
    const to: Vec = [own(who, c[0]), c[1], c[2]];
    return {
      side, from: join - 0.9, to: release + 0.8,
      dials: (beat, d) => {
        const out = ease((beat - join + 0.9) / 0.9) * ease((release + 0.8 - beat) / 0.8);
        if (out <= 0) return {};
        const swing = (side === 0 ? 0.1 : -0.1) * Math.sin(Math.PI * out);
        const at: Vec = [mix(hang[0], to[0], out) + swing, mix(hang[1], to[1], out), mix(hang[2], to[2], out)];
        return armDials(body, side, at, [side === 0 ? 0.6 : -0.6, -1, -0.6], d);
      },
    };
  });
  return [uses(0), uses(1)];
}

/** The engine's spot at `t` (0–1 of the call), about the pair's middle, him from +z. */
function along(path: readonly PathSample[], t: number): Spot {
  const u = Math.min(1, Math.max(0, t)) * (path.length - 1);
  const i = Math.min(path.length - 2, Math.floor(u));
  const [a, b] = [nth(path, i), nth(path, i + 1)];
  const by = ((((b.facing - a.facing + 180) % 360) + 360) % 360) - 180;
  return { x: mix(a.x, b.x, u - i) / 100, z: mix(a.z, b.z, u - i) / 100, yaw: ((a.facing + by * (u - i)) * Math.PI) / 180 };
}
function starThru(path: readonly PathSample[], by: number, lead: number, beats: number, start: Spot, end: Spot, middle: { x: number; z: number }): Walk {
  return (beat, open) => {
    const p = along(path, (beat - lead) / STAR);
    const k = 1 + open * ease(beat / lead) * ease((beats - beat) / STAR_OUT);
    const on: Spot = { x: middle.x * k + p.x * Math.cos(by) + p.z * Math.sin(by), z: middle.z * k + p.z * Math.cos(by) - p.x * Math.sin(by), yaw: p.yaw + by };
    const come = between({ ...start, yaw: near(start.yaw, on.yaw) }, on, ease(beat / lead));
    return between(come, { ...end, yaw: near(end.yaw, on.yaw) }, ease((beat - lead - STAR) / STAR_OUT));
  };
}

const plans = new WeakMap<SquareSet, WeakMap<Danced, Called>>();
/** The call `danced`, from `from`, by this square. Worked out once. */
export function called(s: SquareSet, from: Placements, danced: Danced): Called {
  const mine = plans.get(s) ?? new WeakMap<Danced, Called>();
  plans.set(s, mine);
  const known = mine.get(danced) ?? plan(s, from, danced);
  mine.set(danced, known);
  return known;
}

function plan(s: SquareSet, from: Placements, danced: Danced): Called {
  const { steps } = danced;
  const lengths = lengthsOf(from, danced);
  const at = [0];
  for (const l of lengths) at.push(nth(at, at.length - 1) + l);
  const beats = nth(at, at.length - 1);
  const was = formationOf(from) ?? danced.formation;
  const all = DANCERS.map((_, d) => d);
  const start = all.map((d) => standing(s, from, was, d));
  const end = all.map((d) => standing(s, danced.after, danced.formation, d));
  const stops: Stops = { start, end, at, beats };
  const step = nth(steps, 0);
  /** Everybody in the one thing they do, him and her. */
  const couples = step.pairs.map((p): readonly [number, number] => { const [a, b] = [DANCERS.indexOf(p[0]), DANCERS.indexOf(p[1])]; return a % 2 === 0 ? [a, b] : [b, a]; });
  const uses: Use[][] = all.map(() => []);
  const stars: Star[] = [];
  const pulls: { who: readonly [number, number]; pull: PullBy }[] = [];
  const ways: Way[] = all.map((d) => (steps.every((x) => partsOf(x).every(({ figure }) => inTwos(figure) || inCouples(figure))) ? twos(s, danced, stops, d, from) : danced.call.call === "double-pass-thru" ? files(s, stops, d) : (danced.call.call === "right-and-left-grand" ? grand : straight)(s, from, danced, stops, d)));
  const give = (a: number, b: number, [ua, ub]: readonly [readonly Use[], readonly Use[]]) => { uses[a]?.push(...ua); uses[b]?.push(...ub); };
  const pathOf = (a: number, b: number, of: (beau: boolean) => Walk) => { ways[a] = { walk: of(true) }; ways[b] = { walk: of(false) }; };
  /** The hands they have before it, and the ones they have after: the call's own carry on from the one and into the other. */
  const [before, after] = [new Set(joinedIn(s, from)), new Set(joinedIn(s, danced.after))];
  for (const [a, b] of couples) {
    const [sa, sb] = [nth(s.shapes, a), nth(s.shapes, b)];
    const [from0, to0] = [[nth(start, a), nth(start, b)], [nth(end, a), nth(end, b)]] as const;
    if (step.figure === "arm-turn") {
      const hold = armTurn(sa, sb);
      pathOf(a, b, (beau) => allemande(hold.apart, beats, from0, to0, beau));
      const arm = (who: 0 | 1): readonly Use[] => [{ side: 0, from: JOIN - 1.2, to: RELEASE + 1, dials: turnArm(hold.halves[who], JOIN, RELEASE) }];
      // By the left hand already, as in a left-hand wave: it slides up to the forearm, and nobody lets go.
      const had = [...before].find(({ pair, sides }) => pair[0] === Math.min(a, b) && pair[1] === Math.max(a, b) && sides[0] === 0 && sides[1] === 0);
      if (had) {
        before.delete(had);
        const slide = (who: 0 | 1): readonly Use[] => arm(who).map((u) => ({ ...u, from: -Infinity, dials: slidingUp(who === 0 ? sa : sb, nth(standingHands(s, from), who === 0 ? a : b), u.dials, JOIN) }));
        give(a, b, [slide(0), slide(1)]);
        continue;
      }
      give(a, b, [arm(0), arm(1)]);
    } else if (step.figure === "promenade") {
      const width = 2 * halfOf(s, a, b);
      const slot = slotOf(from[nth(DANCERS, a)]) ?? 0;
      const quarters = (step.to - step.from) / 4;
      pathOf(a, b, (beau) => promenade(s, slot, width, quarters, beats, to0[beau ? 0 : 1], beau));
      give(a, b, promenadeHold(sa, sb, width, PROMENADE.gather + 0.6, beats - PROMENADE.wheel));
    } else if (step.figure === "star-thru") {
      const lead = beats - STAR - STAR_OUT;
      const paths = figurePaths("star-thru", "pair", [sa, sb], REVIEW2_SIZING);
      const facing = was === "rlg-circle" ? Math.atan2(from0[1].x - from0[0].x, from0[1].z - from0[0].z) : from0[0].yaw;
      const middle = { x: (to0[0].x + to0[1].x) / 2, z: (to0[0].z + to0[1].z) / 2 };
      pathOf(a, b, (beau) => starThru(beau ? paths.beau : paths.belle, facing - Math.PI, lead, beats, from0[beau ? 0 : 1], to0[beau ? 0 : 1], middle));
      stars.push({ pair: [a, b], from: lead });
    }
  }

  // Opened out just as far as it takes, and as near as it gets when nothing's quite enough.
  const checks = Array.from({ length: Math.ceil(beats * 6) + 1 }, (_, i) => i / 6);
  const own = (i: number, j: number) => stars.some(({ pair }) => pair.includes(i) && pair.includes(j));
  const away = (p: Spot, q: Spot) => Math.hypot(p.x - q.x, p.z - q.z);
  // Nobody has to be further apart than they stand before the call and after it.
  const room = all.map((i) => all.map((j) => (own(i, j) ? 0 : Math.min(nth(nth(s.need, i), j) + 0.03, away(nth(start, i), nth(start, j)) - 1e-6, away(nth(end, i), nth(end, j)) - 1e-6))));
  const shortBy = (open: number, aside: number, stop: number) => {
    let worst = 0;
    for (const beat of checks) {
      const now = ways.map((w) => w.walk(beat, open, aside));
      for (const i of all) for (let j = i + 1; j < 8; j++) worst = Math.max(worst, nth(nth(room, i), j) - away(nth(now, i), nth(now, j)));
      if (worst >= stop) break;
    }
    return worst;
  };
  let [open, aside, short] = [0, 0, shortBy(0, 0, Infinity)];
  // Those who are dancing first; then whoever's standing by steps back too.
  for (const all8 of [false, true]) for (let by = 0.05; short > 0 && by <= 1.0001; by += 0.05) { const now = shortBy(by, all8 ? by : 0, short); if (now < short) [open, aside, short] = [by, all8 ? by : 0, now]; }
  const spot = (d: number, beat: number) => nth(ways, d).walk(beat, open, aside);

  const hold = (a: number, b: number, sides: readonly [0 | 1, 0 | 1], up: boolean, join: number, release: number, grip?: Joined["grip"], lift = UP) => {
    const dials = holding([nth(s.shapes, a), nth(s.shapes, b)], sides, up, (beat) => [spot(a, beat), spot(b, beat)], join, release, grip, lift);
    const arm = (who: 0 | 1): readonly Use[] => [{ side: sides[who], from: join - lift, to: release + lift, dials: dials[who] }];
    give(a, b, [arm(0), arm(1)]);
  };
  steps.forEach((step, i) => { for (const now of partsOf(step)) {
    if (!(inTwos(now.figure) || HAND_IN_HAND.has(now.figure)) || now.figure === "run") continue;
    const couple = HAND_IN_HAND.has(now.figure) || now.figure === "bend" || now.figure === "wheel" || now.figure === "circulate";
    // Stepping to a wave and turning in it is one hand, not two.
    if (now.figure === "step-to-wave" && steps[i + 1]?.figure === "wave-turn") continue;
    const first = i > 0 && steps[i - 1]?.figure === "step-to-wave" ? i - 1 : i;
    const [a0, b0] = [nth(at, first), nth(at, i + 1)];
    // In an Extend it's taken as they get there. Taken on the way, an elbow could turn over.
    const [join, release] = [danced.call.call === "extend" ? b0 : a0 + (couple ? 0.8 : now.figure === "wave-turn" && first === i ? 0.75 : 1.2), b0 - 0.75];
    for (const pair of now.pairs) {
      const [a, b] = pair.map((k) => DANCERS.indexOf(k)).sort((x, y) => x - y) as [number, number];
      const [p, q] = [spot(a, (join + release) / 2), spot(b, (join + release) / 2)];
      const side = (me: Spot, them: Spot): 0 | 1 => (!couple ? (now.hand === "left" ? 0 : 1) : (them.x - me.x) * Math.cos(me.yaw) - (them.z - me.z) * Math.sin(me.yaw) > 0 ? 0 : 1);
      const sides = [side(p, q), side(q, p)] as const;
      const same = (j: Joined) => j.pair[0] === a && j.pair[1] === b && j.sides[0] === sides[0] && j.sides[1] === sides[1];
      const had = first === 0 ? [...before].find(same) : undefined;
      const keep = i === steps.length - 1 ? [...after].find(same) : undefined;
      if (had) before.delete(had);
      if (keep) after.delete(keep);
      hold(a, b, sides, !couple, had ? -Infinity : join, keep ? Infinity : release, had?.grip ?? keep?.grip);
    }
  } });
  // The rest they let go of as it starts, or take as it ends.
  // A Grand's first hand from a wave is the one they have, until they're round and stepping by.
  const first = danced.call.call === "right-and-left-grand" && inRightHands(from) ? step.pairs.map((p) => p.map((k) => DANCERS.indexOf(k)).sort((x, y) => x - y).join()) : [];
  for (const { pair: [a, b], sides, up, grip } of before) hold(a, b, sides, up, -Infinity, first.includes([a, b].join()) ? outOf(from) + 0.4 : 0, grip, first.includes([a, b].join()) ? UP : easy(beats));
  for (const { pair: [a, b], sides, up, grip } of after) hold(a, b, sides, up, beats, Infinity, grip, easy(beats));
  steps.forEach((now, i) => {
    if (now.figure === "courtesy-turn") {
      const [a0, b0] = [nth(at, i), nth(at, i + 1)];
      for (const pair of now.pairs) {
        const [a, b] = pair.map((k) => DANCERS.indexOf(k)).sort((x, y) => (x % 2) - (y % 2)) as [number, number];
        const free = Math.max(a0, ...nth(uses, a).filter((u) => u.side === 1).map((u) => u.to));
const arms = courtesyHold([nth(s.shapes, a), nth(s.shapes, b)], (beat) => [spot(a, beat), spot(b, beat)], a0 + 1, b0 - 0.8, free);
        if (arms === null) hold(a, b, [1, 0], false, Math.max(a0 + 1, free + UP), b0 - 0.8);
        else give(a, b, arms);
      }
      return;
    }
    // From a wave they have that hand already, and let go of it as they step by.
    if (now.figure !== "pull-by" || now.hand === "none" || (i === 0 && before.size > 0)) return;
    for (const pair of now.pairs) {
      const [a, b] = [DANCERS.indexOf(pair[0]), DANCERS.indexOf(pair[1])];
      const where = (beat: number): readonly [Spot, Spot] => [spot(a, beat), spot(b, beat)];
      const level = ways[a]?.levels?.[i] ?? levelOf(where, nth(at, i), nth(at, i + 1));
      const pull = pullBy([nth(s.shapes, a), nth(s.shapes, b)], now.hand, where, level, ARMS_FROM);
      const arm = (who: 0 | 1): readonly Use[] => [{ side: pull.side, from: pull.join - 1, to: pull.release + 1.1, dials: pullArm(pull, who, nth(s.shapes, who === 0 ? a : b)) }];
      give(a, b, [arm(0), arm(1)]);
      pulls.push({ who: [a, b], pull });
    }
  });
  return { beats, spot, uses, stars, pulls, open, short, active: all.map((d) => aside > 0 || steps.some((x) => moves(x, d))) };
}

/** When two who are walking at each other come level. */
function levelOf(where: (beat: number) => readonly [Spot, Spot], from: number, to: number): number {
  const [p, q] = where(from);
  const [x, z] = [q.x - p.x, q.z - p.z];
  let [a, b] = [from, to];
  for (let i = 0; i < 24; i++) { const m = (a + b) / 2; const [u, v] = where(m); if ((v.x - u.x) * x + (v.z - u.z) * z > 0) a = m; else b = m; }
  return (a + b) / 2;
}

const NAMES: Readonly<Record<SquareCall["call"], string>> = {
  "pass-thru": "Pass Thru", "star-thru": "Star Thru", "square-thru": "Square Thru", "right-and-left-thru": "Right and Left Thru", "california-twirl": "California Twirl",
  "partner-trade": "Partner Trade", dosado: "Dosado", "allemande-left": "Allemande Left", "right-and-left-grand": "Right and Left Grand", promenade: "Promenade Home",
  "ocean-wave": "Step to a Wave", "touch-a-quarter": "Touch a Quarter", "swing-thru": "Swing Thru", run: "Run", trade: "Trade", "bend-the-line": "Bend the Line", "wheel-and-deal": "Wheel and Deal", circulate: "Circulate",
  extend: "Extend", "double-pass-thru": "Double Pass Thru", "trade-by": "Trade By", zoom: "Zoom", "pass-the-ocean": "Pass the Ocean", "slide-thru": "Slide Thru",
  "pass-to-the-center": "Pass to the Center", "left-square-thru": "Left Square Thru", "left-swing-thru": "Left Swing Thru", "ferris-wheel": "Ferris Wheel", "couples-trade": "Couples Trade",
  "lead-right": "Lead Right", "lead-left": "Lead Left", "veer-left": "Veer Left", "veer-right": "Veer Right", "dive-thru": "Dive Thru", "box-the-gnat": "Box the Gnat",
  "half-sashay": "Half Sashay", rollaway: "Rollaway", "u-turn-back": "U-Turn Back",
};
export const callName = ({ call, count }: SquareCall): string => `${NAMES[call]}${call === "square-thru" || call === "left-square-thru" ? ` ${String(count ?? 4)}` : ""}`;
/** A call as the caller says it. */
/** In a line the outsides are the ends. */
const whose = ({ call, who }: SquareCall) => (call === "circulate" && who === "outsides" ? "ends" : who);
export const saying = (c: SquareCall): string => (c.who === "all" ? callName(c) : `${whose(c)[0]?.toUpperCase() ?? ""}${whose(c).slice(1)} ${callName(c)}`);

/** How long a call takes, from here (beats). */
export const beatsOf = (from: Placements, danced: Danced): number => lengthsOf(from, danced).reduce((a, b) => a + b, 0);
