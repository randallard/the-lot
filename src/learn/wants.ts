/**
 * 🧪 What each part of a call wants of a dancer's thumbs (2026-12-30, exploratory). It's read off what square-one says they do, so there's next to nothing here for any one call. Pure.
 */
import { goingRound, partsIn, startOf, type CallStep, type Danced, type Part, type Placement, type SquareDancer, type SquareSet } from "square-one";
import { GRANDS, lengthsOf } from "../dance/called";
import { doDrawn, match, type Drawn } from "./cue";
import { goingOf, movedOn, since, type Side, type Stroke } from "./thumbs";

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
export interface Judged { /** The beat they started it on, and the one it was plain on. */ readonly begun: number | null; readonly done: number | null; readonly wrong: Wrong | null }
export const NOTHING: Judged = { begun: null, done: null, wrong: null };
/** Somebody waiting may have a thumb still coming up, or be getting ready for what's next (beats). */
const [LEAVING, READY] = [0.5, 1];

/** The same, for something they've chosen themselves. */
function judgeDrawn(drawn: Drawn, strokes: readonly Stroke[], open: number): Judged {
  let out = NOTHING;
  for (const stroke of strokes) {
    if (stroke.up !== null && stroke.up < open) continue;
    const points = since(stroke, open);
    const begun = Math.max(open, points[0]?.beat ?? open);
    // A tap isn't one till it's up, or it could be the start of anything.
    const it = match(drawn, points);
    const ok = it.ok && (drawn.points.length > 1 || stroke.up !== null);
    if (drawn.side !== null && stroke.side !== drawn.side) { if (ok) out = { ...out, wrong: "hand" }; continue; }
    if (ok) {
      const plain = points.find((_, n) => match(drawn, points.slice(0, n + 1)).ok);
      return { begun, done: plain?.beat ?? stroke.up ?? begun, wrong: null };
    }
    out = { begun: it.u > 0 ? out.begun ?? begun : out.begun, done: null, wrong: stroke.up === null ? out.wrong : it.u > 0 ? "short" : "way" };
  }
  return out;
}
/** How it's going, by `now`, in one part of a call that began on `from`. Nothing before `open` counts: it was for the part before. */
export function judge(want: Want, strokes: readonly Stroke[], open: number, from: number, to: number, now: number, drawn?: Drawn): Judged {
  if (drawn !== undefined) return judgeDrawn(drawn, strokes, open);
  if (want.act === "wait") {
    const moved = strokes.some(({ points: [p] }) => p !== undefined && p.beat > from + LEAVING && p.beat < to - READY);
    return { begun: from, done: !moved && now >= to ? to : null, wrong: moved ? "moved" : null };
  }
  let out = NOTHING;
  for (const stroke of strokes) {
    if (stroke.up !== null && stroke.up < open) continue;
    const points = since(stroke, open);
    const pressed = Math.max(open, stroke.points[0]?.beat ?? open);
    const rightHand = want.hands.length === 0 || want.hands.includes(stroke.side);
    if (want.act === "give") {
      if (rightHand) return { begun: pressed, done: pressed, wrong: null };
      out = { ...out, wrong: "hand" };
      continue;
    }
    const begun = movedOn(points);
    if (begun === null) continue;
    // A thumb left down from the part before, on the other side, isn't a mistake.
    if (!rightHand) { if ((stroke.points[0]?.beat ?? 0) >= open) out = { ...out, wrong: "hand" }; continue; }
    const going = goingOf(points);
    const straight = want.act === "ahead" || want.act === "back";
    const right = going !== null && going.way === (straight ? want.act : want.way);
    if (right && (going.half || !want.half)) {
      const plain = points.find((_, n) => { const g = goingOf(points.slice(0, n + 1)); return g?.way === going.way && (g.half || !want.half); });
      return { begun, done: plain?.beat ?? now, wrong: null };
    }
    out = { begun: out.begun ?? begun, done: null, wrong: stroke.up === null ? out.wrong : right ? "short" : "way" };
  }
  return out;
}
