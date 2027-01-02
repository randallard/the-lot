/**
 * 🧪 What each part of a call wants of a dancer's thumbs (2026-12-30, exploratory). It's read off what square-one says they do, so there's next to nothing here for any one call. Pure.
 */
import { goingRound, partsIn, startOf, type CallStep, type Danced, type Part, type Placement, type SquareDancer, type SquareSet } from "square-one";
import { GRANDS, lengthsOf } from "../dance/called";
import { doDrawn, isOnFloor, match, pointsFor, type Drawn } from "./cue";
import { didOf, NO_STRAY, type Stray } from "./did";
import { goingOf, movedOn, since, type Point, type Side, type Stroke } from "./thumbs";

export interface Want {
  /** Whichever hands will do. With none, either side of the page will. */
  readonly hands: readonly Side[];
  /** A slide is facing the same way all along; to a thumb it's what a quarter turn is, as the call says which. */
  readonly act: "wait" | "ahead" | "back" | "slide" | "give" | "turn";
  readonly way: Side;
  readonly half: boolean;
}
/** Beats from the start of the call. */
export interface Asked { readonly from: number; readonly to: number; readonly want: Want; /** What they've chosen to do for it, if it isn't what he suggests. */ readonly drawn?: Drawn }

/** How far they go ahead and to their left, as they stand when it starts. */
function goes(from: Placement, to: Placement): { readonly ahead: number; readonly left: number } {
  const [x, y, a] = [to.x - from.x, to.y - from.y, (from.facing * Math.PI) / 180];
  return { ahead: x * Math.cos(a) + y * Math.sin(a), left: y * Math.cos(a) - x * Math.sin(a) };
}
/**
 * How far they turn that they'd think of as turning, more than nothing to the left. Going round with the ring isn't: a Right and Left Grand is right, left, right, left, and a promenade's a walk.
 * Setting off round it from a standstill, as in a Separate, is.
 */
function turned(turns: Part["turns"], walking: boolean): number {
  const sum = (some: Part["turns"]): number => some.reduce((n, t) => n + t.by, 0);
  const own = turns.filter((t) => t.round !== "set");
  const [ring, rest, net] = [sum(turns) - sum(own), sum(own), sum(turns)];
  if (ring !== 0 && (own.length === 0 ? walking || Math.abs(ring) <= 90 : rest === 0 && own.every((t) => t.round === "self" || t.round === "couple"))) return 0;
  // On the diagonal, all it does is face them to whoever's next round the ring.
  if (own.length > 0 && own.every((t) => t.round === "self") && Math.abs(rest) % 90 !== 0) return 0;
  if (net === 0) return turns[0]?.by ?? 0; // There and back again is still a turn: the first of them is what they start with.
  return net;
}
/** Round somebody by the arm, or as a couple with a courtesy turn, is always half or more to look at. How far it leaves them turned can be a quarter, as they start by facing whoever it is. */
const ROUND: ReadonlySet<CallStep["figure"] | undefined> = new Set<CallStep["figure"] | undefined>(["arm-turn", "courtesy-turn"]);
/** `walking` is whether everybody's already going round the ring. */
export function wantOf({ turns, hands, flow }: Part, from: Placement, to: Placement, walking = false, figure?: CallStep["figure"], grand = false): Want {
  // She turns in beside him, and they face in at home, but a promenade's still only a walk. A Grand is only hands, however far round the first of them takes them.
  const by = grand || figure === "promenade" || figure === "promenade-out" ? 0 : turned(turns, walking);
  // Turning as a couple there's a hold and not a hand to give, and which of theirs is seen in it depends on the call: either will do.
  const given: readonly Side[] = hands.length > 0 && (turns.some((t) => t.round === "couple") || (turns.some((t) => t.round === "set") && hands.some((h) => h.with === "beside"))) ? ["left", "right"] : [...new Set(hands.map((h) => h.hand))];
  const round = by === 0 && turns.some((t) => t.round === "set");
  const { ahead, left } = goes(from, to);
  const aside = Math.abs(left) > Math.abs(ahead) + 0.01;
  // Behind somebody and up on their other side is a slide, and so is a couple's veer. Stepping up to somebody to take hands isn't.
  // Hands joined in a ring, they face in all the way round, and what they feel is going sideways: Circle Left goes left, though it turns them to the right.
  // Two of them with both hands joined are a ring as well, though square-one has them going forward.
  const two = turns.length > 0 && new Set(hands.filter((h) => h.with === "partner").map((h) => h.hand)).size === 2 && turns.every((t) => t.round === "partner");
  const going = two ? (by < 0 ? "left" : "right") : flow.start;
  const sideways = going === "left" || going === "right";
  const slides = sideways || (aside && !round && ((flow.start === "back" && flow.end === "forward") || hands.some((h) => h.with === "beside")));
  const act = by !== 0 && !(sideways && (two || turns.some((t) => t.round === "set" || t.round === "four"))) ? "turn" : slides ? "slide" : given.length === 1 || (given.length > 0 && !round) ? "give" : flow.start === "still" ? "wait" : flow.start === "back" ? "back" : "ahead";
  return { hands: given, act, way: act === "slide" ? (sideways ? going : left > 0 ? "left" : "right") : by > 0 ? "left" : "right", half: act === "turn" && (Math.abs(by) > 90 || ROUND.has(figure)) };
}
/** Whether one goes on into the next, with nothing new for a thumb to do. */
const goesOn = (a: Want, b: Want): boolean => a.act === b.act && (a.act === "wait" || a.act === "ahead" || a.act === "give") && a.hands.join() === b.hands.join();
export function askedOf(at: SquareSet, danced: Danced, me: SquareDancer): readonly Asked[] {
  const parts = partsIn(at, danced, me);
  const long = lengthsOf(at, danced);
  const asked: Asked[] = [];
  let [from, stood] = [0, startOf(at, danced.call)];
  danced.steps.forEach(({ after, figure }, k) => {
    const [part, beats] = [parts[k], long[k]];
    if (part === undefined || beats === undefined) throw new RangeError(`askedOf: no part ${String(k)} for ${me}`);
    const want = wantOf(part, stood[me], after[me], goingRound(stood) !== 0, figure, GRANDS.has(danced.call.call));
    const last = asked.at(-1);
    if (last !== undefined && goesOn(last.want, want)) asked[asked.length - 1] = { ...last, to: from + beats };
    else asked.push({ from, to: from + beats, want });
    from += beats;
    stood = after;
  });
  return asked;
}
export const sideFor = ({ hands }: Want): Side => (hands.includes("left") ? "left" : "right");
/** How to do it, as NPC Ryan says it. */
export function howTo(want: Want, drawn?: Drawn): string {
  if (drawn !== undefined) return doDrawn(drawn).replace(/^./, (c) => c.toLowerCase());
  const hand = want.hands.length === 1 ? `hold the ${sideFor(want)} side` : "";
  if (want.act === "wait") return "wait";
  if (want.act === "ahead") return "swipe up";
  if (want.act === "back") return "swipe down";
  if (want.act === "give") return hand === "" ? "hold a side" : hand;
  const round = want.act === "slide" ? `slide your thumb ${want.way}` : want.half ? `curve ${want.way}, well round` : `flick ${want.way}`;
  return hand === "" ? round : `${hand} and ${round}`;
}

/** The same in a word or two, for the line under the call. */
export function inShort({ hands, act, way, half }: Want): string {
  const hand = hands.length === 1 ? `${hands[0] === "left" ? "Left" : "Right"} hand` : "";
  const turn = act === "slide" ? `slide ${way}` : `${half ? "half" : "quarter"} ${way}`;
  return act === "wait" ? "Wait" : act === "ahead" ? "Walk ahead" : act === "back" ? "Back up" : act === "give" ? hand || "Hands" : hand === "" ? turn.charAt(0).toUpperCase() + turn.slice(1) : `${hand}, ${turn}`;
}

export type Wrong = "hand" | "way" | "short" | "moved";
export interface Judged {
  /** The beat they started it on, and the one it was plain on. */
  readonly begun: number | null;
  readonly done: number | null;
  readonly wrong: Wrong | null;
  /** How far a finger's got along what's drawn on the floor, from 0 to 1: their dancer goes with it. */
  readonly u: number;
  /** What they did instead. Once it's done, it's done. */
  readonly did: Stray | null;
}
export const NOTHING: Judged = { begun: null, done: null, wrong: null, u: 0, did: null };
/** Somebody waiting may have a thumb still coming up, or be getting ready for what's next (beats). */
const [LEAVING, READY] = [0.5, 1];
/** The other hand's been given once it's been held this long (beats). */
const HELD = 0.7;
/** Straight on this far, it's a walk, and not the start of a curve (px). */
const NO_CURVE = 80;
/** Once it's this far along what they drew, it could only be that; and from here on along a path on the floor, they were on their way. */
const [NEARLY, UNDER_WAY] = [0.9, 0.2];
const isNew = ({ points: [p] }: Stroke, open: number): boolean => p !== undefined && p.beat >= open;

/** The same, for something they've chosen themselves. */
function judgeDrawn(want: Want, drawn: Drawn, strokes: readonly Stroke[], open: number): Judged {
  let out = NOTHING;
  const floor = isOnFloor(drawn);
  /** What they've drawn of a path so far: a finger can come up, and go on along it. */
  let sofar: readonly Point[] = [];
  for (const stroke of strokes) {
    if (stroke.up !== null && stroke.up < open) continue;
    const points = [...sofar, ...since({ points: pointsFor(drawn, stroke) }, open)];
    const begun = Math.max(open, points[0]?.beat ?? open);
    const it = match(drawn, points);
    // Till it's up, it could be the start of something else.
    const ok = it.ok && (floor || stroke.up !== null || (drawn.points.length > 1 && it.u >= NEARLY));
    const other = drawn.side !== null && stroke.side !== drawn.side;
    if (ok && !other) {
      const plain = points.find((_, n) => match(drawn, points.slice(0, n + 1)).ok);
      return { begun, done: plain?.beat ?? stroke.up ?? begun, wrong: null, u: 1, did: null };
    }
    const on = !other && it.u > UNDER_WAY;
    if (on && drawn.kind === "floor") sofar = points;
    const did = on || stroke.up === null || !isNew(stroke, open) ? null : didOf(want, stroke.side, stroke.points, stroke.floor, drawn);
    if (did !== null) return { ...out, wrong: other ? "hand" : "way", did };
    if (other) continue;
    out = { begun: on ? out.begun ?? begun : out.begun, done: null, wrong: stroke.up === null ? out.wrong : on ? "short" : out.wrong, u: floor && on ? Math.max(out.u, it.u) : out.u, did: null };
  }
  return out;
}
/** How it's going, by `now`, in one part of a call that began on `from`. Nothing before `open` counts: it was for the part before. The first thing they do that isn't what's wanted is what they've done. */
export function judge(want: Want, strokes: readonly Stroke[], open: number, from: number, to: number, now: number, drawn?: Drawn): Judged {
  if (drawn !== undefined && want.act !== "wait") return judgeDrawn(want, drawn, strokes, open);
  if (want.act === "wait") {
    const those = strokes.filter(({ points: [p] }) => p !== undefined && p.beat > from + LEAVING && p.beat < to - READY);
    const did = those.flatMap((s) => { const it = s.up === null ? null : didOf(want, s.side, s.points, undefined); return it === null ? [] : [it]; })[0] ?? null;
    return { begun: from, done: did === null && now >= to ? to : null, wrong: did === null ? null : "moved", u: 0, did };
  }
  let out = NOTHING;
  for (const stroke of strokes) {
    if (stroke.up !== null && stroke.up < open) continue;
    const points = since(stroke, open);
    const pressed = Math.max(open, stroke.points[0]?.beat ?? open);
    const rightHand = want.hands.length === 0 || want.hands.includes(stroke.side);
    // A thumb left down from the part before isn't a mistake.
    const theirs = isNew(stroke, open);
    if (want.act === "give") {
      if (rightHand) return { ...NOTHING, begun: pressed, done: pressed, u: 1 };
      if (theirs && (stroke.up ?? now) - pressed >= HELD) return { ...out, wrong: "hand", did: { ...NO_STRAY, hand: stroke.side } };
      continue;
    }
    const begun = movedOn(points);
    if (begun === null) continue;
    const going = goingOf(points);
    const straight = want.act === "ahead" || want.act === "back";
    const right = rightHand && going !== null && going.way === (straight ? want.act : want.way);
    const [first, last] = [points[0], points.at(-1)];
    const sure = !straight || stroke.up !== null || (first !== undefined && last !== undefined && Math.hypot(last.x - first.x, last.y - first.y) >= NO_CURVE);
    if (right && sure && (going.half || !want.half)) {
      const plain = points.find((_, n) => { const g = goingOf(points.slice(0, n + 1)); return g?.way === going.way && (g.half || !want.half); });
      return { begun, done: plain?.beat ?? now, wrong: null, u: 1, did: null };
    }
    const did = stroke.up === null || !theirs ? null : didOf(want, stroke.side, points, undefined);
    if (did !== null) return { ...out, begun: rightHand ? begun : null, wrong: !rightHand ? "hand" : right ? "short" : "way", did };
    if (rightHand) out = { ...out, begun: out.begun ?? begun };
  }
  return out;
}
