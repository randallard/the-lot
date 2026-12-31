/**
 * 🧪 **A call, danced by these eight from wherever they are** (2026-12-28, exploratory): square-one says who does what with whom
 * and where it leaves them (its `square.ts`), and this walks the bodies through it and gives them their hands. Every path is
 * worked out directly, for any eight people, so any call can follow any other. Only a Star Thru's arms are solved, elsewhere.
 *
 * Everyone keeps to their own left to pass right shoulders, and their right to pass left. When a formation is too tight for the
 * people in it, everybody dancing opens out from the middle for the length of the call, just as far as they need to.
 */
import { dance, DANCERS, formationOf, meeting, slotOf, startOf, type CallPart, type CallStep, type Danced, type SquareCall, type SquareSet as Placements } from "square-one";
import type { CharacterBodyShape } from "../services/body-shapes";
import { armMetrics, gripHeight } from "./arm-pose";
import { armTurn, slidingUp, turnArm } from "./arm-turn";
import { goingWalk, HAND_IN_HAND, inCouples } from "./in-couples";
import { blendPoses, REVIEW2_SIZING, type PathSample } from "./baked-tracks";
import { figurePaths } from "./engine-paths";
import { armDials, hanging, placedArm } from "./greeting";
import { holding, inTwos, loneWalk, UP, twoWalk, type Middle } from "./in-twos";
import { courtesyHold } from "./courtesy";
import { asTheyAre, boxLift, boxWalk, lifted, strain, topOf, twirlWalk, type Lift } from "./under";
import { growBody } from "./accommodation";
import { foldWalk, inFolds } from "./folds";
import { LONG, longWalk } from "./long-calls";
import { cupWalk } from "./teacup";
import { inTrails, trailWalk } from "./trails";
import { fallenBack, fallsBack, THREE_STEPS } from "./fall-back";
import { evenly, flutterWalk, inRounds, roundWalk, starWalk } from "./rounds";
import { inStar, isInStar, starOut, wayOf } from "./in-star";
import { closeOf, joinedIn, standingHands, type Joined } from "./joined";
import { passingClearance } from "./passing";
import { pullArm, pullBy, type PullBy } from "./pull-by";
import { allStanding, halfOf, isOpposed, isThar, nth, onGrid, ringAngle, standing, tharOf, type Spot, type SquareSet } from "./square-set";
import { bodyOf, type Vec } from "./whole-move";

/** The calls there are paths and hands for: all of them, now. */
export const drawn = (_: SquareCall): boolean => true;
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
  /** How much taller than they are each of them is, while an arch needs it (m). */
  readonly grow: (dancer: number, beat: number) => number;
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
/** When they let go, in a turn that long: sooner in one that's quicker than an Allemande's eight. */
const releaseIn = (beats: number): number => Math.min(RELEASE, beats - 1.7);
/** Nobody's hands are together sooner than this, so that they come up after the call starts (beats). */
const ARMS_FROM = 0.6;
/** There's no hurry about a hand let go of as a call starts, or taken for the wait after it (beats). */
const EASY = 1.2;
/** In a short call the same arm may go from one hand to another, so one's down before the next comes up. */
const easy = (beats: number): number => Math.min(EASY, 0.4 * beats);
/** Out to the ring for a Grand. From a right-hand wave half of them have three quarters of the way round to go first, by the hand they have. */
const outOf = (from: Placements): number => { const f = formationOf(from); return f === "rlg-circle" ? 0 : 2; };
/** A promenade's, more than the chart's four a quarter: getting together, and turning in at home. */
const PROMENADE = { gather: 2, wheel: 2.5, more: 2 } as const;

/** How long they take to come round to each other out of two circles (beats). */
const MEETS = 1.5;
/** Out of two circles: everybody faces whoever they're passing, as on the Grand circle, and it's danced from there. */
function facingFrom(from: Placements, { call: { on: _, ...call } }: Pick<Danced, "call" | "steps">): { readonly at: Placements; readonly danced: Danced } | null {
  const at = meeting(from, call.call === "allemande-left");
  const danced = at && dance(at, call);
  return at && danced && { at, danced };
}
/** How long each step takes these dancers, which is near the engine's and near the chart's: from home there's a walk in first. */
export function lengthsOf(from: Placements, { call, steps }: Danced): readonly number[] {
  // Those already in the middle (`get-in.ts`) aren't in any formation.
  if (isOpposed(formationOf(from))) { const on = facingFrom(from, { call, steps }); return on === null ? [] : lengthsOf(on.at, on.danced).map((beats, i) => beats + (i === 0 ? MEETS : 0)); }
  const home = (call.who === "heads" || call.who === "sides") && formationOf(from) !== null;
  // In from home to the star, half round it, and out again.
  if (FLUTTERS.has(call.call) && home) return steps.map(({ from: a, to: b }, i) => (i === 0 ? 5 : b - a));
  return steps.map(({ figure, from: a, to: b }, i) => {
    // Up to each other, round, and away, a little longer each than they're charted at.
    if (THRUS.has(call.call)) return figure === "arm-turn" ? 6 : figure === "step-to-wave" ? (home ? 3 : 2) : figure === "wave-turn" ? 2.5 : 2;
    // The first hand's from a standstill; the rest go at the chart's pace.
    if (call.call === "eight-chain-thru") return i === 0 ? 3 : Math.max(b - a, 2.5);
    if (call.call === "dixie-style") return i === 0 ? 5 : 3;
    // An Allemande into it's a little quicker than one by itself, and then by one hand after another. Out of a thar they've further to go than it's charted for.
    if (inThar(from, call.call)) return figure === "slip" ? 4 : steps.length > 1 ? (figure === "pull-by" ? 3 : call.call === "wrong-way-thar" && i === steps.length - 1 ? 6 : i === 0 ? 6.5 : 3.5) : b - a + 1;
    if (call.call === "do-paso") return i === 0 ? 5 : 4.5;
    switch (figure) {
      case "pull-by": return call.call === "ladies-chain" ? (home ? 5 : 4) : i > 0 ? (GRANDS.has(call.call) && i === 3 ? 3 : 2) : GRANDS.has(call.call) ? 3 + outOf(from) : home ? 4 : 3;
      // From a wave they're a beat on already, and those outside have as far to go as ever: they take it in the first pass.
      case "pass": return call.call === "tag-the-line" ? b - a : call.call === "double-pass-thru" ? b - a + (steps.length === 2 && i === 0 ? 1 : 0) : AS_CHARTED.has(call.call) ? b - a : home ? 4 : 3;
      case "star-thru": return (home ? 2.5 : 1.5) + STAR + STAR_OUT;
      // Going on into a wave, there's no settling back from it.
      case "dosado": return home ? 8 : call.call === "dosado-to-a-wave" ? 5 : 6;
      case "promenade": return b - a + PROMENADE.more;
      // A quarter of the way round, and to turn to it as they set off.
      case "promenade-out": case "file": return b - a + (call.into === "walking" ? 1 : 0);
      case "backtrack": case "walk-on": return b - a + 1;
      case "let-by": case "star-promenade": case "grand-square": case "swing": case "sashay": case "step-in-and-out": return b - a;
      case "back-out": return 2;
      case "arm-turn": return call.call === "alamo-style" ? 6 : b - a;
      case "trade": case "courtesy-turn": case "step-to-wave": case "wave-turn": case "run": case "bend": case "circulate": case "extend":
      case "veer": case "lead": case "couples-trade": case "wheel-in": case "zoom": case "slide": case "turn-back": return b - a;
      // Facing the same way, they have each other to go by too.
      case "trade-over": return nth(steps, i).pairs.some(([x, y]) => from[x].facing === from[y].facing) ? 6 : b - a;
      case "dive": return 4;
      case "box": return home ? 6 : 5;
      case "star": return 6;
      // A square's four have further to come in, and the boys or the girls to go out again too.
      case "hand-star": case "file-inside": return b - a + (home ? 2 : call.who === "boys" || call.who === "girls" ? (inStar(from) ? 0 : 1) + (inStar(nth(steps, i).after) ? 0 : 1) : 0);
      case "sweep": return home ? 4 : 3;
      case "flutter": case "wheel-around": case "go": case "open-out": case "clover": case "separate": case "make-room": case "single-circle": case "ring": case "balance": case "up-and-back": return b - a;
      case "hinge": case "cast": case "orbit": case "couples-hinge": case "cast-couple": case "scoot": case "flip": case "fold": case "cross-run": case "recycle": case "face-in": return b - a;
      // A beat more than it's charted at, or they run: one end of the line goes to the far side of the other. From lines they go by each other out there, which takes one more.
      case "cross-fold": return b - a + (formationOf(from) === "lines-facing-out" ? 2 : 1);
      case "dodge": case "walk-around": case "slip": case "explode": return b - a;
      // A little longer than it's charted at: half round, and all the way for whoever leads.
      case "chase": return b - a + 1;
      case "loop": case "track": case "peel": case "cycle": case "round-outside": case "load": case "trade-ahead": case "coordinate": case "diamond": case "slide-trade": case "spin-star": case "half-circulate": case "gear": case "exchange": case "cup-star": case "cup-walk": return b - a;
      // Couples who face the same way go past each other as in a Half Sashay, which takes a little longer than it's charted at.
      case "spread": return b - a + (formationOf(from)?.includes("faced-line") === false && formationOf(from)?.includes("lines-") === true || formationOf(from) === "facing-lines" ? 1 : 0);
      case "step-in": return 3;
      case "circle": return b - a + (home ? 2 : 0);
      case "split": return 3;
      case "touch": return home ? 5 : 3;
      case "wheel": return call.call === "ferris-wheel" ? b - a : 5;
    }
  });
}

/** Round the ring by one hand after another, or without hands, or with the boys going the other way. */
export const GRANDS: ReadonlySet<SquareCall["call"]> = new Set<SquareCall["call"]>(["right-and-left-grand", "weave-the-ring", "wrong-way-grand"]);
const THRUS: ReadonlySet<SquareCall["call"]> = new Set<SquareCall["call"]>(["turn-thru", "left-turn-thru"]);
const FLUTTERS: ReadonlySet<SquareCall["call"]> = new Set<SquareCall["call"]>(["flutterwheel", "reverse-flutterwheel"]);
/** Whether two going from place to place, or fewer, is all there is in a call: it's worked out a step at a time (`twos`), and not as one walk.
 * Two boys or two girls trade in a line with others close beside them, so they go round each other as a Twirl does. */
const byTwos = ({ call: { call, who }, steps, formation }: Danced): boolean => steps.every((step) => partsOf(step).every(({ figure }) => inTwos(figure) || inCouples(figure) || inRounds(figure) || figure === "hand-star" || figure === "file-inside" || inFolds(figure) || inTrails(figure) || call === "peel-the-top" || call === "ping-pong-circulate" || figure === "dodge" || figure === "hinge" || figure === "cast" || figure === "cast-couple" || figure === "step-in" || figure === "back-out" || figure === "box" || (figure === "trade" && (call === "california-twirl" || (call === "trade" || (call === "partner-trade" && (who === "boys" || who === "girls" || (who === "centers" && formation.includes("lines"))))))) || figure === "go" || figure === "flutter"
  || (figure === "arm-turn" && FLUTTERS.has(call)) || (figure === "courtesy-turn" && call === "chain-down-the-line")));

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

/**
 * A Ladies Chain's times, as parts of the way across, and distances. The girls are `out` of each other's way soon enough and `back` in as late, with
 * `air` between them (m); the boys start over at `from` and take `over`; and the middle of each four `spreads`. They're what leaves the most room,
 * found by trying them on dancers of all sizes: lines have another four right beside them, so they aren't what suits a square or an Eight Chain Thru. With more air than this the girls can't keep hold.
 */
const CHAIN = { out: 2.27, back: 2.14, air: 0.05, from: 0.335, over: 0.42, spreads: 0.27, eased: 0.03 };
const CHAIN_IN_LINES: typeof CHAIN = { out: 2.88, back: 2.62, air: 0.016, from: 0.287, over: 0.46, spreads: 0.387, eased: 0.131 };

/** Passes, pulls, trades and dosados: from place to place, bowing out round whoever they pass. */
function straight(s: SquareSet, from: Placements, { call, steps }: Danced, { start, end, at, beats }: Stops, d: number): Way {
  /** Where they'd be going straight, and how far out of that they are to pass: opening out is for the first and not the second. */
  const legs: ((b: number) => { x: number; z: number; bow: { x: number; z: number } })[] = [];
  const NONE = { x: 0, z: 0 };
  const turns: { from: number; to: number; by: number }[] = [];
  let yaw = nth(start, d).yaw;
  const first = yaw;
  const turnTo = (to: number, a: number, b: number) => { const by = turn(yaw, to); if (Math.abs(by) > 1e-9) { turns.push({ from: a, to: b, by }); yaw += by; } };
  // In a Ladies Chain he moves over for her as she comes, so that they have half way round to go, and she comes in on his right.
  const turned = call.call === "ladies-chain" ? steps[1] : undefined;
  const chain = formationOf(from) === "facing-lines" ? CHAIN_IN_LINES : CHAIN;
  const chained = turned && partnerIn(turned, d);
  const waiting = turned === undefined || chained === undefined ? null : { ...(steps.length === 2 ? nth(end, chained) : onGrid(s, turned.after, chained)) };
  /** The middle of their four, which spreads a little to let the girls through. */
  const girls = chained === undefined ? undefined : nth(steps, 0).figure === "pull-by" ? nth(steps, 0).pairs.map((two) => two.map((k) => DANCERS.indexOf(k))).find((two) => two.includes(d) || two.includes(chained)) : undefined;
  const four = girls && { x: girls.reduce((n, k) => n + nth(start, k).x / 2, 0), z: girls.reduce((n, k) => n + nth(start, k).z / 2, 0) };
  steps.forEach((step, i) => {
    const [a, b] = [nth(at, i), nth(at, i + 1)];
    const here = i === 0 ? from : nth(steps, i - 1).after;
    const last = i === steps.length - 1;
    const ready = waiting && { ...waiting, yaw: waiting.yaw + Math.PI };
    const p = i === 0 ? nth(start, d) : i === 1 && ready !== null ? ready : onGrid(s, here, d);
    const q = last ? nth(end, d) : i === 0 && ready !== null ? ready : onGrid(s, step.after, d);
    const other = partnerIn(step, d);
    const { figure, hand: by } = partOf(step, d) ?? step;
    // Speeding up out of a standstill, slowing down into one, and nearly steady between.
    const pace = (t: number) => { const u = Math.min(1, Math.max(0, t)); const go = (v: number) => (3 * v * v - v ** 3) / 2; return i === 0 && last ? ease(u) : i === 0 ? go(u) : last ? 1 - go(1 - u) : mix(u, ease(u), 0.25); };
    if (other === undefined && figure === "explode") turnTo(q.yaw, a + 0.8, b);
    if (other === undefined) { legs.push((x) => { const t = (x - a) / (b - a); const u = ready !== null && i === 0 ? ease((t - chain.from) / chain.over) : pace(t); return { x: mix(p.x, q.x, u), z: mix(p.z, q.z, u), bow: NONE }; }); if (ready !== null && i === 0) turnTo(q.yaw, a + 0.3 * (b - a), b); return; }
    const o = i === 0 ? nth(start, other) : i === 1 && ready !== null ? (last ? nth(end, d) : onGrid(s, step.after, d)) : onGrid(s, here, other);
    if (figure === "star") {
      // In, half round by the right with the other three, and out.
      const [a0, a1] = [Math.atan2(p.x, p.z), Math.atan2(q.x, q.z)];
      const sweep = -((((a0 - a1) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI));
      const [r0, r1] = [Math.hypot(p.x, p.z), Math.hypot(q.x, q.z)];
      const tight = Math.max(...step.pairs.flat().map((k) => nth(nth(s.need, d), DANCERS.indexOf(k)))) / Math.SQRT2 + 0.05;
      const len = b - a;
      const go = (x: number) => { const u = (x - a) / len; const e = ease((u - 0.12) / 0.76); const angle = a0 + sweep * e; const r = mix(mix(r0, tight, ease(u / 0.34)), r1, ease((u - 0.66) / 0.34)); return { x: r * Math.sin(angle), z: r * Math.cos(angle) }; };
      legs.push((x) => ({ x: 0, z: 0, bow: go(x) }));
      turnTo(yaw - Math.PI, a + 0.12 * len, b - 0.12 * len);
      return;
    }
    if (figure === "dive") {
      // Those going under close up, and the two with the arch go by outside them.
      const [sin, cos] = [Math.sin(p.yaw), Math.cos(p.yaw)];
      const left = (v: { x: number; z: number }) => v.x * cos - v.z * sin;
      const mate = [...start.keys()].filter((k) => k !== d && Math.cos(nth(start, k).yaw - p.yaw) > 0.9).sort((m, n) => apart(nth(start, m), p) - apart(nth(start, n), p))[0] ?? d;
      const under = step.pairs.some(([k]) => k === nth(DANCERS, d));
      const [side, middle] = [Math.sign(left(p) - left(nth(start, mate))), (left(p) + left(nth(start, mate))) / 2];
      const four = [d, mate, other, partnerIn(step, mate) ?? other];
      const tight = Math.max(...four.flatMap((m) => four.filter((n) => n !== m).map((n) => nth(nth(s.need, m), n)))) + 0.04;
      const by = side * tight * (under ? 0.5 : 1.5);
      legs.push((x) => {
        const u = (x - a) / (b - a);
        const [g, w] = [pace(mix(u, ease(u), 0.5)), ease(3 * u) * ease(3 * (1 - u))];
        const base = middle * w;
        return { x: mix(p.x, q.x, g) * (1 - w * cos * cos) + mix(p.z, q.z, g) * w * cos * sin + base * cos, z: mix(p.z, q.z, g) * (1 - w * sin * sin) + mix(p.x, q.x, g) * w * cos * sin - base * sin, bow: { x: by * w * cos, z: -by * w * sin } };
      });
      return;
    }
    if (figure === "pull-by" && ready !== null) {
      // Across to each other's right hands in the middle, and on to where she's turned.
      const [sin, cos] = [Math.sin(p.yaw), Math.cos(p.yaw)];
      const left = (v: { x: number; z: number }) => v.x * cos - v.z * sin;
      const [across, by] = [(left(o) - left(p)) / 2, nth(nth(s.need, d), other) / 2 + chain.air];
      legs.push((x) => { const u = (x - a) / (b - a); const g = mix(u, ease(u), chain.eased); const out = ease(chain.out * u) * ease(chain.back * (1 - u)); const bow = by * out; return { x: mix(p.x, q.x, g) + across * out * cos, z: mix(p.z, q.z, g) - across * out * sin, bow: { x: bow * cos, z: -bow * sin } }; });
      return;
    }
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
    if (figure === "step-to-wave" || figure === "touch") {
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
    // A Dosado from a wave is a quarter of the way through, from where they'd have stepped up.
    const waved = figure === "dosado" && i === 0 && Math.abs(along(p) - along(o)) < 0.1;
    // Whoever's nearest beside them, on either side, gets a wide berth: they lean that way less, and the one they're passing leans more.
    const [beside, next] = DANCERS.flatMap((_, k) => {
      if (k === d || k === other) return [];
      const v = waved ? onGrid(s, step.after, k) : i === 0 ? nth(start, k) : onGrid(s, here, k);
      const me = waved ? onGrid(s, step.after, d) : p;
      return Math.abs(along(v) - along(me)) < 0.4 ? [left(v) - left(me)] : [];
    }).sort((x, y) => Math.abs(x) - Math.abs(y));
    // The centers of a line, with the ends standing by, have somebody as near on both sides, so neither side's the wider.
    const between = call.who !== "all" && beside !== undefined && next !== undefined && beside * next < 0 && Math.abs(Math.abs(beside) - Math.abs(next)) < 0.05;
    const mate = beside === undefined || between ? 0 : Math.sign(beside);
    const room = Math.max(passingClearance(nth(s.shapes, d), nth(s.shapes, other)), nth(nth(s.need, d), other) + 0.05);
    const aside = (side: 1 | -1) => side * room * (mate === 0 ? 0.5 : mate === side ? 0.25 : 0.75);
    const hand = by === "left" ? -1 : 1;
    // Where they come level: halfway between them, unless one has further to go than the other.
    const theirs = last ? nth(end, other) : onGrid(s, step.after, other);
    const closing = along(q) - along(p) - (along(theirs) - along(o));
    const middle = (along(p) + along(o)) / 2;
    const level = waved ? (along(onGrid(s, step.after, d)) + along(onGrid(s, step.after, other))) / 2
      : figure !== "pass" || Math.abs(closing) < 0.1 ? middle : along(p) + ((along(q) - along(p)) * (along(o) - along(p))) / closing;
    const put = (f: number, l: number) => ({ x: f * sin + l * cos, z: f * cos - l * sin });
    if (figure === "dosado") {
      // In to each other if they came from home, then right shoulders, back to back, and backing up past left.
      const around = Math.min(6, b - a);
      const come = b - a - around;
      // Right shoulders first, unless it's a Left Dosado.
      const [first, then] = call.way === "left" ? [-1, 1] as const : [1, -1] as const;
      const [f0, l0] = [along(onGrid(s, step.after, d)), left(onGrid(s, step.after, d))];
      legs.push((x) => {
        const u = come === 0 ? 1 : ease((x - a) / come);
        const phase = 2 * Math.PI * mix((x - a - come) / around, ease((x - a - come) / around), 0.6);
        if (x - a < come) return { ...put(mix(along(p), f0, u), mix(left(p), l0, u)), bow: NONE };
        const settle = last ? ease((x - b + 1) / 1) : 0;
        if (waved) {
          // Right shoulders already, a quarter of the way through it, and backing up to where they'd have come from.
          const round = (v: number): { x: number; z: number; bow: { x: number; z: number } } => ({ ...put(f0 + (level - f0) * (1 - Math.cos(v)), l0), bow: put(0, (v < Math.PI ? aside(first) : -aside(then)) * Math.sin(v)) });
          const t = (x - a) / (b - a);
          const [now, from0, fade] = [round(Math.PI * (0.5 + 1.5 * mix(t, ease(t), 0.6))), round(Math.PI / 2), 1 - ease((x - a) / 1.5)];
          return { x: mix(now.x, q.x, settle) + (p.x - from0.x - from0.bow.x) * fade, z: mix(now.z, q.z, settle) + (p.z - from0.z - from0.bow.z) * fade, bow: now.bow };
        }
        const base = come === 0 ? { f: along(p), l: left(p) } : { f: f0, l: l0 };
        const now = put(base.f + (level - base.f) * (1 - Math.cos(phase)), base.l);
        return { x: mix(now.x, q.x, settle), z: mix(now.z, q.z, settle), bow: put(0, (phase < Math.PI ? aside(first) : -aside(then)) * Math.sin(phase)) };
      });
      return;
    }
    if (i === 0 && Math.abs(along(p) - along(o)) < 0.1) {
      // Side by side already, as in a wave: they just step past each other, and in behind.
      legs.push((x) => { const u = pace((x - a) / (b - a)); return { ...put(mix(along(p), along(q), u), mix(left(p), left(q), ease((u - 0.3) / 0.7))), bow: NONE }; });
      turnTo(q.yaw, last ? b - 1 : b - 0.5, last ? b : b + 0.5);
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
  const opens = turnsAt < 0 ? opened : (beat: number, _: number, by: number) => 1 + by * ease(beat / Math.max(1, 0.8 * nth(at, turnsAt))) * ease((nth(at, turnsAt + 1) - beat) / 2);
  return {
    walk: (beat, open, aside) => {
      const b = Math.min(beats, Math.max(0, beat));
      const i = at.slice(1, -1).filter((t) => t <= b).length;
      const on = nth(legs, i)(b);
      const spread = four === undefined ? 0 : (call.who === "all" ? chain.spreads : 0.35) * ease(b) * ease((nth(at, 1) + 1 - b) / 2);
      const p = four === undefined ? on : { ...on, x: on.x + (on.x - four.x) * spread, z: on.z + (on.z - four.z) * spread };
      const k = opens(b, beats, dances ? open : aside);
      return { x: p.x * k + p.bow.x, z: p.z * k + p.bow.z, yaw: first + turns.reduce((y, t) => y + t.by * ease((b - t.from) / (t.to - t.from)), 0) };
    },
  };
}

const apart = (p: { x: number; z: number }, q: { x: number; z: number }): number => Math.hypot(p.x - q.x, p.z - q.z);
/** Who's in a line or wave of four with this dancer, them included: of two side by side, or two end to end. */
function lineOf(at: Placements, d: number): readonly number[] {
  const all = DANCERS.map((k) => at[k]);
  const tidal = all.some((p) => Math.max(Math.abs(p.x), Math.abs(p.y)) === 7);
  const inX = tidal ? all.every((p) => p.y === 0) : all.some((p) => Math.abs(p.x) === 3);
  const which = (p: { readonly x: number; readonly y: number }) => Math.sign(inX === tidal ? p.x : p.y);
  return [...all.keys()].filter((k) => which(nth(all, k)) === which(nth(all, d)));
}
/** Everything in twos: from place to place in each step, the two of them round their own middle, which is what opens out. */
function twos(s: SquareSet, { call, steps }: Danced, { start, end, at, beats }: Stops, d: number, was: Placements): Way {
  const stops: (readonly Spot[])[] = [];
  steps.forEach((step, i) => {
    const [before, stood] = [i === 0 ? was : nth(steps, i - 1).after, i === 0 ? start : nth(stops, i - 1)];
    // In between formations, anybody who hasn't gone anywhere is where they were.
    const still = (k: number) => { const [p, q] = [before[nth(DANCERS, k)], step.after[nth(DANCERS, k)]]; return p.x === q.x && p.y === q.y && p.facing === q.facing; };
    stops.push(i === steps.length - 1 ? end : formationOf(step.after) === null ? DANCERS.map((_, k) => (still(k) ? nth(stood, k) : standing(s, step.after, formationOf(was) ?? "squared-set", k))) : allStanding(s, step.after));
  });
  const legs = steps.map((step, i): ((b: number) => Middle) => {
    const [a, b] = [nth(at, i), nth(at, i + 1)];
    const [from, to] = [i === 0 ? start : nth(stops, i - 1), nth(stops, i)];
    const other = partnerIn(step, d);
    const [p, q] = [nth(from, d), nth(to, d)];
    const { figure, hand, pairs } = partOf(step, d) ?? { ...step, pairs: [] };
    const first = pairs.some(([k]) => k === nth(DANCERS, d));
    const about = other === undefined ? 0 : closeOf(s, d, other);
    const passing = (k: number) => Math.max(passingClearance(nth(s.shapes, d), nth(s.shapes, k)), nth(nth(s.need, d), k) + 0.06);
    const wide = Math.max(...DANCERS.map((_, k) => (k === d ? 0 : passing(k))));
    /** The four they dance it with: the two in front of them, or across from them, and the one beside. */
    const four = (() => {
      const mate = other !== undefined && !FLUTTERS.has(call.call) ? other : [...from.keys()].filter((k) => k !== d && Math.cos(nth(from, k).yaw - p.yaw) > 0.9).sort((m, n) => apart(nth(from, m), p) - apart(nth(from, n), p))[0] ?? d;
      const m = { x: (p.x + nth(from, mate).x) / 2, z: (p.z + nth(from, mate).z) / 2 };
      const ahead = { x: m.x + 0.6 * Math.sin(p.yaw), z: m.z + 0.6 * Math.cos(p.yaw) };
      const facing = [...from.keys()].filter((k) => k !== d && k !== mate && Math.cos(nth(from, k).yaw - p.yaw) < -0.9 && (nth(from, k).x - m.x) * Math.sin(p.yaw) + (nth(from, k).z - m.z) * Math.cos(p.yaw) > 0).sort((x, y) => apart(nth(from, x), ahead) - apart(nth(from, y), ahead)).slice(0, 2);
      return [d, mate, ...facing];
    })();
    const middleOf = (spots: readonly Spot[]) => ({ x: four.reduce((n, k) => n + nth(spots, k).x, 0) / four.length, z: four.reduce((n, k) => n + nth(spots, k).z, 0) / four.length });
    if ((figure === "arm-turn" || figure === "flutter") && moves(nth(steps, 1), d)) {
      // Both steps are one turn, so it's worked out over the two of them.
      const pair = nth(nth(steps, 1).pairs, nth(steps, 1).pairs.findIndex((two) => two.includes(nth(DANCERS, d)))).map((k) => DANCERS.indexOf(k)) as [number, number] /* cast: a pair has two (ADR-0071) */;
      const [mine, theirs] = pair;
      const facing = partnerIn(nth(steps, 0), mine) ?? mine;
      const [begin, finish] = [start, nth(stops, 1)];
      const inFour = [mine, theirs, facing, ...nth(steps, 1).pairs.filter(([k]) => DANCERS.indexOf(k) === facing).map(([, k]) => DANCERS.indexOf(k))];
      const center = (spots: readonly Spot[]) => ({ x: inFour.reduce((n, k) => n + nth(spots, k).x, 0) / inFour.length, z: inFour.reduce((n, k) => n + nth(spots, k).z, 0) / inFour.length });
      const walk = flutterWalk(d === mine ? "lead" : "other", { lead: [nth(begin, mine), nth(finish, mine)], other: [nth(begin, theirs), nth(finish, theirs)], middle: [center(begin), center(finish)], hand: nth(steps, 0).hand, arm: closeOf(s, mine, facing) / 2, out: closeOf(s, mine, theirs) });
      return (x) => walk(Math.min(1, Math.max(0, x / nth(at, 2))));
    }
    if (figure === "box" && other !== undefined) {
      // Room for an arm up between their heads, too: a small one can stand in under a big one's, and her arm can't.
      const [mine, theirs] = [bodyOf(nth(s.shapes, d)), bodyOf(nth(s.shapes, other))];
      const across = Math.max(passing(other), mine.head.r + theirs.head.r + 2 * Math.max(mine.forearmR, theirs.forearmR) + 0.08);
      const walk = boxWalk([p, q], [nth(from, other), nth(to, other)], d % 2 === 1, across, Math.max(s.near, (across + Math.max(...s.need.flatMap((row, m) => row.filter((_, n) => n !== m)))) / 2 + 0.03));
      return (x) => walk(Math.min(1, Math.max(0, (x - a) / (b - a))));
    }
    if (figure === "trade" && other !== undefined) {
      // Whichever way there's more room: another couple may be close in front of them, or behind.
      const gap = (way: 1 | -1) => Math.min(3, ...[...from.keys()].flatMap((k) => { const v = nth(from, k); const [f, l] = [(v.x - p.x) * Math.sin(p.yaw) + (v.z - p.z) * Math.cos(p.yaw), (v.x - p.x) * Math.cos(p.yaw) - (v.z - p.z) * Math.sin(p.yaw)]; return f * way > 0.5 && Math.abs(l) < 2.5 * s.near ? [f * way] : []; }));
      const walk = twirlWalk([p, q], [nth(from, other), nth(to, other)], (nth(from, other).x - p.x) * Math.cos(p.yaw) - (nth(from, other).z - p.z) * Math.sin(p.yaw) > 0, passing(other) + 0.1, Math.min(0.7, gap(1) / (gap(1) + gap(-1))));
      return (x) => walk(Math.min(1, Math.max(0, (x - a) / (b - a))));
    }
    if (inTrails(figure) && moves(step, d)) { const walk = trailWalk(figure, { from: p, to: q, first, hand, near: s.near, home: s.home, room: wide, arm: about / 2, most: Math.max(...s.need.flat()), opposite: other !== undefined && Math.cos(nth(from, other).yaw - p.yaw) < 0, mate: other === undefined ? null : { from: nth(from, other), to: nth(to, other) } }); // The centers of a diamond pass the points on their way in, and that's only half of what the points do.
      const soon = figure === "diamond" && call.call === "cut-the-diamond" ? 1.7 : 1;
      return (x) => walk(Math.min(1, Math.max(0, (soon * (x - a)) / (b - a)))); }
    if (inFolds(figure) && moves(step, d)) {
      // What they go round: whoever they meet, or their own line of four.
      const line = lineOf(i === 0 ? was : nth(steps, i - 1).after, d);
      const round = figure === "scoot" && other !== undefined ? [d, other] : line;
      const mean = (spots: readonly Spot[]) => ({ x: round.reduce((n, k) => n + nth(spots, k).x / round.length, 0), z: round.reduce((n, k) => n + nth(spots, k).z / round.length, 0) });
      const walk = foldWalk(figure, {
        from: p, to: q, first, hand, middle: [mean(from), mean(to)], near: s.near, room: wide, lane: Math.max(...s.need.flat()) + 0.06, alike: line.every((k) => Math.cos(nth(from, k).yaw - p.yaw) > 0.9), busy: pairs.length === 4, arm: other === undefined ? s.near : closeOf(s, d, other) / 2,
        other: other === undefined || figure === "scoot" ? null : nth(from, other), inward: p.x * Math.sin(p.yaw) + p.z * Math.cos(p.yaw) < 0,
        meets: line.some((k) => k !== d && Math.cos(nth(from, k).yaw - p.yaw) > 0.9 && pairs.some(([a, b]) => a === nth(DANCERS, k) || (figure === "trade-over" && b === nth(DANCERS, k)))),
      });
      return (x) => walk(Math.min(1, Math.max(0, (x - a) / (b - a))));
    }
    if ((figure === "hand-star" || figure === "file-inside") && other !== undefined) {
      // Their own star's the two across from each other, and the two whose middle's nearest.
      const mid = (two: readonly number[]) => ({ x: two.reduce((n, k) => n + nth(from, k).x / 2, 0), z: two.reduce((n, k) => n + nth(from, k).z / 2, 0) });
      const mine = mid([d, other]);
      const them = pairs.filter((two) => !two.includes(nth(DANCERS, d))).map((two) => two.map((k) => DANCERS.indexOf(k))).sort((x, y) => apart(mid(x), mine) - apart(mid(y), mine))[0] ?? [];
      const star = [d, other, ...them];
      const center = (spots: readonly Spot[]) => ({ x: star.reduce((n, k) => n + nth(spots, k).x / star.length, 0), z: star.reduce((n, k) => n + nth(spots, k).z / star.length, 0) });
      const tight = Math.max(...star.flatMap((k) => star.filter((m) => m !== k).map((m) => nth(nth(s.need, k), m)))) / Math.SQRT2 + 0.05;
      const walk = starWalk({ from: p, to: q, middle: [center(from), center(to)], hand: hand === "left" || figure === "file-inside" ? "left" : "right", quarters: call.count ?? 4, tight, enter: STAR_IN / (b - a), spread: [nth(evenly(star.map((k) => nth(from, k)), center(from)), 0), nth(evenly(star.map((k) => nth(to, k)), center(to)), 0)] });
      return (x) => walk(Math.min(1, Math.max(0, (x - a) / (b - a))));
    }
    if (inRounds(figure) && moves(step, d) || figure === "courtesy-turn" || figure === "cast-couple") {
      const walk = roundWalk(figure === "courtesy-turn" || figure === "cast-couple" ? "wheel-around" : inRounds(figure) ? figure : "sweep", {
        from: p, to: q, mate: other === undefined ? null : { from: nth(from, other), to: nth(to, other) }, first, call, middle: [middleOf(from), middleOf(to)], ...(call.call === "circle-left" || call.call === "circle-right" ? { quarters: call.count ?? 4 } : {}),
        // Away from the middle of the line they're in.
        hand: figure === "cast-couple" ? (p.x * Math.cos(p.yaw) - p.z * Math.sin(p.yaw) > 0 ? "left" : "right") : hand,
        near: s.near, home: s.home, close: about, room: figure === "split" && other !== undefined ? passing(other) : wide,
      });
      return (x) => walk(Math.min(1, Math.max(0, (x - a) / (b - a))));
    }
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
    if (figure === "extend" && call.call === "ping-pong-circulate") {
      // Out of the wave and in to it at once: the wave's spread is what makes room, so whoever's coming out closes up only once they're by, and whoever's going in spreads out first.
      const [sin, cos] = [Math.sin(p.yaw), Math.cos(p.yaw)];
      const own = (v: Spot) => ({ on: v.x * sin + v.z * cos, left: v.x * cos - v.z * sin });
      const [m, n] = [own(p), own(q)];
      const out = Math.abs(m.on) < 0.1;
      return (x) => { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); const [on, left] = [mix(m.on, n.on, mix(u, ease(u), 0.6)), mix(m.left, n.left, ease(out ? (u - 0.5) / 0.5 : u / 0.5))]; return { x: on * sin + left * cos, z: on * cos - left * sin, dx: 0, dz: 0, yaw: p.yaw }; };
    }
    // In an Extend everybody goes straight ahead to their place, and only then has somebody by the hand.
    if (figure === "extend" || moves(step, d) && other === undefined) { const walk = loneWalk(p, q); return (x) => walk(Math.min(1, Math.max(0, (x - a) / (b - a)))); }
    const byHand = figure === "hinge" || figure === "cast";
    if (other === undefined || !(inTwos(figure) || figure === "go" || byHand)) return (x) => ({ ...between(p, { ...q, yaw: near(q.yaw, p.yaw) }, ease((x - a) / (b - a))), dx: 0, dz: 0 });
    // The first of the pair is the one who runs.
    const who = first ? 0 : 1;
    const [one, two] = who === 0 ? [d, other] : [other, d];
    const room = Math.max(passingClearance(nth(s.shapes, d), nth(s.shapes, other)), nth(nth(s.need, d), other) + 0.06);
    const close = closeOf(s, d, other);
    const walk = twoWalk(figure === "go" ? "circulate" : byHand ? "wave-turn" : figure, hand, [nth(from, one), nth(from, two)], [nth(to, one), nth(to, two)], close, room);
    return (x) => walk(who, Math.min(1, Math.max(0, (x - a) / (b - a))));
  });
  const dances = steps.some((step) => moves(step, d));
  // Changing places in a couple, or half round as one, takes the room halfway through, so they've time to make it.
  const joined = steps.length > 1 && steps.some((step) => partsOf(step).some(({ figure }) => inRounds(figure) || figure === "flutter" || figure === "courtesy-turn" || figure === "box"));
  const goesOver = steps.some((step) => step.figure === "trade-over");
  const yaw0 = nth(start, d).yaw;
  // Two who face the same way go by each other near the start and again near the end, so the room has to be there sooner.
  const crowded = steps.some((step) => step.figure === "trade-over" && step.pairs.length < 4 && step.pairs.some(([a, b]) => was[a].facing === was[b].facing));
  const over = steps.some((step) => step.figure === "slide" || (step.figure === "trade-over" && !crowded) || step.figure === "couples-trade" || step.figure === "cross-fold" || step.figure === "trade" || step.figure === "wheel-around") ? beats / 2 : joined ? 2 : crowded ? (formationOf(was)?.includes("waves") === true ? 1.87 : 2.3) : 1;
  return {
    walk: (beat, open, aside) => {
      const b = Math.min(beats, Math.max(0, beat));
      const i = at.slice(1, -1).filter((t) => t <= b).length;
      const m = nth(legs, i)(b);
      // From one step to the next it's the whole place that's opened out, so that everybody's is the same.
      const w = joined && !steps.some(({ figure }) => figure === "flutter") ? (i > 0 ? ease(1.5 * (b - nth(at, i))) : 1) * (i < steps.length - 1 ? ease(1.5 * (nth(at, i + 1) - b)) : 1) : 1;
      const k = opened(b, beats, dances ? open : aside, over);
      const now = { x: (m.x + m.dx * (1 - w)) * k + m.dx * w, z: (m.z + m.dz * (1 - w)) * k + m.dz * w, yaw: m.yaw };
      if (!goesOver) return now;
      // Going over somebody takes room in front of the line, and hardly any along it: a line that spread too would go off the side of a phone.
      const spread = 0.9 * (k - 1) * ((m.x + m.dx * (1 - w)) * Math.cos(yaw0) - (m.z + m.dz * (1 - w)) * Math.sin(yaw0));
      return { ...now, x: now.x - spread * Math.cos(yaw0), z: now.z + spread * Math.sin(yaw0) };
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

/** On to the ring as they go, facing the middle, and round it at one steady walk. */
function ringed(s: SquareSet, { call: { call, count = 4 }, after }: Danced, { start, beats }: Stops, d: number): Way {
  const p = nth(start, d);
  const long = ((call === "circle-left" ? -1 : 1) * count * Math.PI) / 2;
  const last = ringAngle(slotOf(after[nth(DANCERS, d)]) ?? 0);
  const [a0, r0] = [near(Math.atan2(p.x, p.z), last - long), Math.hypot(p.x, p.z)];
  // Up to speed in a beat, and down again.
  const v = 1 / (beats - 1);
  const gone = (b: number) => (b < 1 ? (v * b * b) / 2 : b > beats - 1 ? 1 - (v * (beats - b) ** 2) / 2 : v * (b - 0.5));
  return { walk: (beat, open) => {
    const b = Math.min(beats, Math.max(0, beat));
    const on = ease(b / RINGED);
    const angle = mix(a0, last - long, on) + long * gone(b);
    const r = mix(r0, s.ring, on) * opened(b, beats, open);
    return { x: r * Math.sin(angle), z: r * Math.cos(angle), yaw: angle + Math.PI + (near(p.yaw, a0 + Math.PI) - a0 - Math.PI) * (1 - on) };
  } };
}
/** How far out of the ring those going by behind go (m). */
const OUT_ROUND = 0.4;
/** Ladies In, Men Sashay: four of them up into the middle and back, and the others by behind them on the ring, each to the far side of one. */
function sashayed(s: SquareSet, { call: { way }, steps }: Danced, { start, end, beats }: Stops, d: number): Way {
  const [p, q] = [nth(start, d), nth(end, d)];
  const goes = nth(steps, 0).alone?.includes(nth(DANCERS, d)) === true;
  const widest = Math.max(...s.need.flat()) + 0.06;
  const a0 = Math.atan2(p.x, p.z);
  const sweep = goes ? (way === "right" ? 1 : -1) * (Math.PI / 2) : 0;
  return { walk: (beat) => {
    const u = Math.min(1, Math.max(0, beat / beats));
    // In before anybody's behind them, by enough for the widest of them to go by, and out once they have.
    const by = goes ? OUT_ROUND * ease(u / 0.3) * ease((1 - u) / 0.3) : -Math.max(0.5, widest - OUT_ROUND) * ease(u / 0.3) * ease((1 - u) / 0.3);
    const angle = a0 + sweep * ease((u - 0.08) / 0.84);
    const r = mix(Math.hypot(p.x, p.z), Math.hypot(q.x, q.z), u) + by;
    return { x: r * Math.sin(angle), z: r * Math.cos(angle), yaw: angle + Math.PI };
  } };
}
/** Allemande Left in the Alamo Style: in to each other, round by the left hand, and up into the ring without letting go. */
function alamo(s: SquareSet, [a, b]: readonly [number, number], { start, end, beats }: Stops, had: boolean, mine: number): Walk {
  const [[a0, b0], [a1, b1]] = [[nth(start, a), nth(start, b)], [nth(end, a), nth(end, b)]] as const;
  const rel = (p: Spot, q: Spot) => ({ angle: Math.atan2(p.x - q.x, p.z - q.z), far: Math.hypot(p.x - q.x, p.z - q.z) });
  const [r0, r1] = [rel(a0, b0), rel(a1, b1)];
  let to = r1.angle;
  while (to < r0.angle + (had ? 0.9 : 0.8) * Math.PI) to += 2 * Math.PI;
  const [close, me] = [closeOf(s, a, b), mine === a];
  const [p, q] = me ? [a0, a1] : [b0, b1];
  // They turn to each other the short way, and to the right again to have the left arm in.
  const first = r0.angle + (me ? 0 : Math.PI);
  const ready = p.yaw + turn(p.yaw, first + Math.PI) - Math.PI / 2;
  return (beat, open) => {
    const u = Math.min(1, Math.max(0, beat / beats));
    const angle = mix(r0.angle, to, mix(u, ease(u), 0.5)) + (me ? 0 : Math.PI);
    const m = ease(1.6 * u);
    const off = 1 + open * ease(2.5 * u) * ease(2.5 * (1 - u));
    const half = mix(mix(r0.far, close, ease(2.5 * u)), r1.far, ease(2.5 * u - 1.5)) / 2;
    const turned = mix(p.yaw, ready, ease(3 * u)) + angle - first;
    return {
      x: mix((a0.x + b0.x) / 2, ((a1.x + b1.x) / 2) * off, m) + half * Math.sin(angle), z: mix((a0.z + b0.z) / 2, ((a1.z + b1.z) / 2) * off, m) + half * Math.cos(angle),
      yaw: mix(turned, near(q.yaw, turned), ease(2.5 * u - 1.5)),
    };
  };
}
/**
 * Forward and Back: up in three beats, a touch, and back in three. Facing lines wait three steps back (`fall-back.ts`), so there it starts and ends there, and nose to nose is as far as
 * they come. Anybody else comes up as far as there's room for, three steps at most.
 */
function upAndBack(s: SquareSet, from: Placements, { call: { who } }: Danced, { start, beats }: Stops): readonly Way[] {
  const lines = fallsBack(from);
  const goes = DANCERS.map((k) => who === "all" || (Math.abs(from[k].y) === 3) === (who === "heads"));
  const up = (d: number, by: number): Spot => { const p = nth(start, d); return nth(goes, d) ? { x: p.x + by * Math.sin(p.yaw), z: p.z + by * Math.cos(p.yaw), yaw: p.yaw } : p; };
  const fits = (by: number) => start.every((p, i) => start.every((q, j) => j <= i || apart(up(i, by), up(j, by)) >= Math.min(apart(p, q), nth(nth(s.need, i), j) + 0.03) - 1e-6));
  let far = 0;
  if (!lines) while (far < THREE_STEPS && fits(far + 0.02)) far += 0.02;
  return start.map((p, d) => ({ walk: (beat) => {
    const b = Math.min(beats, Math.max(0, beat));
    const near = ease(b / 3) * ease((7 - b) / 3);
    return lines ? fallenBack(p, 1 - near) : up(d, far * near);
  } }));
}
/**
 * Everybody who's called round the set together, side by side in couples or one behind another, whichever way round, facing the way they go: they turn to it as they start, and in
 * again at the end. Whoever isn't called comes in out of their way, and steps back once they're all by; or stays, if somebody's to end up behind them.
 */
function roundTogether(s: SquareSet, from: Placements, danced: Danced, stops: Stops): readonly Way[] {
  // Those who've stayed in their star go on round it, and come together with the others as they get to them.
  const star = inStar(from);
  if (star !== null) {
    const home = starOut(from, star);
    const round = wayOf(star);
    const long = round * ((nth(danced.steps, 0).to - 4) / 3) * (Math.PI / 2);
    return roundTogether(s, home, danced, { ...stops, start: allStanding(s, home) }).map((way, d): Way => {
      if (!isInStar(d, star)) {
        // They've been standing a step off from where they'd be with whoever it turns out to be.
        const [is, was] = [nth(stops.start, d), nth(allStanding(s, home), d)];
        return { walk: (beat, open, aside) => { const q = way.walk(beat, open, aside); const left = 1 - ease(beat / 2); return { ...q, x: q.x + (is.x - was.x) * left, z: q.z + (is.z - was.z) * left }; } };
      }
      const p = nth(stops.start, d);
      const [a0, r] = [Math.atan2(p.x, p.z), Math.hypot(p.x, p.z)];
      return { walk: (beat, open, aside) => {
        const q = way.walk(beat, open, aside);
        const u = ease(beat / 3);
        const angle = a0 + (long * Math.max(0, beat - 0.3)) / stops.beats;
        const yaw = angle + (round * Math.PI) / 2;
        return { x: mix(r * Math.sin(angle), q.x, u), z: mix(r * Math.cos(angle), q.z, u), yaw: mix(yaw, near(q.yaw, yaw), u) };
      } };
    });
  }
  const { call: { count = 4 }, steps } = danced;
  const { start, end, beats } = stops;
  const step = nth(steps, 0);
  const grand = formationOf(from) === "rlg-circle";
  const starred = step.figure === "star-promenade";
  const groups = step.pairs.length > 0 ? step.pairs.map((two) => two.map((k) => DANCERS.indexOf(k))) : DANCERS.map((_, d) => [d]);
  // The girls' star goes the wrong way round, by the right.
  const way = ((step.figure === "promenade-out" || step.figure === "file") && step.hand === "left") || (starred && step.hand === "right") ? -1 : 1;
  const long = (way * (starred ? (step.to - 4) / 3 : step.to / 4) * Math.PI) / 2;
  const [turn1, turn2] = [1.1, 1.3];
  // Those in the star as near each other as any star has them; or in single file, everybody on the ring.
  const four = groups.map((g) => nth(g, starred && way === -1 ? 1 : 0));
  const inner = Math.max(...four.flatMap((k) => four.filter((m) => m !== k).map((m) => nth(nth(s.need, k), m)))) / Math.SQRT2 + 0.05;
  // Up to speed in a beat, and down again, turning in as they come to a stop.
  const v = 1 / (beats - 1);
  // Told to keep walking, they don't slow down.
  const on = danced.call.into === "walking";
  const gone = (b: number) => (on ? (b < 1 ? (b * b) / 2 : b - 0.5) / (beats - 0.5) : b < 1 ? (v * b * b) / 2 : b > beats - 1 ? 1 - (v * (beats - b) ** 2) / 2 : v * (b - 0.5));
  return start.map((p, d): Way => {
    const mine = groups.find((x) => x.includes(d));
    const q = nth(end, d);
    if (mine === undefined) {
      // As near the middle as couples face each other, whichever side they're on.
      const far = Math.hypot(p.x * Math.sin(p.yaw), p.z * Math.cos(p.yaw));
      const up = (by: number): Spot => ({ x: p.x + by * Math.sin(p.yaw), z: p.z + by * Math.cos(p.yaw), yaw: p.yaw });
      if (count % 2 === 1) return { walk: (beat) => { const u = ease(beat / 1.8); return { x: mix(p.x, q.x, u), z: mix(p.z, q.z, u), yaw: p.yaw }; } };
      return { walk: (beat) => up((far - s.near) * ease(beat / 2.4) * ease((beats - beat) / 2.4)) };
    }
    const middle = (spots: readonly Spot[]) => ({ x: mine.reduce((n, k) => n + nth(spots, k).x / mine.length, 0), z: mine.reduce((n, k) => n + nth(spots, k).z / mine.length, 0) });
    const [m0, m1] = [middle(start), middle(end)];
    const [half0, half1] = [Math.hypot(p.x - m0.x, p.z - m0.z), Math.hypot(q.x - m1.x, q.z - m1.z)];
    const side = d === mine[0] ? 1 : -1;
    const a0 = Math.atan2(m0.x, m0.z);
    // As far as they're told, and whatever it takes to end where they should, if they weren't evenly round it.
    const sweep = near(Math.atan2(m1.x, m1.z), a0 + long) - a0;
    const [r0, r1] = [Math.hypot(m0.x, m0.z), Math.hypot(m1.x, m1.z)];
    const along = (way * Math.PI) / 2;
    // Off the Grand circle she's facing the other way, and turns in beside him.
    const [off0, off1] = [grand ? 0 : turn(a0 + along, p.yaw), turn(a0 + sweep + along, q.yaw)];
    // One behind another they're evenly round it, and partners start side by side.
    const evenly = (at: Placements, a: number) => (mine.length === 1 ? turn(a, ringAngle(slotOf(at[nth(DANCERS, d)]) ?? 0)) : 0);
    const [fan0, fan1] = [evenly(from, a0), evenly(step.after, a0 + sweep)];
    const round = (beat: number): Spot => {
      const b = Math.min(beats, Math.max(0, beat));
      const g = gone(b);
      const angle = a0 + sweep * g + fan0 * ease(b / 1.6) * (1 - g) + fan1 * ease((beats - b) / 1.6) * g;
      const yaw = angle + along + off0 * (1 - ease(b / turn1)) + off1 * ease((b - beats + turn2) / turn2);
      const half = mix(half0, half1, ease((b - beats + 2) / 2));
      const out = mix(r0, r1, b / beats);
      const r = starred ? mix(out, inner + half, ease(b / 1.8) * ease((beats - b) / 2.4)) : mine.length === 1 ? mix(out, s.ring, ease(b / 1.8) * ease((beats - b) / 1.8)) : out;
      return { x: r * Math.sin(angle) + side * half * Math.cos(yaw), z: r * Math.cos(angle) - side * half * Math.sin(yaw), yaw };
    };
    return { walk: grand ? chained([{ at: 0, walk: () => p }, { at: CHANGES, walk: round }], beats) : round };
  });
}
/** From one place on a circle to another further round it, and nearer the middle or further out: how far round it is, the short way. */
const roundTo = ([p, q]: readonly [Spot, Spot]) => { const [a, b] = [Math.atan2(p.x, p.z), Math.atan2(q.x, q.z)]; return { a, by: turn(a, b), r0: Math.hypot(p.x, p.z), r1: Math.hypot(q.x, q.z) }; };
/** Chase Right: the two couples who are back to back half round the middle of the four of them, clockwise, whoever's leading each turning back to her right to do it. */
function chased(s: SquareSet, { steps }: Danced, { start, end, beats }: Stops, d: number): Way {
  const step = nth(steps, 0);
  const leads = step.pairs.some(([k]) => k === nth(DANCERS, d));
  const [p, q] = [nth(start, d), nth(end, d)];
  const half = (k: number) => ({ x: (nth(start, k).x + nth(end, k).x) / 2, z: (nth(start, k).z + nth(end, k).z) / 2 });
  // Each goes to the far side of the middle of their four, and the other four's is a line's length away.
  const four = DANCERS.map((_, k) => k).sort((k, m) => apart(half(k), half(d)) - apart(half(m), half(d))).slice(0, 4);
  const middle = (spots: readonly Spot[]) => ({ x: four.reduce((n, k) => n + nth(spots, k).x / 4, 0), z: four.reduce((n, k) => n + nth(spots, k).z / 4, 0) });
  const [c0, c1] = [middle(start), middle(end)];
  const [a0, a1] = [Math.atan2(p.x - c0.x, p.z - c0.z), Math.atan2(q.x - c1.x, q.z - c1.z)];
  const [r0, r1] = [Math.hypot(p.x - c0.x, p.z - c0.z), Math.hypot(q.x - c1.x, q.z - c1.z)];
  const sweep = -Math.PI + turn(a0 - Math.PI, a1);
  // As close as four of them can go round each other.
  const tight = Math.max(...four.flatMap((k) => four.filter((m) => m !== k).map((m) => nth(nth(s.need, k), m)))) / Math.SQRT2 + 0.05;
  return { walk: (beat, open) => {
    const u = Math.min(1, Math.max(0, beat / beats));
    const [g, out] = [mix(u, ease(u), 0.6), ease(u / 0.3) * ease((1 - u) / 0.3)];
    const r = mix(mix(r0, r1, u), Math.min(tight + 0.1, Math.max(r0, r1)), out) * (1 + 0.5 * open * out);
    const angle = a0 + sweep * g;
    const k = 1 + open * out;
    // Whoever leads turns back first, and from there they're all going the way they face.
    return { x: mix(c0.x, c1.x, g) * k + r * Math.sin(angle), z: mix(c0.z, c1.z, g) * k + r * Math.cos(angle), yaw: p.yaw - (leads ? Math.PI * ease(u / 0.4) : 0) - Math.PI * g };
  } };
}
/** When somebody changes circles: once they're clear of who's beside them if the two of them are changing places, and straight off if they're one behind another and about to meet. */
const changes = (u: number, over: boolean): number => (over ? ease((u - 0.24) / 0.5) : ease(u / 0.4));
/** On round while the others turn back, and in to the inside circle. */
function walksIn(at: readonly [Spot, Spot], ring: number, beats: number): Way {
  const { a, by, r0, r1 } = roundTo(at);
  return { walk: (beat) => { const u = Math.min(1, Math.max(0, beat / beats)); const g = mix(u, ease(u), 0.6); const [angle, r] = [a + by * g, mix(r0, r1, changes(u, r0 > ring + 0.1))]; return { x: r * Math.sin(angle), z: r * Math.cos(angle), yaw: at[0].yaw + by * g }; } };
}
/** Round away from the middle, and off the other way on the outside circle. */
function turnsBack(at: readonly [Spot, Spot], ring: number, beats: number): Way {
  const { a, by, r0, r1 } = roundTo(at);
  const way = Math.sin(a - at[0].yaw) > 0 ? 1 : -1;
  return { walk: (beat) => { const u = Math.min(1, Math.max(0, beat / beats)); const g = ease((u - 0.12) / 0.88); const [angle, r] = [a + by * g, mix(r0, r1, changes(u, r0 < ring - 0.1))]; return { x: r * Math.sin(angle), z: r * Math.cos(angle), yaw: at[0].yaw + way * Math.PI * ease(u / 0.8) + by * g }; } };
}
/** A Backtrack: a small half circle each, away from the middle, to go the other way. */
function backtracked([p, q]: readonly [Spot, Spot], beats: number): Way {
  const out = Math.atan2(p.x, p.z);
  const way = Math.sin(out - p.yaw) > 0 ? 1 : -1;
  return { walk: (beat) => {
    const u = Math.min(1, Math.max(0, beat / beats));
    const g = mix(u, ease(u), 0.5);
    // On a step the way they were going, and out round it.
    const [on, off] = [0.22 * Math.sin(Math.PI * g), 0.3 * Math.sin(Math.PI * g) ** 2];
    return { x: mix(p.x, q.x, g) + on * Math.sin(p.yaw) + off * Math.sin(out), z: mix(p.z, q.z, g) + on * Math.cos(p.yaw) + off * Math.cos(out), yaw: p.yaw + way * Math.PI * g };
  } };
}
/** Grand Square: four steps to a side of their own quarter of the set, turning as each begins, and in at the end. */
function grandSquare(s: SquareSet, { steps }: Danced, { start, end, beats }: Stops, d: number): Way {
  const side = beats / steps.length;
  const stops = [nth(start, d), ...steps.map((step, n) => (n === steps.length - 1 ? nth(end, d) : onGrid(s, step.after, d)))];
  // The way they face along each side. Home at the end is facing in, and the side before that they face as they did to start.
  const faces = steps.map((_, n) => nth(stops, n === steps.length - 1 ? 1 : n + 1).yaw).reduce<number[]>((all, yaw) => { const last = all.at(-1) ?? nth(start, d).yaw; return [...all, last + turn(last, yaw)]; }, []);
  return { walk: (beat) => {
    const b = Math.min(beats, Math.max(0, beat));
    const n = Math.min(steps.length - 1, Math.floor(b / side));
    const u = (b - n * side) / side;
    const [p, q] = [nth(stops, n), nth(stops, n + 1)];
    const on = mix(u, ease(u), 0.4);
    const [was, now] = [n === 0 ? nth(start, d).yaw : nth(faces, n - 1), nth(faces, n)];
    const yaw = mix(was, now, ease((u * side) / 0.9));
    return { x: mix(p.x, q.x, on), z: mix(p.z, q.z, on), yaw: n === steps.length - 1 ? yaw + turn(now, nth(end, d).yaw) * ease((b - beats + 0.9) / 0.9) : yaw };
  } };
}
/** How far up they go in a Balance (m). */
const ROCK = 0.22;
/** Up and back where they stand, hands joined. */
const rocked = (p: Spot, beats: number): Way => ({ walk: (beat) => { const by = ROCK * Math.sin(Math.PI * ease(Math.min(1, Math.max(0, beat / beats)))); return { x: p.x + by * Math.sin(p.yaw), z: p.z + by * Math.cos(p.yaw), yaw: p.yaw }; } });
/** The left hand these two have across a star, if they're in one. */
const starHand = (hands: Iterable<Joined>, a: number, b: number, by: 0 | 1): Joined | undefined => [...hands].find(({ pair, sides }) => pair[0] === a && pair[1] === b && sides[0] === by && sides[1] === by);
/** Beats to get into a star, and to get out of it. */
const STAR_IN = 1.6;
/** Beats to get to the ring. */
const RINGED = 2;

const TAG_CALLS: ReadonlySet<SquareCall["call"]> = new Set<SquareCall["call"]>(["tag-the-line", "three-quarter-tag", "half-tag", "quarter-tag"]);
/** Tag the Line, and as far of it as they're told: in to face the middle of their line, and one walk from there past whoever they meet, right shoulders. */
function tagged(s: SquareSet, { call, steps }: Danced, { start, end, beats }: Stops, d: number): Way {
  // Two beats are charted to face in, but nobody waits for the second to be over.
  const go = 1.5;
  // Where they'd be after each step; a whole tag has nowhere to stop on the way.
  const stops = steps.map((step, i) => (i === steps.length - 1 && call.face === undefined ? end : allStanding(s, step.after)));
  const faced = nth(stops, 0);
  const [p, first] = [nth(start, d), nth(faced, d)];
  const turnIn = (b: number): Spot => between(p, { ...first, yaw: near(first.yaw, p.yaw) }, ease(b / go));
  const yaw = near(first.yaw, p.yaw);
  if (call.call === "tag-the-line") {
    // The far end of it, before anybody turns.
    const past = call.face === undefined ? end : DANCERS.map((_, k) => { const f = nth(faced, k); const [sin, cos] = [Math.sin(f.yaw), Math.cos(f.yaw)]; const by = s.near + s.home; return { x: f.x + by * sin, z: f.z + by * cos, yaw: f.yaw }; });
    const through = files(s, { start: faced, end: past, at: [0, beats - go], beats: beats - go }, d);
    const last = nth(end, d);
    return { walk: (beat, open, aside) => {
      const b = Math.min(beats, Math.max(0, beat));
      if (b < go) return turnIn(b);
      const now = { ...through.walk(b - go, open, aside), yaw };
      // They're turning as they finish, but keep to their lanes till the last two are past each other.
      const on = ease((b - beats + 1) / 1);
      return { x: mix(now.x, last.x, on), z: mix(now.z, last.z, on), yaw: mix(yaw, near(last.yaw, yaw), ease((b - beats + 1.6) / 1.6)) };
    } };
  }
  // Through wherever a shorter tag would have left them, leaving out any they'd only have stood in.
  const knots = [first, ...stops.slice(1).map((x) => nth(x, d))].filter((k, i, all) => i === 0 || Math.hypot(k.x - nth(all, i - 1).x, k.z - nth(all, i - 1).z) > 0.05);
  const knot = (i: number): Spot => nth(knots, Math.min(knots.length - 1, Math.max(0, i)));
  const curve = (t: number): { x: number; z: number } => {
    const i = Math.min(Math.max(0, knots.length - 2), Math.floor(t));
    const f = t - i;
    const on = (k: "x" | "z") => { const [a, q, r, c] = [knot(i - 1)[k], knot(i)[k], knot(i + 1)[k], knot(i + 2)[k]]; return 0.5 * (2 * q + (r - a) * f + (2 * a - 5 * q + 4 * r - c) * f * f + (3 * q - a - 3 * r + c) * f ** 3); };
    return { x: on("x"), z: on("z") };
  };
  // One even walk along it, however the stops are spaced.
  const N = 40;
  const points = Array.from({ length: N + 1 }, (_, n) => curve((n / N) * (knots.length - 1)));
  const far = points.reduce<number[]>((all, q, n) => { const before = nth(points, Math.max(0, n - 1)); return [...all, (all.at(-1) ?? 0) + Math.hypot(q.x - before.x, q.z - before.z)]; }, []);
  const whole = far.at(-1) ?? 0;
  return { walk: (beat, open) => {
    const b = Math.min(beats, Math.max(0, beat));
    if (b < go) return turnIn(b);
    const u = (b - go) / (beats - go);
    const gone = mix(u, ease(u), 0.8) * whole;
    const n = Math.max(1, far.findIndex((v) => v >= gone - 1e-9));
    const [q, r] = [nth(points, n - 1), nth(points, n)];
    const f = whole === 0 ? 1 : Math.min(1, (gone - nth(far, n - 1)) / Math.max(1e-9, nth(far, n) - nth(far, n - 1)));
    const k = opened(b - go, beats - go, open);
    // Only the lanes move apart, as in a Double Pass Thru.
    const [x, z, sin, cos] = [mix(q.x, r.x, f), mix(q.z, r.z, f), Math.sin(yaw), Math.cos(yaw)];
    const [ahead, across] = [x * sin + z * cos, (x * cos - z * sin) * k];
    return { x: ahead * sin + across * cos, z: ahead * cos - across * sin, yaw };
  } };
}

/** How much of a Grand's weave they turn with. The rest is in their feet. */
const TURN_WITH = 0.6;
/** By the right hand already, as in a right-hand wave: level with their first, and half of that hand done. */
const inRightHands = (from: Placements): boolean => formationOf(from) === "rh-parallel-waves";
/** How far round to the right two in right hands would wheel to be along the ring at `middle`, him inside it (radians, less than a whole turn). */
const wheelRound = (him: Spot, her: Spot, middle: number): number => ((((Math.atan2(him.x - her.x, him.z - her.z) - middle - Math.PI) % (2 * Math.PI)) + 2 * Math.PI + 1e-6) % (2 * Math.PI)) - 1e-6;
/** Further than half round is the long way: those two let go and walk on ahead instead, curving on to the ring (Ryan, 2026-12-29). */
const walksOn = (round: number): boolean => round > Math.PI;
/** And when they let go: as they draw level apart (beats). */
const LETS_GO = 1;
/** Where on the ring they've joined it: past their first, and not yet at their second. */
const JOINS = 1.25;
/** Right and Left Grand: round the ring, weaving past one after another. */
function grand(s: SquareSet, from: Placements, { call: { call }, steps }: Danced, { start, end, beats }: Stops, d: number): Way {
  const way = (d % 2 === 0) === (call !== "wrong-way-grand") ? 1 : -1;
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
  const round = wheelRound(way > 0 ? home : mate, way > 0 ? mate : home, ringAngle(slot + way * had));
  const wheel = (u: number): Spot => {
    const to = on(had, 0, s.ring);
    const r = { angle: Math.atan2(home.x - mate.x, home.z - mate.z), far: Math.hypot(home.x - mate.x, home.z - mate.z) };
    const middle = ringAngle(slot + way * had);
    const far = passingClearance(nth(s.shapes, d), nth(s.shapes, partnerIn(nth(steps, 0), d) ?? d));
    const angle = r.angle - round * u;
    const half = mix(r.far, far, u) / 2;
    return {
      x: mix((home.x + mate.x) / 2, s.ring * Math.sin(middle), u) + half * Math.sin(angle),
      z: mix((home.z + mate.z) / 2, s.ring * Math.cos(middle), u) + half * Math.cos(angle),
      yaw: near(home.yaw - round, to.yaw) + round * (1 - u),
    };
  };
  const joins = out + (JOINS - had) / v + 0.5;
  const onRing = (b: number, open: number) => on(given(b - out), ease((b - out) / 0.8) * ease((beats - b) / 0.8), s.ring * opened(b - out, beats - out, open));
  /** Off the way they face, and on to the ring as fast as they'll go round it. */
  const walkOn = (b: number, open: number): Spot => {
    const [u, to, next] = [b / joins, onRing(joins, open), onRing(joins + 0.01, open)];
    const far = Math.hypot(to.x - home.x, to.z - home.z);
    const [h0, h1, h2, h3] = [2 * u ** 3 - 3 * u ** 2 + 1, u ** 3 - 2 * u ** 2 + u, 3 * u ** 2 - 2 * u ** 3, u ** 3 - u ** 2];
    const at = (k: "x" | "z", ahead: number) => h0 * home[k] + h1 * far * ahead + h2 * to[k] + h3 * joins * 100 * (next[k] - to[k]);
    return { x: at("x", Math.sin(home.yaw)), z: at("z", Math.cos(home.yaw)), yaw: mix(home.yaw, near(to.yaw, home.yaw), ease(u)) };
  };
  return {
    levels: steps.map((_, n) => out + Math.max(0, (n + 0.5 - had) / v + (n + 0.5 > had ? 0.5 : 0))),
    walk: (beat, open) => {
      const b = Math.min(beats, Math.max(0, beat));
      if (had > 0 && walksOn(round) && b < joins) return walkOn(b, open);
      if (b < out) return had > 0 ? wheel(ease(b / out)) : between({ ...home, yaw: near(home.yaw, facing) }, on(0, 0, s.ring), ease(b / out));
      if (b >= beats) return nth(end, d);
      return onRing(b, open);
    },
  };
}

/** How long it takes to go from one arm to the next, half of it either side (beats). */
const CHANGES = 0.8;
/**
 * Do Paso: round their partner by the left, round their corner by the right, and a Courtesy Turn with their partner. Each turn's a circle about
 * where the two of them meet, and from one to the next they go from being on the one to being on the other.
 */
function paso(s: SquareSet, from: Placements, { steps }: Danced, { start, end, at, beats }: Stops, d: number): Way {
  const him = d % 2 === 0;
  const met = allStanding(s, nth(steps, 1).after);
  const turns = [0, 1].map((i) => {
    const other = partnerIn(nth(steps, i), d) ?? d;
    const slot = (k: number) => slotOf(from[nth(DANCERS, k)]) ?? 0;
    const between = ringAngle(slot(d) + (((slot(other) - slot(d) + 12) % 8) - 4) / 2);
    const hub = { x: s.ring * Math.sin(between), z: s.ring * Math.cos(between) };
    const mine = { x: s.ring * Math.sin(ringAngle(slot(d))), z: s.ring * Math.cos(ringAngle(slot(d))) };
    const way = nth(steps, i).hand === "right" ? -1 : 1;
    const [a, b] = [nth(at, i) + (i === 0 ? 0.6 : 0), nth(at, i + 1)];
    // From their own place, and all the way round to it.
    const begins = Math.atan2(mine.x - hub.x, mine.z - hub.z);
    const half = armTurn(nth(s.shapes, him ? d : other), nth(s.shapes, him ? other : d)).apart / 2;
    return (beat: number, open: number): Spot => {
      const angle = begins + way * 2 * Math.PI * ((beat - a) / (b - a));
      const k = 1 + open * ease(beat / 1.5) * ease((beats - beat) / 1.5);
      return { x: hub.x * k + half * Math.sin(angle), z: hub.z * k + half * Math.cos(angle), yaw: angle + (way * Math.PI) / 2 };
    };
  });
  const mate = partnerIn(nth(steps, 2), d) ?? d;
  const two = <T>(list: readonly T[]): readonly [T, T] => (him ? [nth(list, d), nth(list, mate)] : [nth(list, mate), nth(list, d)]);
  const t2 = nth(at, 2);
  const last = courtesyTurn(two(met), two(end), him, beats - t2, nth(nth(s.need, d), mate) + 0.05);
  return { walk: chained([{ at: 0, walk: () => nth(start, d) }, { at: CHANGES, walk: nth(turns, 0) }, { at: nth(at, 1), walk: nth(turns, 1) }, { at: t2, walk: (b, open, aside) => last(b - t2, open, aside) }], beats) };
}
/** When a couple turning into a thar starts in to the star, and by when they're out of it going the other way, as parts of the turn. */
const [IN_LATE, OUT_BY] = [0.5, 0.6];
/** Calls that go to a thar, or from one. */
const THARRED: ReadonlySet<SquareCall["call"]> = new Set<SquareCall["call"]>(["allemande-thar", "wrong-way-thar", "slip-the-clutch", "shoot-the-star", "shoot-the-star-full-around"]);
const inThar = (from: Placements, call: SquareCall["call"]): boolean => THARRED.has(call) || isThar(formationOf(from));
/** The Allemande Left some of them start with, danced as it is by itself, and how many times as fast. */
function allemandeIn(s: SquareSet, from: Placements, { steps }: Danced, at: readonly number[]): { readonly by: Called; readonly times: number } | null {
  if (steps.at(-1)?.figure === "spin-star") return null;
  const danced = steps.length > 1 && !(steps.length === 2 && steps[0]?.figure === "pull-by") ? dance(from, { call: "allemande-left", who: "all" }) : null;
  if (danced === null) return null;
  const by = called(s, from, danced);
  return { by, times: by.beats / nth(at, 1) };
}
/**
 * To a thar and out of one: along the ring from hand to hand, and round whoever they have by the arm, with the two of them coming in to the star or
 * going out to the ring as they turn. A Slip the Clutch is two circles going opposite ways.
 */
function thars(s: SquareSet, from: Placements, danced: Danced, { start, end, at, beats }: Stops, d: number): Way {
  const { steps, call: { call }, after } = danced;
  // Whoever's in the star, which is the boys but for an All 8 Spin the Top.
  const inStar8 = (set: Placements) => { const p = set[nth(DANCERS, d)]; return Math.abs(p.x) <= 1 && Math.abs(p.y) <= 1; };
  const boy = inStar8(isThar(danced.formation) ? after : from);
  /** Where the middle of a thar's arm is, from the middle of the set. */
  const armAt = (set: Placements) => { const { inner, across } = tharOf(s, set, d); return inner + across / 2; };
  const angleOf = (p: { x: number; z: number }) => Math.atan2(p.x, p.z);
  const spread = (b: number, open: number) => 1 + open * ease(b / 1.2) * ease((beats - b) / 1.2);
  const n = steps.length - 1;
  const step = nth(steps, n);
  const [a, b1] = [nth(at, n), nth(at, n + 1)];
  if (step.figure === "spin-star") return spinTop(s, danced, { start, end, at, beats }, d);
  if (step.figure === "slip") {
    const [r0, r1, a0] = [Math.hypot(nth(start, d).x, nth(start, d).z), Math.hypot(nth(end, d).x, nth(end, d).z), angleOf(nth(start, d))];
    const by = turn(a0, angleOf(nth(end, d)));
    const mates = DANCERS.map((_, k) => k).filter((k) => Math.abs(Math.hypot(nth(start, k).x, nth(start, k).z) - r0) > 0.3);
    // As much further out as it takes to go by the others.
    const wide = boy ? 0 : Math.max(0, ...mates.map((k) => nth(nth(s.need, d), k) + 0.05 - tharOf(s, from, d).across));
    return { walk: (beat, open) => {
      const u = ease(beat / beats);
      const angle = a0 + by * u;
      const r = (mix(r0, r1, u) + wide * ease(beat) * ease(beats - beat)) * (boy ? 1 : spread(beat, open));
      return { x: r * Math.sin(angle), z: r * Math.cos(angle), yaw: nth(start, d).yaw + by * u };
    } };
  }
  const mate = partnerIn(step, d) ?? d;
  const way = step.hand === "left" ? 1 : -1;
  const into = isThar(danced.formation);
  const half = closeOf(s, d, mate) / 2;
  const mean = (spots: readonly Spot[]) => angleOf({ x: nth(spots, d).x + nth(spots, mate).x, z: nth(spots, d).z + nth(spots, mate).z });
  // Into an Allemande Thar it's from hand to hand, and half round. Otherwise they come together or part along the ring, and that's a quarter of the way round on the same curve, facing one way.
  const passing = call === "allemande-thar";
  const quarter = passing ? 0 : Math.PI / 2;
  const round = passing || (!into && call !== "shoot-the-star-full-around") ? Math.PI : 2 * Math.PI;
  const whole = quarter + round;
  const [hub, moves] = into ? [mean(end), 0] : [mean(start), turn(mean(start), mean(end))];
  // He's in the star at the end of it, or the beginning; and passing, he comes to it from outside.
  const begins = (boy ? Math.PI : 0) - (into ? way * whole : 0);
  const [near0, far0] = [half, s.ring * Math.sin(Math.PI / 8)];
  const [onRing, onArm] = [passing ? s.ring : s.ring * Math.cos(Math.PI / 8), armAt(into ? after : from)];
  const around = (beat: number, open: number): Spot => {
    const t = Math.min(1, Math.max(0, (beat - a) / (b1 - a)));
    const went = whole * (passing ? (3 * t - t ** 3) / 2 : mix(t, ease(t), 0.7));
    // How much of the coming together is done, or of the parting.
    const joined = quarter === 0 ? 1 : ease(into ? went / quarter : (whole - went) / quarter);
    // In to the star only once he's the one nearest it, and out of it before she is.
    const r = mix(onRing, onArm, into ? ease((t - IN_LATE) / (1 - IN_LATE)) : 1 - ease(t / OUT_BY)) * spread(beat, open);
    const at = hub + moves * (into ? 0 : 1 - joined);
    const angle = at + begins + way * went;
    const faced = into ? Math.max(quarter, went) : Math.min(round, went);
    const off = mix(far0, near0, joined);
    // Along the ring where they are, and not where the middle of the two of them is.
    const along = quarter === 0 ? 0 : (1 - joined) * turn(into ? hub : hub + moves, angleOf(nth(into ? start : end, d)));
    return { x: r * Math.sin(at) + off * Math.sin(angle), z: r * Math.cos(at) + off * Math.cos(angle), yaw: at + begins + way * faced + (way * Math.PI) / 2 + along };
  };
  const parts: Part[] = [{ at: 0, walk: () => nth(start, d) }];
  const allemande = allemandeIn(s, from, danced, at);
  if (allemande !== null) parts[0] = { at: 0, walk: (beat) => allemande.by.spot(d, Math.min(allemande.by.beats, beat * allemande.times)) };
  const pull = steps.findIndex(({ figure }) => figure === "pull-by");
  if (pull >= 0) {
    // On round the ring, past their partners on that side of it, to be on the other for the next.
    const slot = slotOf((pull === 0 ? from : nth(steps, pull - 1).after)[nth(DANCERS, d)]) ?? 0;
    const p0 = nth(at, pull);
    const by = partnerIn(nth(steps, pull), d) ?? d;
    const side = Math.max(passingClearance(nth(s.shapes, d), nth(s.shapes, by)), nth(nth(s.need, d), by) + 0.05) / 2;
    parts.push({ at: p0 + 0.5, walk: (beat, open) => {
      const x = 1.5 * Math.max(0, (beat - p0) / (a - p0 + 0.4));
      const angle = ringAngle(slot + (boy ? x : -x));
      const r = s.ring * spread(beat, open) - (boy ? 1 : -1) * side * Math.sin(Math.PI * x);
      return { x: r * Math.sin(angle), z: r * Math.cos(angle), yaw: angle + ((boy ? 1 : -1) * Math.PI) / 2 };
    } });
  }
  parts.push({ at: a + (pull >= 0 ? 0.3 : 0), walk: around });
  return { walk: chained(allemande === null && pull < 0 ? parts.slice(1) : parts, beats) };
}
/** All 8 Spin the Top: half round by the arm, and then the star ahead three quarters and the others a quarter to meet it. */
function spinTop(s: SquareSet, { steps }: Danced, { start, end, at, beats }: Stops, d: number): Way {
  const [turns, spins] = [nth(steps, 0), nth(steps, 1)];
  const mate = partnerIn(turns, d) ?? d;
  const [p, q, half, r] = [nth(start, d), nth(start, mate), nth(allStanding(s, turns.after), d), nth(end, d)];
  const c = { x: (p.x + q.x) / 2, z: (p.z + q.z) / 2 };
  const [a0, r0] = [Math.atan2(p.x - c.x, p.z - c.z), apart(p, q) / 2];
  const way = turns.hand === "left" ? 1 : -1;
  const t1 = nth(at, 1);
  const inside = partnerIn(spins, d) !== undefined;
  const a1 = Math.atan2(half.x, half.z);
  // The star's hand is the other one, so walking ahead with it is round the other way from the arms.
  const by = inside ? -way * 1.5 * Math.PI : (way * Math.PI) / 2;
  const [near0, far] = [Math.hypot(half.x, half.z), Math.hypot(r.x, r.z)];
  // And the four outside as far out as it takes to go by the ones in the star.
  const star = DANCERS.map((_, k) => k).filter((k) => partnerIn(spins, k) !== undefined);
  const clear = inside ? 0 : Math.max(0, ...star.map((k) => nth(nth(s.need, d), k) + 0.05 - (near0 - Math.hypot(nth(allStanding(s, turns.after), k).x, nth(allStanding(s, turns.after), k).z))));
  const flow = (u: number) => mix(u, ease(u), 0.5);
  // Out a little from the middle, for four pairs to turn side by side.
  const wide = (beat: number, open: number) => 1 + open * ease(beat) * ease(t1 + 0.6 - beat);
  return { walk: chained([
    { at: 0, walk: (beat, open) => { const g = Math.PI * way * flow(Math.min(1, Math.max(0, beat / t1))); const k = wide(beat, open); return { x: k * c.x + r0 * Math.sin(a0 + g), z: k * c.z + r0 * Math.cos(a0 + g), yaw: p.yaw + g }; } },
    { at: t1, walk: (beat, open) => {
      const g = flow(Math.min(1, Math.max(0, (beat - t1) / (beats - t1))));
      const out = (mix(near0, far, g) + clear * ease((beat - t1 + 0.4) / 1.2) * ease((beats - beat) / 1.2)) * wide(beat, open);
      return { x: out * Math.sin(a1 + by * g), z: out * Math.cos(a1 + by * g), yaw: half.yaw + by * g };
    } },
  ], beats) };
}
interface Part { readonly at: number; readonly walk: Walk }
/** One thing after another, going from being in the one to being in the next over {@link CHANGES} either side of when it begins. */
function chained(parts: readonly Part[], beats: number): Walk {
  // Each is a whole number of turns off the one before it, and which number is settled halfway through the change, so that nobody spins round to it.
  const turns = [0];
  for (let i = 1; i < parts.length; i++) { const { at, walk } = nth(parts, i); const [p, q] = [nth(parts, i - 1).walk(at, 0, 0).yaw + nth(turns, i - 1), walk(at, 0, 0).yaw]; turns.push(near(q, p) - q); }
  return (beat, open, aside) => {
    const b = Math.min(beats, Math.max(0, beat));
    return parts.reduce<Spot>((now, { at, walk }, i) => {
      if (i > 0 && b < at - CHANGES) return now;
      const mine = walk(b, open, aside);
      const next = { ...mine, yaw: mine.yaw + nth(turns, i) };
      return i === 0 ? next : between(now, next, ease((b - at + CHANGES) / (2 * CHANGES)));
    }, nth(parts, 0).walk(b, open, aside));
  };
}
/** A Dixie Style's times and distances: found by trying them on dancers of all sizes. */
const DIXIE = { pull: 1.48, meet: 0.68, back: 0.8, over: 0.95, waits: 0.37, spreads: 0.97, late: 0.053, stay: 0.476, in: 0.238, hold: 0.5, comes: 1.2, goes: 2.45 };
/** From one number to the next at each of these times, smoothly, and still at both ends. */
function track(points: readonly (readonly [number, number])[]): (t: number) => number {
  const slope = (i: number) => { if (i === 0 || i === points.length - 1) return 0; const [a, b] = [nth(points, i - 1), nth(points, i + 1)]; const [m, n] = [(nth(points, i)[1] - a[1]) * (b[1] - nth(points, i)[1]), (b[1] - a[1]) / (b[0] - a[0])]; return m <= 0 ? 0 : n; };
  return (t) => {
    const i = Math.min(points.length - 2, Math.max(0, points.findIndex(([at]) => at > t) - 1 + (t >= nth(points, points.length - 1)[0] ? points.length : 0)));
    const [[a, p], [b, q]] = [nth(points, i), nth(points, i + 1)];
    const [h, u] = [b - a, Math.min(1, Math.max(0, (t - a) / (b - a)))];
    return (2 * u ** 3 - 3 * u ** 2 + 1) * p + (u ** 3 - 2 * u ** 2 + u) * h * slope(i) + (3 * u ** 2 - 2 * u ** 3) * q + (u ** 3 - u ** 2) * h * slope(i + 1);
  };
}
/** Dixie Style: the leads by each other's right in the middle of the four, and each round a quarter by the left with whoever was following the other. */
function dixie(s: SquareSet, { steps }: Danced, { start, end, at, beats }: Stops, d: number): Way {
  const [pulls, turns] = [nth(steps, 0), nth(steps, 1)];
  // Whoever isn't in it makes room, and is where the wave wants them by the end.
  if (!moves(turns, d)) return { walk: (beat, _, aside) => { const p = between(nth(start, d), nth(end, d), ease(beat / beats)); const k = opened(beat, beats, aside); return { ...p, x: p.x * k, z: p.z * k }; } };
  const leads = pulls.pairs.some((two) => two.includes(nth(DANCERS, d)));
  const mate = partnerIn(turns, d) ?? d;
  const [lead, follow] = leads ? [d, mate] : [mate, d];
  const other = partnerIn(pulls, lead) ?? lead;
  const four = [lead, follow, other, partnerIn(turns, other) ?? other];
  const mean = (spots: readonly Spot[]) => ({ x: four.reduce((n, k) => n + nth(spots, k).x / 4, 0), z: four.reduce((n, k) => n + nth(spots, k).z / 4, 0) });
  const [c0, c1] = [mean(start), mean(end)];
  const [p, q, r] = [nth(start, d), nth(end, d), nth(end, mate)];
  const [sin, cos] = [Math.sin(p.yaw), Math.cos(p.yaw)];
  const own = (v: { x: number; z: number }, c: { x: number; z: number }) => ({ on: (v.x - c.x) * sin + (v.z - c.z) * cos, left: (v.x - c.x) * cos - (v.z - c.z) * sin });
  const from = own(p, c0);
  // Where the two who turn are when they've turned, and how far apart.
  const [middle, far] = [own({ x: (q.x + r.x) / 2, z: (q.z + r.z) / 2 }, c1), Math.hypot(q.x - r.x, q.z - r.z) / 2];
  const [t1, t2] = [nth(at, 1) - DIXIE.pull, nth(at, 1) + DIXIE.meet];
  const pass = Math.max(passingClearance(nth(s.shapes, lead), nth(s.shapes, other)), nth(nth(s.need, lead), other) + 0.05) / 2;
  const close = closeOf(s, d, mate) / 2;
  return {
    walk: (beat, open) => {
      const b = Math.min(beats, Math.max(0, beat));
      const wide = 1 + open;
      const on = leads ? track([[0, from.on], [t1, 0], [t2, middle.on], [t2 + 2, middle.on + 1]]) : track([[0, from.on], [DIXIE.waits + t1 * DIXIE.back, Math.min(from.on, middle.on - DIXIE.spreads * wide)], [t2, middle.on]]);
      const left = leads ? track([[0, from.left], [t1 * (1 - DIXIE.late) * DIXIE.hold, from.left], [t1 * (1 - DIXIE.late), pass], [t1 + DIXIE.stay, pass], [t2 - DIXIE.in, -close], [t2, -close]]) : track([[0, from.left], [t1 * DIXIE.over, mix(from.left, -close, 0.25)], [t2 - 0.4, -close], [t2, -close]]);
      // Each four away from the other, for as long as it takes.
      const apart = 1 + open * ease(b / 1.5) * ease((beats - b) / 1.5);
      const c = { x: mix(c0.x, c1.x, ease(b / t2)) * apart, z: mix(c0.z, c1.z, ease(b / t2)) * apart };
      const put = (f: number, l: number) => ({ x: c.x + f * sin + l * cos, z: c.z + f * cos - l * sin });
      // The two leads are always across the middle from each other, so half of what they need is as near to it as either goes.
      const past = Math.abs(on(b)) < pass ? Math.sqrt(pass ** 2 - on(b) ** 2) : -(on(b) < 0 ? DIXIE.comes : DIXIE.goes) * (Math.abs(on(b)) - pass);
      if (b <= t2) return { ...put(on(b), leads ? left(b) + Math.max(0, past - left(b)) * ease(b) : left(b)), yaw: p.yaw };
      const u = (b - t2) / (beats - t2);
      const g = 1.5 * u - 0.5 * u ** 3;
      const angle = (Math.PI / 2) * g;
      const half = mix(close, far, ease(u));
      // Off to the right of the middle of the two of them, with their left hands in it, and round to the left.
      return { ...put(middle.on + half * Math.sin(angle), middle.left - half * Math.cos(angle)), yaw: p.yaw + angle };
    },
  };
}

/** Dixie Grand: everybody along a way round that starts as two lanes and ends as a circle, by the right, the left and the right. How far along they are is in places, and they pass halfway between two. */
function dixieGrand(s: SquareSet, { steps }: Danced, { start, end, at, beats }: Stops, d: number): Way {
  const p = nth(start, d);
  // Clockwise is to the left of the middle, facing in.
  const left = p.x * Math.cos(p.yaw) - p.z * Math.sin(p.yaw) > 0;
  const way = left ? 1 : -1;
  // The lanes' own frame: along the way the first of them face.
  const long = Math.abs(p.x) > 0 && Math.abs(Math.sin(p.yaw)) > 0.5;
  const own = (v: { x: number; z: number }) => (long ? { a: v.x, b: -v.z } : { a: -v.z, b: -v.x });
  const back = (a: number, b: number) => (long ? { x: a, z: -b } : { x: -b, z: -a });
  const [me, done] = [own(p), own(nth(end, d))];
  const begins = moves(nth(steps, 0), d);
  const off = Math.abs(me.b);
  const home = Math.max(...start.map((v) => Math.abs(own(v).a)));
  const inner = Math.min(...start.map((v) => Math.abs(own(v).a)));
  const corners = [[-home, off], [-inner, off], [inner, off], [home, off], [home, -off], [inner, -off], [-inner, -off], [-home, -off]] as const;
  const q0 = corners.reduce((best, [a, b], i) => (Math.hypot(a - me.a, b - me.b) < Math.hypot(nth(corners, best)[0] - me.a, nth(corners, best)[1] - me.b) ? i : best), 0);
  const q1 = q0 + way * (begins ? 3 : 2);
  const angle = (v: { a: number; b: number }) => Math.atan2(v.b, v.a);
  // Each place is an eighth of the way round, clockwise, from where they end.
  const ring = (q: number) => { const t = angle(done) - ((q - q1) * Math.PI) / 4; return { a: s.ring * Math.cos(t), b: s.ring * Math.sin(t) }; };
  const lane = (q: number) => { const i = Math.floor(q); const [m, n] = [nth(corners, ((i % 8) + 8) % 8), nth(corners, (((i + 1) % 8) + 8) % 8)]; return { a: mix(m[0], n[0], q - i), b: mix(m[1], n[1], q - i) }; };
  const [t1, t2] = [nth(at, 1), nth(at, 2)];
  const gone = (beat: number) => (begins ? track([[0, 0], [t1 * 0.62, 0.5], [(t1 + t2) / 2, 1.5], [(t2 + beats) / 2, 2.5], [beats, 3]]) : track([[0, 0], [t1 * 0.6, 0.05], [(t1 + t2) / 2, 0.5], [(t2 + beats) / 2, 1.5], [beats, 2]]))(beat);
  const pass = Math.max(...DANCERS.map((_, k) => (k === d ? 0 : passingClearance(nth(s.shapes, d), nth(s.shapes, k))))) / 2 + 0.03;
  const place = (beat: number, open: number, further = 0) => {
    const q = q0 + way * (gone(beat) + further);
    const round = ease((beat - t1) / (beats - t1));
    const [m, n] = [lane(q), ring(q)];
    const k = 1 + open * ease(beat) * ease(beats - beat);
    return back(mix(m.a, n.a, round) * k, mix(m.b, n.b, round) * k);
  };
  const e = nth(end, d);
  return { walk: (beat, open) => {
    const b = Math.min(beats, Math.max(0, beat));
    const [now, on] = [place(b, open), place(b, open, 0.5)];
    // The way they're going, and by the end the way they'll stand.
    const heading = near(Math.atan2(on.x - now.x, on.z - now.z), p.yaw);
    const yaw = mix(heading, near(e.yaw, heading), ease((b - beats + 1) / 1));
    // To the left to go by with the right hand, and to the right with the left.
    const n = begins ? gone(b) : gone(b) + 1;
    const side = n >= 3 || n <= 0 ? 0 : pass * Math.sin(Math.PI * (n % 1)) ** 1.5 * (Math.floor(n) % 2 === 0 ? 1 : -1);
    return { x: now.x + side * Math.cos(yaw), z: now.z - side * Math.sin(yaw), yaw };
  } };
}

/** The same place in the mirror: the other way round. */
const flipped = (s: Spot): Spot => ({ x: -s.x, z: s.z, yaw: -s.yaw });
/** Allemande Left, and Allemande Right in the mirror: in to each other, round by the forearm, and away to the ring. */
function allemande(apart: number, beats: number, [a0, b0]: readonly [Spot, Spot], [a1, b1]: readonly [Spot, Spot], beau: boolean, least = 1.4 * Math.PI, soon = 2.5, last = false): Walk {
  const from = Math.atan2(a0.x - b0.x, a0.z - b0.z);
  // By the left is round to the left: on until they're where the ring has them, `least` or more: most of a turn if they're coming to each other.
  let to = Math.atan2(a1.x - b1.x, a1.z - b1.z);
  while (to < from + least) to += 2 * Math.PI;
  const [cx, cz] = [(a1.x + b1.x) / 2, (a1.z + b1.z) / 2];
  const [s, e] = beau ? [a0, a1] : [b0, b1];
  return (beat, open) => {
    const u = Math.min(1, Math.max(0, beat / beats));
    const angle = mix(from, to, mix(u, ease(u), 0.35)) + (beau ? 0 : Math.PI);
    // Each pair makes for its own corner of the square first, where there's room to turn.
    const m = ease(soon * u);
    const off = 1 + open * ease(soon * u) * ease(2.5 * (1 - u));
    // Out of an Eight Chain Thru it's apart from the other pair first, and up into their line at the `last`.
    const hub = hubOf([a0, b0], [cx, cz], m, last ? ease((u - 0.68) / 0.32) : null, off);
    const { x, z } = hub;
    const on: Spot = { x: x + (apart / 2) * Math.sin(angle), z: z + (apart / 2) * Math.cos(angle), yaw: angle + Math.PI / 2 };
    const come = between({ ...s, yaw: near(s.yaw, on.yaw) }, on, ease(beat / JOIN));
    const release = releaseIn(beats);
    return between(come, { ...e, yaw: near(e.yaw, on.yaw) }, ease((beat - release) / (beats - release)));
  };
}

/** The middle of a pair on its way: straight there, or across the way they faced first and along it `after` that. */
function hubOf([a, b]: readonly [Spot, Spot], [cx, cz]: readonly [number, number], m: number, after: number | null, off: number): { x: number; z: number } {
  const [x0, z0] = [(a.x + b.x) / 2, (a.z + b.z) / 2];
  if (after === null) return { x: mix(x0, cx * off, m), z: mix(z0, cz * off, m) };
  return Math.abs(Math.sin(a.yaw)) > 0.5 ? { x: mix(x0, cx, after) * off, z: mix(z0, cz * off, m) } : { x: mix(x0, cx * off, m), z: mix(z0, cz, after) * off };
}
const areFacing = ([a, b]: readonly [Spot, Spot]): boolean => Math.cos(a.yaw - b.yaw) < -0.5;
/** A Courtesy Turn from face to face: in beside each other where they are, each a quarter round to it, and on to the left as one, him backing up. */
function courtesyTurn([him, her]: readonly [Spot, Spot], [him1, her1]: readonly [Spot, Spot], beau: boolean, beats: number, apart: number): Walk {
  const [s, e] = beau ? [him, him1] : [her, her1];
  const m1 = { x: (him1.x + her1.x) / 2, z: (him1.z + her1.z) / 2 };
  const far = Math.hypot(him1.x - her1.x, him1.z - her1.z);
  // Beside each other where they are, him on the left, and round to the left from there.
  const out = Math.atan2(her.z - him.z, him.x - her.x);
  const least = (((e.yaw - out) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
  // Facing in already, as they are on the Grand circle, it's once round.
  const round = least < Math.PI / 4 ? least + 2 * Math.PI : least;
  const began = out + turn(out, s.yaw);
  return (beat, open) => {
    const b = Math.min(beats, Math.max(0, beat));
    const g = ease((b - 0.7) / (beats - 0.7));
    const yaw = out + round * g;
    const half = ((beau ? 1 : -1) * mix(apart, far, ease((b - beats + 1.2) / 1.2))) / 2;
    const k = 1 + open * ease(b / 1.5) * ease((beats - b) / 1.5);
    const hub = hubOf([him, her], [m1.x, m1.z], ease((1.6 * b) / beats), ease((2 * b) / beats - 1), k);
    const on = { x: hub.x + half * Math.cos(yaw), z: hub.z - half * Math.sin(yaw) };
    const come = ease(b / 1.4);
    return { x: mix(s.x, on.x, come), z: mix(s.z, on.z, come), yaw: mix(began, yaw, come) };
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

/** The most anybody grows or shrinks for an arch (m). Their arms do the rest. */
const TALLER = 0.5;
const tosses = new WeakMap<Danced, number>();
/** Which way a pair manage an arch they can't make, this once: the same all through one call, and drawn afresh for the next. */
export const toss = (danced: Danced, value: number): void => { tosses.set(danced, value); };
function tossed(danced: Danced, s: SquareSet, a: number): number {
  const whole = tosses.get(danced) ?? Math.random();
  tosses.set(danced, whole);
  // Everybody in the hall draws for themselves.
  const mine = Math.sin(1e4 * (whole + 0.37 * a + s.near + 3.1 * s.home)) * 1e4;
  return whole === 0 || whole === 1 ? whole : mine - Math.floor(mine);
}

const plans = new WeakMap<SquareSet, WeakMap<Danced, Called>>();
/** The call `danced`, from `from`, by this square. Worked out once. */
export function called(s: SquareSet, from: Placements, danced: Danced): Called {
  const mine = plans.get(s) ?? new WeakMap<Danced, Called>();
  plans.set(s, mine);
  const known = mine.get(danced) ?? (formationOf(from) === "circle" && danced.steps[0]?.figure !== "ring" ? outOfCircle(s, from, danced) : isOpposed(formationOf(from)) ? outOfTwo(s, from, danced) : plan(s, from, danced));
  mine.set(danced, known);
  return known;
}

/** Anything danced out of two circles: round to face each other, and then as it's danced on the Grand circle, that much later. */
function outOfTwo(s: SquareSet, from: Placements, danced: Danced): Called {
  const on = facingFrom(from, danced);
  // Only what can be is ever on offer.
  if (on === null) throw new RangeError(`called: no ${danced.call.call} from two circles`);
  const done = called(s, on.at, on.danced);
  const beats = done.beats + MEETS;
  const start = allStanding(s, from);
  // The ring's spots are where two of them meet only half the time. They start from where they are, and the whole ring comes round to its own as they dance.
  const boy = nth(DANCERS, 0);
  const [p0, facing] = [from[boy], (on.at[boy].facing * Math.PI) / 180];
  const ahead = on.at[boy].x * Math.sin(facing) - on.at[boy].y * Math.cos(facing) > 0 ? 0.5 : -0.5;
  const off = turn(ringAngle((slotOf(on.at[boy]) ?? 0) + ahead), Math.atan2(p0.x, -p0.y));
  const rounded = (p: Spot, by: number): Spot => ({ x: p.x * Math.cos(by) + p.z * Math.sin(by), z: p.z * Math.cos(by) - p.x * Math.sin(by), yaw: p.yaw + by });
  const straight = Math.min(done.beats, 5);
  // Apart along the ring first, and then on to it: straight there, they'd cut across each other.
  const ways = start.map((p, d): Walk => {
    const q = rounded(done.spot(d, 0), off);
    const { a, by, r0, r1 } = roundTo([p, q]);
    const yaw = near(q.yaw, p.yaw);
    return (beat) => {
      if (beat >= MEETS) return rounded(done.spot(d, beat - MEETS), off * (1 - ease((beat - MEETS) / straight)));
      const u = Math.max(0, beat) / MEETS;
      const [angle, r] = [a + by * ease(u / 0.85), mix(r0, r1, ease((u - 0.35) / 0.65))];
      return { x: r * Math.sin(angle), z: r * Math.cos(angle), yaw: mix(p.yaw, yaw, ease(u)) };
    };
  });
  return {
    ...done, beats, spot: (d, beat) => nth(ways, d)(beat, 0, 0), grow: (d, beat) => done.grow(d, beat - MEETS),
    uses: done.uses.map((mine) => mine.map((u) => ({ side: u.side, from: u.from + MEETS, to: u.to + MEETS, dials: (beat: number, d: number) => u.dials(beat - MEETS, d) }))),
    stars: done.stars.map((star) => ({ ...star, from: star.from + MEETS })),
    active: done.active.map(() => true),
  };
}

/** Beats to let go of a circle, and to straighten up to a square out of one. */
const LOOSE = 1;
const SQUARE_UP = 1.4;
/** Anything danced from a circle but more circling: their hands go from the ones they have to whatever they do first, and if it's from a square, they make that as they start. */
function outOfCircle(s: SquareSet, from: Placements, danced: Danced): Called {
  const done = plan(s, startOf(from, danced.call), danced);
  const [ring, hands] = [allStanding(s, from), standingHands(s, from)];
  const by = ring.map((p, d) => { const q = done.spot(d, 0); return { x: p.x - q.x, z: p.z - q.z, yaw: turn(q.yaw, p.yaw) }; });
  const spot = (d: number, beat: number): Spot => {
    const [p, off, left] = [done.spot(d, beat), nth(by, d), 1 - ease(beat / SQUARE_UP)];
    return { x: p.x + off.x * left, z: p.z + off.z * left, yaw: p.yaw + off.yaw * left };
  };
  const uses = done.uses.map((theirs, d): readonly Use[] => {
    const body = bodyOf(nth(s.shapes, d));
    return [...theirs, ...([0, 1] as const).map((side): Use => {
      const mine = theirs.filter((u) => u.side === side);
      const [x, y, z] = body.shoulder[side];
      const down = placedArm(body, side, [x, y - body.upper0, z], hanging(body, side), 0);
      const name = side === 0 ? "-left." : "-right.";
      const had = Object.fromEntries(Object.entries(nth(hands, d)).filter(([key]) => key.includes(name)));
      return { side, from: -Infinity, to: LOOSE, dials: (b, k) => blendPoses(had, { ...down, ...Object.assign({}, ...mine.filter((u) => b > u.from && b < u.to).map((u) => u.dials(b, k))) as Record<string, number> /* cast: `Object.assign` of dials (ADR-0071) */ }, ease(b / LOOSE)) };
    })];
  });
  return { ...done, spot, uses, active: done.active.map((is, d) => is || Math.hypot(nth(by, d).x, nth(by, d).z) > 0.01) };
}

function plan(s: SquareSet, from: Placements, danced: Danced): Called {
  const { steps } = danced;
  const lengths = lengthsOf(from, danced);
  const at = [0];
  for (const l of lengths) at.push(nth(at, at.length - 1) + l);
  const beats = nth(at, at.length - 1);
  const was = formationOf(from) ?? "squared-set";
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
  const ways: Way[] = step.figure === "promenade-out" || step.figure === "star-promenade" || step.figure === "file" ? [...roundTogether(s, from, danced, stops)] : step.figure === "up-and-back" ? [...upAndBack(s, from, danced, stops)] : all.map((d) => (inThar(from, danced.call.call) ? thars(s, from, danced, stops, d) : TAG_CALLS.has(danced.call.call) ? tagged(s, danced, stops, d) : step.figure === "grand-square" ? grandSquare(s, danced, stops, d) : step.figure === "sashay" ? sashayed(s, danced, stops, d) : step.figure === "ring" ? ringed(s, danced, stops, d) : danced.call.call === "do-paso" ? paso(s, from, danced, stops, d) : danced.call.call === "dixie-style" ? dixie(s, danced, stops, d) : danced.call.call === "dixie-grand" ? dixieGrand(s, danced, stops, d) : danced.call.call === "teacup-chain" ? { walk: cupWalk(s, danced, stops, d) } : LONG.has(danced.call.call) ? { walk: longWalk(s, danced, stops, d) } : step.figure === "chase" ? chased(s, danced, stops, d) : step.figure === "backtrack" ? (step.also === undefined ? backtracked([nth(start, d), nth(end, d)], beats) : partOf(step, d)?.figure === "walk-on" ? walksIn([nth(start, d), nth(end, d)], s.ring, beats) : turnsBack([nth(start, d), nth(end, d)], s.ring, beats)) : step.figure === "balance" ? rocked(nth(start, d), beats) : byTwos(danced) ? twos(s, danced, stops, d, from) : danced.call.call === "double-pass-thru" ? files(s, stops, d) : (GRANDS.has(danced.call.call) ? grand : straight)(s, from, danced, stops, d)));
  const give = (a: number, b: number, [ua, ub]: readonly [readonly Use[], readonly Use[]]) => { uses[a]?.push(...ua); uses[b]?.push(...ub); };
  const pathOf = (a: number, b: number, of: (beau: boolean) => Walk) => { ways[a] = { walk: of(true) }; ways[b] = { walk: of(false) }; };
  /** The hands they have before it, and the ones they have after: the call's own carry on from the one and into the other. */
  // Out of a circle that's `outOfCircle`'s to do.
  const [before, after] = [new Set(was === "circle" && step.figure !== "ring" ? [] : joinedIn(s, from)), new Set(joinedIn(s, danced.after))];
  for (const [a, b] of couples) {
    const [sa, sb] = [nth(s.shapes, a), nth(s.shapes, b)];
    const [from0, to0] = [[nth(start, a), nth(start, b)], [nth(end, a), nth(end, b)]] as const;
    if (inThar(from, danced.call.call)) continue;
    if (danced.call.call === "alamo-style") {
      const lefts = ({ pair, sides }: Joined) => pair[0] === Math.min(a, b) && pair[1] === Math.max(a, b) && sides[0] === 0 && sides[1] === 0;
      const had = [...before].some(lefts);
      ways[a] = { walk: alamo(s, [a, b], stops, had, a) };
      ways[b] = { walk: alamo(s, [a, b], stops, had, b) };
    } else if (step.figure === "courtesy-turn" && areFacing(from0)) {
      pathOf(a, b, (beau) => courtesyTurn(from0, to0, beau, beats, nth(nth(s.need, a), b) + 0.05));
      const arms = courtesyHold([sa, sb], (beat) => [nth(ways, a).walk(beat, 0, 0), nth(ways, b).walk(beat, 0, 0)], 1.3, beats - 0.8, 0);
      if (arms !== null) give(a, b, arms);
    } else if (step.figure === "walk-around") {
      // An arm turn's way round, wide enough to do it without an arm.
      const room = Math.max(passingClearance(sa, sb), nth(nth(s.need, a), b) + 0.05);
      pathOf(a, b, (beau) => {
        if (step.hand === "left") return allemande(room, beats, from0, to0, beau);
        const walk = allemande(room, beats, [flipped(from0[0]), flipped(from0[1])], [flipped(to0[0]), flipped(to0[1])], beau);
        return (beat, open, by1) => flipped(walk(beat, open, by1));
      });
    } else if (danced.call.call === "do-paso") {
      // The arms, one turn after the other; the Courtesy Turn's are below.
      steps.slice(0, 2).forEach((now, i) => { for (const pair of now.pairs) {
        const [him, her] = pair.map((k) => DANCERS.indexOf(k)).sort((x, y) => (x % 2) - (y % 2)) as [number, number] /* cast: a pair has two (ADR-0071) */;
        if (him !== a) continue;
        const [side, held] = [now.hand === "right" ? 1 : 0, armTurn(nth(s.shapes, him), nth(s.shapes, her))] as const;
        const [join, release] = [nth(at, i) + (i === 0 ? 1.5 : 1.3), nth(at, i + 1) - 1.1];
        const arm = (who: 0 | 1): readonly Use[] => [{ side, from: join - 1.2, to: release + 1, dials: turnArm(held.halves[who], join, release, side) }];
        give(him, her, [arm(0), arm(1)]);
      } });
    } else if (step.figure === "swing" || (step.figure === "arm-turn" && !FLUTTERS.has(danced.call.call))) {
      const hold = armTurn(sa, sb);
      const by = step.hand === "right" ? 1 : 0;
      // In a wave they're side by side with that hand already, and half round will do.
      const least = [...before].some(({ pair, sides }) => pair[0] === Math.min(a, b) && pair[1] === Math.max(a, b) && sides[0] === by && sides[1] === by) ? 0.9 * Math.PI
        // Round and round, about twice.
        : step.figure === "swing" ? 3.3 * Math.PI : undefined;
      pathOf(a, b, (beau) => {
        if (by === 0) return allemande(hold.apart, beats, from0, to0, beau, least);
        // From an Eight Chain Thru the two lanes go in side by side here, so they're quicker to part.
        const walk = allemande(hold.apart, beats, [flipped(from0[0]), flipped(from0[1])], [flipped(to0[0]), flipped(to0[1])], beau, least, was === "eight-chain-thru" ? (step.figure === "swing" ? 3.4 : 4) : undefined, was === "eight-chain-thru" && step.figure === "swing");
        return (beat, open, by1) => flipped(walk(beat, open, by1));
      });
      const arm = (who: 0 | 1): readonly Use[] => [{ side: by, from: JOIN - 1.2, to: releaseIn(beats) + 1, dials: turnArm(hold.halves[who], JOIN, releaseIn(beats), by) }];
      // By that hand already, as in a wave: it slides up to the forearm, and nobody lets go.
      const had = [...before].find(({ pair, sides }) => pair[0] === Math.min(a, b) && pair[1] === Math.max(a, b) && sides[0] === by && sides[1] === by);
      if (had) {
        before.delete(had);
        const slide = (who: 0 | 1): readonly Use[] => arm(who).map((u) => ({ ...u, from: -Infinity, dials: slidingUp(who === 0 ? sa : sb, nth(standingHands(s, from), who === 0 ? a : b), u.dials, JOIN, by) }));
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
  const often = (times: number) => Array.from({ length: Math.ceil(beats * times) + 1 }, (_, i) => i / times);
  const [checks, closely] = [often(6), often(20)];
  const own = (i: number, j: number) => stars.some(({ pair }) => pair.includes(i) && pair.includes(j));
  const away = (p: Spot, q: Spot) => Math.hypot(p.x - q.x, p.z - q.z);
  // Nobody has to be further apart than they stand before the call and after it.
  const room = all.map((i) => all.map((j) => (own(i, j) ? 0 : Math.min(nth(nth(s.need, i), j) + 0.03, away(nth(start, i), nth(start, j)) - 1e-6, away(nth(end, i), nth(end, j)) - 1e-6))));
  const shortBy = (open: number, aside: number, stop: number, when = checks) => {
    let worst = 0;
    for (const beat of when) {
      const now = ways.map((w) => w.walk(beat, open, aside));
      for (const i of all) for (let j = i + 1; j < 8; j++) worst = Math.max(worst, nth(nth(room, i), j) - away(nth(now, i), nth(now, j)));
      if (worst >= stop) break;
    }
    return worst;
  };
  let [open, aside, short] = [0, 0, shortBy(0, 0, Infinity)];
  // Those who are dancing first; then whoever's standing by steps back too.
  // A Ladies Chain is as tight as any call there is: the last two centimeters would take half the floor.
  const enough = danced.call.call === "ladies-chain" ? 0.055 : 0;
  // Going over somebody while the other line does too, with six beats for it, they may need more.
  const widest = danced.steps.some(({ figure }) => figure === "trade-over") ? 2.1701 : danced.steps.some(({ figure }) => figure === "cross-run") ? 1.4001 : 1.0001;
  for (const all8 of [false, true]) for (let by = 0.05; short > enough && by <= widest; by += 0.05) { const now = shortBy(by, all8 ? by : 0, short); if (now < short) [open, aside, short] = [by, all8 ? by : 0, now]; }
  // Two going by each other quickly can be too near between one look and the next, so it's looked at closely before it's settled.
  if (short <= enough) for (let by = open + 0.05; by <= widest; by += 0.05) {
    if (shortBy(open, aside, enough + 0.01, closely) <= enough + 0.01) break;
    if (shortBy(by, aside === 0 ? 0 : by, enough + 1e-9) <= enough) [open, aside] = [by, aside === 0 ? 0 : by];
  }
  const spot = (d: number, beat: number) => nth(ways, d).walk(beat, open, aside);

  const hold = (a: number, b: number, sides: readonly [0 | 1, 0 | 1], up: boolean, join: number, release: number, grip?: Joined["grip"], lift = UP) => {
    const dials = holding([nth(s.shapes, a), nth(s.shapes, b)], sides, up, (beat) => [spot(a, beat), spot(b, beat)], join, release, grip, lift);
    const arm = (who: 0 | 1): readonly Use[] => [{ side: sides[who], from: join - lift, to: release + lift, dials: dials[who] }];
    give(a, b, [arm(0), arm(1)]);
  };
  const grows: ((beat: number) => number)[] = all.map(() => () => 0);
  /** An arch over whoever's `under` it: as they are if they can, and if not, taller and longer in the arm, or letting go, at even odds (ADR-0028, ADR-1038). */
  const arch = (two: readonly [number, number], sides: readonly [0 | 1, 0 | 1], under: readonly number[], over: (beat: number) => { readonly x: number; readonly z: number }, lift: Lift, ahead: readonly [boolean, boolean], letGo: () => void, had?: Joined["grip"], keep?: Joined["grip"]) => {
    const shapes = [nth(s.shapes, two[0]), nth(s.shapes, two[1])] as const;
    const where = (b: number): readonly [Spot, Spot] => [spot(two[0], b), spot(two[1], b)];
    // As tall as they'll be by when their hands are up, and themselves again soon after they're down.
    const [begins, ends] = [Math.max(0, lift.take - 0.4), Math.min(beats, lift.leave + 0.4)];
    const worn = (b: number) => ease((b - begins) / (lift.up - begins)) * ease((ends - b) / (ends - lift.down));
    const attempt = (by: number) => {
      const change = (k: number) => { const shape = nth(s.shapes, k); return growBody(shape, under.includes(k) ? -by : by).body.height - shape.body.height; };
      const [changes, below] = [two.map(change), under.map(change)];
      const grown = (who: 0 | 1, b: number) => nth(changes, who) * worn(b);
      const top = (b: number) => Math.max(...under.map((k, n) => topOf(nth(s.shapes, k)) + nth(below, n) * worn(b)));
      const dials = lifted(shapes, sides, where, (b) => ({ ...over(b), top: top(b) }), lift, ahead, grown);
      const heads = [...new Set([...two, ...under])].map((k) => ({ shape: nth(s.shapes, k), at: (b: number) => spot(k, b), grow: (b: number) => change(k) * worn(b) }));
      return { by, dials, change, ...strain(shapes, sides, dials, where, grown, heads, lift) };
    };
    let best = attempt(0);
    if (!asTheyAre(best)) {
      if (tossed(danced, s, two[0]) < 0.5) { letGo(); return; }
      // Half of what they may, if that's enough. It's only tried twice, because it's worked out as the call starts.
      for (let by = TALLER / 2; by <= TALLER && !(best.stretch <= 2 && best.brush <= 0.07); by += TALLER / 2) { const now = attempt(by); if (now.stretch + 12 * now.brush < best.stretch + 12 * best.brush - 0.05) best = now; }
    }
    const { by, dials, change } = best;
    if (by > 0) for (const k of new Set([...two, ...under])) grows[k] = (b) => change(k) * worn(b);
    // Out of a hand they already have, and into one they keep.
    const [out, into] = [had, keep].map((grip) => grip && holding(shapes, sides, false, where, -Infinity, Infinity, grip));
    const arm = (who: 0 | 1): readonly Use[] => [{ side: sides[who], from: had ? -Infinity : lift.take - UP, to: keep ? Infinity : lift.leave + UP, dials: (b, d) => {
      const up = dials[who](Math.min(beats, Math.max(0, b)), d);
      if (out && b < 0.7) return blendPoses(out[who](b, d), up, ease(b / 0.7));
      return into && b > beats - 0.7 ? blendPoses(up, into[who](b, d), ease((b - beats + 0.7) / 0.7)) : up;
    } }];
    give(two[0], two[1], [arm(0), arm(1)]);
  };
  // In a tag there's nobody's hand till they stop.
  if (!TAG_CALLS.has(danced.call.call)) steps.forEach((step, i) => { for (const now of partsOf(step)) {
    const byHand = now.figure === "hinge" || now.figure === "cast" || now.figure === "trade-ahead" || now.figure === "coordinate" || now.figure === "slide-trade";
    if (!(inTwos(now.figure) || byHand || HAND_IN_HAND.has(now.figure)) || now.figure === "run" || now.figure === "single-circle") continue;
    const couple = HAND_IN_HAND.has(now.figure) || now.figure === "bend" || now.figure === "wheel" || now.figure === "circulate";
    // Stepping to a wave and turning in it is one hand, not two.
    if (now.figure === "step-to-wave" && steps[i + 1]?.figure === "wave-turn") continue;
    const first = i > 0 && steps[i - 1]?.figure === "step-to-wave" ? i - 1 : i;
    const [a0, b0] = [nth(at, first), nth(at, i + 1)];
    // In an Extend it's taken as they get there. Taken on the way, an elbow could turn over.
    // Out of a tag's wave they've let go of the hands they had first.
    const [join, release] = [danced.call.call === "extend" ? b0 : danced.call.call === "scoot-back" && first === 0 ? a0 + 2 : danced.call.call === "follow-your-neighbor" || now.figure === "slide-trade" ? a0 + 2.4 : now.figure === "coordinate" ? a0 + 0.45 * (b0 - a0) : a0 + (couple ? 0.8 : (now.figure === "wave-turn" || byHand) && first === i ? 0.75 : 1.2), now.figure === "trade-ahead" ? a0 + 0.42 * (b0 - a0) : now.figure === "coordinate" ? a0 + 0.62 * (b0 - a0) : b0 - 0.75];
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
  // All the way round a circle, or in a Balance, they have both hands, from when they're in reach; and into an Alamo ring the left, and the right as they get there.
  if (step.figure === "ring" || step.figure === "balance" || step.figure === "up-and-back" || danced.call.call === "alamo-style") for (const j of [...after]) {
    const had = [...before].find(({ pair, sides }) => pair[0] === j.pair[0] && pair[1] === j.pair[1] && sides[0] === j.sides[0] && sides[1] === j.sides[1]);
    if (had) before.delete(had);
    after.delete(j);
    hold(j.pair[0], j.pair[1], j.sides, j.up, had ? -Infinity : danced.call.call === "alamo-style" && j.sides[0] === 1 ? beats - 0.5 : 1.5, Infinity, j.grip);
  }
  if (step.figure === "star-promenade") for (const two of step.pairs) for (const others of step.pairs) {
    // The boys' left hands across the middle, two and two, or the girls' right; and they have them already if they've stayed in their star.
    const by = step.hand === "right" ? 1 : 0;
    const [a, b] = [DANCERS.indexOf(two[by]), DANCERS.indexOf(others[by])];
    const [p, q] = [nth(start, a), nth(start, b)];
    if (a >= b || Math.hypot(p.x + q.x, p.z + q.z) > 0.5) continue;
    const had = starHand(before, a, b, by);
    if (had) before.delete(had);
    hold(a, b, [by, by], true, had ? -Infinity : 1.8, beats - 2.4, had?.grip);
  }
  if (step.figure === "promenade-out" || step.figure === "star-promenade") for (const [k, l] of step.pairs) {
    // Out of a two-faced line they have each other's hand already.
    const [a, b] = [DANCERS.indexOf(k), DANCERS.indexOf(l)];
    const had = [...before].find(({ pair, sides }) => (pair[0] === a && pair[1] === b && sides[0] === 1 && sides[1] === 0) || (pair[0] === b && pair[1] === a && sides[0] === 0 && sides[1] === 1));
    // And keep it if they're to keep walking.
    const keep = [...after].find(({ pair, sides }) => (pair[0] === a && pair[1] === b && sides[0] === 1 && sides[1] === 0) || (pair[0] === b && pair[1] === a && sides[0] === 0 && sides[1] === 1));
    if (had) before.delete(had);
    if (keep) after.delete(keep);
    const [low, high, sides] = a < b ? [a, b, [1, 0]] as const : [b, a, [0, 1]] as const;
    hold(low, high, sides, false, had ? -Infinity : 0.8 + (was === "rlg-circle" ? 1 : 0), keep ? Infinity : beats - 0.8, had?.grip ?? keep?.grip);
  }
  // Couples, and whole lines, go up hand in hand.
  if (step.figure === "up-and-back" && was !== "circle") for (const a of all) for (const b of all) {
    const [p, q] = [nth(start, a), nth(start, b)];
    const left = (q.x - p.x) * Math.cos(p.yaw) - (q.z - p.z) * Math.sin(p.yaw);
    if (left > 0 && left < 2.2 * s.near && Math.abs((q.x - p.x) * Math.sin(p.yaw) + (q.z - p.z) * Math.cos(p.yaw)) < 0.1 && Math.cos(p.yaw - q.yaw) > 0.9 && moves(step, a)) hold(a, b, [0, 1], false, 0.9, beats - 0.9);
  }
  // A star's hands are dealt with where the star is, below.
  const [held, kept] = [new Set(before), new Set(after)];
  if (step.figure === "hand-star") {
    const [was0, will0] = [inStar(from), inStar(danced.after)];
    if (was0 !== null && (was0 === "boys") === (step.hand === "left")) before.clear();
    if (will0 !== null) after.clear();
  }
  if (inThar(from, danced.call.call)) {
    const allemande = allemandeIn(s, from, danced, at);
    if (allemande !== null) {
      const { by, times } = allemande;
      by.uses.forEach((mine, d) => { uses[d]?.push(...mine.filter((u) => u.from < by.beats).map((u) => ({ side: u.side, from: u.from / times, to: u.to / times, dials: (b: number, k: number) => u.dials(b * times, k) }))); });
      before.clear();
    }
    const find = (set: Set<Joined>, a: number, b: number) => { const j = [...set].find(({ pair }) => pair[0] === Math.min(a, b) && pair[1] === Math.max(a, b)); if (j) set.delete(j); return j; };
    const last = nth(steps, steps.length - 1);
    const side = last.hand === "left" ? 0 : 1;
    if (last.figure === "arm-turn") for (const [k, l] of last.pairs) {
      const [a, b] = [DANCERS.indexOf(k), DANCERS.indexOf(l)].sort((x, y) => x - y) as [number, number] /* cast: a pair has two (ADR-0071) */;
      const [had, keep] = [allemande === null ? find(before, a, b) : undefined, find(after, a, b)];
      hold(a, b, [side, side], true, had ? -Infinity : nth(at, steps.length - 1) + 0.7, keep ? Infinity : beats - 1.8, had?.grip ?? keep?.grip);
    }
    // Out of the arms they've turned by, and the new four's hands into the star.
    if (last.figure === "spin-star") {
      const [turns, t1] = [nth(steps, 0), nth(at, 1)];
      const arm = turns.hand === "left" ? 0 : 1;
      for (const [k, l] of turns.pairs) { const [a, b] = [DANCERS.indexOf(k), DANCERS.indexOf(l)].sort((x, y) => x - y) as [number, number] /* cast: a pair has two (ADR-0071) */; hold(a, b, [arm, arm], true, -Infinity, t1 - 0.5, find(before, a, b)?.grip); }
      for (const [k, l] of last.pairs) { const [a, b] = [DANCERS.indexOf(k), DANCERS.indexOf(l)].sort((x, y) => x - y) as [number, number] /* cast: as above (ADR-0071) */; hold(a, b, [side, side], true, t1 + 0.9, Infinity, find(after, a, b)?.grip); }
    }
    // The star's hands stay in it for a Slip the Clutch.
    if (last.figure === "slip") for (const j of [...before]) {
      const kept = [...after].find(({ pair }) => pair[0] === j.pair[0] && pair[1] === j.pair[1]);
      if (kept === undefined) continue;
      before.delete(j);
      after.delete(kept);
      hold(j.pair[0], j.pair[1], j.sides, true, -Infinity, Infinity, j.grip);
    }
  }
  // The rest they let go of as it starts, or take as it ends.
  // A Grand's first hand from a wave is the one they have, until they're round and stepping by.
  for (const { pair: [a, b], sides, up, grip } of before) {
    const theirs = danced.call.call === "right-and-left-grand" && inRightHands(from) && step.pairs.some((p) => partnerIn({ ...step, pairs: [p] }, a) === b);
    if (!theirs) { hold(a, b, sides, up, -Infinity, 0, grip, easy(beats)); continue; }
    const [him, her] = a % 2 === 0 ? [a, b] : [b, a];
    const [p, q] = [nth(start, him), nth(start, her)];
    // Halfway from his place on the ring to hers, which is where the first hand is.
    const middle = ringAngle((slotOf(step.after[nth(DANCERS, him)]) ?? 0) - 0.5);
    hold(a, b, sides, up, -Infinity, walksOn(wheelRound(p, q, middle)) ? LETS_GO : outOf(from) + 0.4, grip, UP);
  }
  for (const { pair: [a, b], sides, up, grip } of after) hold(a, b, sides, up, beats, Infinity, grip, easy(beats));
  steps.forEach((now, i) => {
    if (now.figure === "box") for (const pair of now.pairs) {
      // Right hands, and up over her as she turns beneath them.
      const [him, her] = pair.map((k) => DANCERS.indexOf(k)).sort((x, y) => (x % 2) - (y % 2)) as [number, number] /* cast: a pair has two (ADR-0071) */;
      // In a wave they have that hand already.
      const had = [...before].find((j) => j.pair[0] === Math.min(him, her) && j.pair[1] === Math.max(him, her) && j.sides[0] === 1 && j.sides[1] === 1);
      if (had) before.delete(had);
      const usual = boxLift(nth(at, i + 1) - nth(at, i));
      const lift = had ? { ...usual, take: 0 } : usual;
      arch([him, her], [1, 1], [her], (b) => spot(her, b), lift, [true, true], () => {
        if (had) hold(him, her, [1, 1], true, -Infinity, 0.4, had.grip); else hold(him, her, [1, 1], false, lift.take, lift.up - 0.4);
        hold(him, her, [1, 1], false, lift.down + 0.4, lift.leave);
      }, had?.grip);
    }
    if (now.figure === "trade" && danced.call.call === "california-twirl") for (const pair of now.pairs) {
      const [him, her] = pair.map((k) => DANCERS.indexOf(k)).sort((x, y) => (x % 2) - (y % 2)) as [number, number] /* cast: as above (ADR-0071) */;
      // In a two-faced line they have that hand already, and have it again after.
      const same = (j: Joined) => j.pair[0] === Math.min(him, her) && j.pair[1] === Math.max(him, her);
      const [had, keep] = [[...before].find(same), [...after].find(same)];
      const lift = { take: had ? 0 : 0.7, up: 1.55, down: 2.45, leave: keep ? beats : 3.3 };
      arch([him, her], [1, 0], [her], (b) => spot(her, b), lift, [false, false], () => {
        if (had) hold(him, her, [1, 0], false, -Infinity, 0.4, had.grip); else hold(him, her, [1, 0], false, 0.7, 1);
        if (keep) hold(him, her, [1, 0], false, beats - 0.4, Infinity, keep.grip); else hold(him, her, [1, 0], false, 3, 3.3);
      }, had?.grip, keep?.grip);
      if (had) before.delete(had);
      if (keep) after.delete(keep);
    }
    if (now.figure === "dive") {
      const arches = now.pairs.map(([, k]) => DANCERS.indexOf(k));
      const nearest = (a: number, among: readonly number[]) => [...among].filter((k) => k !== a).sort((m, n) => apart(nth(start, m), nth(start, a)) - apart(nth(start, n), nth(start, a)));
      for (const a of arches) {
        const mate = nearest(a, arches).find((k) => Math.cos(nth(start, k).yaw - nth(start, a).yaw) > 0.9);
        if (mate === undefined || mate < a) continue;
        const [p, q] = [nth(start, a), nth(start, mate)];
        const sides = (q.x - p.x) * Math.cos(p.yaw) - (q.z - p.z) * Math.sin(p.yaw) > 0 ? [0, 1] as const : [1, 0] as const;
        const two = now.pairs.filter(([, k]) => [a, mate].includes(DANCERS.indexOf(k))).map(([k]) => DANCERS.indexOf(k));
        // Without the arch they go by outside just the same.
        arch([a, mate], sides, two, (b) => ({ x: (spot(a, b).x + spot(mate, b).x) / 2, z: (spot(a, b).z + spot(mate, b).z) / 2 }), { take: UP, up: 1.3, down: 2.8, leave: 4 - UP }, [false, false], () => { /* nothing to let go of */ });
      }
    }
    if (now.figure === "hand-star") {
      const by = now.hand === "left" ? 0 : 1;
      for (const [k, l] of now.pairs) {
        const [a, b] = [DANCERS.indexOf(k), DANCERS.indexOf(l)].sort((x, y) => x - y) as [number, number] /* cast: a pair has two (ADR-0071) */;
        const [had, keep] = [inStar(from) === null ? undefined : starHand(held, a, b, by), inStar(danced.after) === null ? undefined : starHand(kept, a, b, by)];
        hold(a, b, [by, by], true, had ? -Infinity : nth(at, i) + STAR_IN, keep ? Infinity : nth(at, i + 1) - STAR_IN + 0.2, had?.grip ?? keep?.grip);
      }
    }
    if (now.figure === "star") for (const [k, l] of now.pairs) hold(DANCERS.indexOf(k), DANCERS.indexOf(l), [1, 1], true, nth(at, i) + 2.4, nth(at, i + 1) - 2);
    if (now.figure === "arm-turn" && FLUTTERS.has(danced.call.call)) {
      // By that arm all the way round, and whoever they've picked up by the other hand.
      const [by, long] = [now.hand === "left" ? 0 : 1, nth(at, 2)] as const;
      for (const [k, l] of now.pairs) hold(DANCERS.indexOf(k), DANCERS.indexOf(l), [by, by], true, 0.24 * long, 0.76 * long);
      for (const [k, l] of nth(steps, 1).pairs) hold(DANCERS.indexOf(k), DANCERS.indexOf(l), now.hand === "left" ? [1, 0] : [0, 1], false, 0.8 * long, long - 0.75);
    }
    // The two in a Teacup Chain's star, and each arm turn between.
    if (now.figure === "cup-star" || (now.figure === "arm-turn" && danced.call.call === "teacup-chain")) for (const part of partsOf(now)) for (const [k, l] of part.pairs) {
      const by = part.hand === "left" ? 0 : 1;
      const [a, b] = [DANCERS.indexOf(k), DANCERS.indexOf(l)];
      hold(Math.min(a, b), Math.max(a, b), [by, by], true, nth(at, i) + (now.figure === "cup-star" ? 2.3 : 0.7), nth(at, i + 1) - (now.figure === "cup-star" ? 2.3 : 0.7), undefined, now.figure === "cup-star" ? 1.2 : UP);
    }
    // Four in a star of their own, two and two across it.
    if (now.figure === "gear") for (const part of partsOf(now)) for (const [m, n] of [[0, 2], [1, 3]] as const) {
      const [k, l] = [part.alone?.[m], part.alone?.[n]];
      if (k === undefined || l === undefined) continue;
      const by = part.hand === "left" ? 0 : 1;
      const [a, b] = [DANCERS.indexOf(k), DANCERS.indexOf(l)];
      hold(Math.min(a, b), Math.max(a, b), [by, by], true, nth(at, i) + 0.8, nth(at, i + 1) - 0.8);
    }
    // Arm in arm for the turn in the middle of a Scoot Back.
    if (now.figure === "scoot") for (const [k, l] of now.pairs) { const by = now.hand === "left" ? 0 : 1; hold(DANCERS.indexOf(k), DANCERS.indexOf(l), [by, by], true, nth(at, i) + 1.9, nth(at, i + 1) - 1.9); }
    // Both hands, his left in her right and the other way about.
    if (now.figure === "single-circle") for (const [k, l] of now.pairs) for (const sides of [[0, 1], [1, 0]] as const) hold(DANCERS.indexOf(k), DANCERS.indexOf(l), sides, false, nth(at, i) + 0.8, nth(at, i + 1) - 0.4);
    if (now.figure === "circle") {
      // All four of them hand in hand, each one's left in the next one's right; and he lets go in front, to open it out.
      const b1 = nth(at, i + 1);
      for (const a of all) for (const b of all) {
        const [p, q] = [spot(a, b1), spot(b, b1)];
        const beside = Math.abs((q.x - p.x) * Math.sin(p.yaw) + (q.z - p.z) * Math.cos(p.yaw)) < 0.2 && Math.cos(p.yaw - q.yaw) > 0.9 && apart(p, q) < 2.2 * s.near && (q.x - p.x) * Math.cos(p.yaw) - (q.z - p.z) * Math.sin(p.yaw) > 0;
        if (beside) hold(a, b, [0, 1], false, 0.9, b1 - 0.5);
      }
    }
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
  return { beats, spot, uses, stars, pulls, open, short, grow: (d, b) => nth(grows, d)(b), active: all.map((d) => aside > 0 || steps.some((x) => moves(x, d))) };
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
  "courtesy-turn": "Courtesy Turn", "ladies-chain": "Ladies Chain", "chain-down-the-line": "Chain Down the Line", flutterwheel: "Flutterwheel", "reverse-flutterwheel": "Reverse Flutterwheel",
  "sweep-a-quarter": "Sweep a Quarter", "wheel-around": "Wheel Around", "reverse-wheel-around": "Reverse Wheel Around", "first-couple-go-left": "First Couple Go Left", "circle-to-a-line": "Circle to a Line",
  cloverleaf: "Cloverleaf", separate: "Separate", "split-two": "Split Two",
  "single-hinge": "Hinge", "couples-hinge": "Couples Hinge", "scoot-back": "Scoot Back", recycle: "Recycle", "spin-the-top": "Spin the Top", "cast-off-three-quarters": "Cast Off 3/4",
  fold: "Fold", "cross-fold": "Cross Fold", "cross-run": "Cross Run", "centers-in": "Centers In",
  "tag-the-line": "Tag the Line", "three-quarter-tag": "Three-Quarter Tag", "half-tag": "Half Tag", "quarter-tag": "Quarter Tag",
  "allemande-right": "Allemande Right", "single-circle-to-a-wave": "Single Circle to a Wave", "circle-left": "Circle Left", "circle-right": "Circle Right",
  "alamo-style": "Allemande Left, Alamo Style", balance: "Balance",
  "right-hand-star": "Right Hand Star", "left-hand-star": "Left Hand Star", "forward-and-back": "Forward and Back",
  backtrack: "Backtrack", "wrong-way-promenade": "Wrong Way Promenade", "star-promenade": "Star Promenade", "single-file-promenade": "Single File Promenade",
  "grand-square": "Grand Square", "weave-the-ring": "Weave the Ring", "wrong-way-grand": "Wrong Way Grand", swing: "Swing",
  "arm-turn": "Arm Turn", "ladies-in-men-sashay": "Ladies In, Men Sashay", "dosado-to-a-wave": "Dosado to a Wave",
  "walk-and-dodge": "Walk and Dodge", "turn-thru": "Turn Thru", "left-turn-thru": "Left Turn Thru", "eight-chain-thru": "Eight Chain Thru", "spin-chain-thru": "Spin Chain Thru", "dixie-style": "Dixie Style to a Wave",
  "do-paso": "Do Paso", "walk-around-the-corner": "Walk Around the Corner", "see-saw": "See Saw",
  "allemande-thar": "Allemande Thar", "wrong-way-thar": "Wrong Way Thar", "slip-the-clutch": "Slip the Clutch", "acey-deucey": "Acey Deucey", "explode-the-wave": "Explode the Wave", "trade-the-wave": "Trade the Wave", "fan-the-top": "Fan the Top", "chase-right": "Chase Right",
  "grand-swing-thru": "Grand Swing Thru", "follow-your-neighbor": "Follow Your Neighbor", "triple-scoot": "Triple Scoot", "track-2": "Track 2", "linear-cycle": "Linear Cycle", "peel-off": "Peel Off", "peel-the-top": "Peel the Top", "explode-and": "Explode and", "load-the-boat": "Load the Boat", "crossfire": "Crossfire", "coordinate": "Coordinate", "dixie-grand": "Dixie Grand", "diamond-circulate": "Diamond Circulate", "flip-the-diamond": "Flip the Diamond", "cut-the-diamond": "Cut the Diamond", "all-8-spin-the-top": "All 8 Spin the Top", "ping-pong-circulate": "Ping Pong Circulate", "relay-the-deucey": "Relay the Deucey", "spin-chain-the-gears": "Spin Chain the Gears", "teacup-chain": "Teacup Chain", "spin-chain-and-exchange-the-gears": "Spin Chain and Exchange the Gears", "and-spread": "& Spread", "and-roll": "& Roll",
  "shoot-the-star": "Shoot the Star", "shoot-the-star-full-around": "Shoot the Star, Full Around",
};
/** What there's a left-handed one of, with "Left" in front. */
export const LEFTS: ReadonlySet<SquareCall["call"]> = new Set<SquareCall["call"]>(["ocean-wave", "touch-a-quarter", "dosado"]);
/** How many hands of an Eight Chain Thru, which has its own name when it's all of them. */
const HANDS = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Thru"] as const;
const QUARTERS = ["", " a Quarter", " Halfway", " Three Quarters", "", " Once and a Quarter", " Once and a Half", " Once and Three Quarters", " Twice"] as const;
const FACE = { in: "Face In", out: "Face Out", left: "Face Left", right: "Face Right" } as const;
export const callName = ({ call, who, count, way, into, face, with: whom }: SquareCall): string => into === "walking" ? `${call === "promenade" ? "Promenade" : NAMES[call]}, Keep Walking` : way === "left" && call === "grand-swing-thru" ? "Grand Left Swing Thru" : way === "left" && LEFTS.has(call) ? `Left ${NAMES[call]}` : call === "eight-chain-thru" ? `Eight Chain ${nth(HANDS, count ?? 8)}` : call === "arm-turn" && whom !== undefined ? `Turn Your ${whom === "corner" ? "Corner" : "Partner"} by the ${way === "left" ? "Left" : "Right"}` : call === "arm-turn" ? `Turn by the ${way === "left" ? "Left" : "Right"}${nth(QUARTERS, count ?? 4)}` : call === "swing" && whom !== undefined ? `Swing Your ${whom === "corner" ? "Corner" : "Partner"}` : (call === "promenade" || call === "wrong-way-promenade") && who !== "all" ? `${call === "promenade" ? "Promenade" : NAMES[call]}${nth(QUARTERS, count ?? 4)}` : call === "tag-the-line" && face !== undefined ? `${NAMES[call]}, ${FACE[face]}` : call === "separate" ? `Separate, Around ${String(count ?? 1)} to ${into === undefined ? "a Line" : "the Middle"}`
  : call === "first-couple-go-left" ? (way === "right" ? "First Couple Go Right, Next Go Left" : "First Couple Go Left, Next Go Right") : `${NAMES[call]}${call === "square-thru" || call === "left-square-thru" ? ` ${String(count ?? 4)}` : call === "circle-left" || call === "circle-right" || call === "right-hand-star" || call === "left-hand-star" ? nth(QUARTERS, count ?? 4) : ""}`;
/** A call as the caller says it. */
/** In a line the outsides are the ends. */
const whose = ({ call, who }: SquareCall) => ((call === "circulate" || call === "fold" || call === "cross-fold" || call === "run" || call === "cross-run" || call === "trade") && who === "outsides" ? "ends" : who);
export const saying = (c: SquareCall): string => (c.call === "ladies-in-men-sashay" ? (c.who === "boys" ? "Men In, Ladies Sashay" : "Ladies In, Men Sashay") : c.call === "walk-and-dodge" && (c.who === "boys" || c.who === "girls") ? (c.who === "boys" ? "Boys Walk, Girls Dodge" : "Girls Walk, Boys Dodge") : c.call === "teacup-chain" ? `${c.who === "heads" ? "Head" : "Side"} Ladies Center, Teacup Chain` : c.call === "grand-square" ? `${c.who === "heads" ? "Heads" : "Sides"} Face, Grand Square` : c.call === "ladies-chain" && c.who === "girls" ? "Four Ladies Chain" : c.who === "all" ? callName(c) : `${whose(c)[0]?.toUpperCase() ?? ""}${whose(c).slice(1)} ${callName(c)}`);

/** How long a call takes, from here (beats). */
export const beatsOf = (from: Placements, danced: Danced): number => lengthsOf(from, danced).reduce((a, b) => a + b, 0);
