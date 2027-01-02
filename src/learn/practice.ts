/**
 * 🧪 **Going through a move with no music** (Ryan, 2026-12-31, exploratory): *"introduce a move - tell me the input let me input and see what it does then let me try it again"*. One piece at a time, and
 * nothing goes until the player's thumb does: the dancer goes as far as the thumb has, goes on by itself once it's plain, and comes back if it isn't. Anything else a thumb does, the dancer does a
 * little of, so that it can be seen what it was. One reducer, `tick`, that the page runs every frame. Pure.
 */
import { legalNow, SQUARED_SET, type Danced, type SquareCallId, type SquareSet } from "square-one";
import { saying } from "../dance/called";
import { moveName } from "../lessons/classes";
import { demoOf, taughtAs } from "./class-list";
import { placeOf, type Teach } from "./course";
import { doDrawn, match, pointsFor, type Drawn } from "./cue";
import { BEGIN_WITH, ME, type Role } from "./lesson";
import { asMine, type Piece } from "./mine";
import { START } from "./start";
import { didOf, NO_STRAY, saysDid, type Stray } from "./did";
import { bentBy, goingOf, type Stroke } from "./thumbs";
import { askedOf, sideFor, type Asked, type Want } from "./wants";

/** Its `beat`s are seconds here: there's no band. */
export interface Thumb extends Stroke { readonly id: number }
const NONE = NO_STRAY;
export interface Practice {
  readonly role: Role;
  readonly id: SquareCallId;
  /** What he says about it here, if it isn't what the class list has. */
  readonly line?: string;
  readonly which?: string;
  readonly sashayed: boolean;
  readonly eight: boolean;
  readonly at: SquareSet;
  readonly danced: Danced;
  readonly steps: readonly Asked[];
  /** Walking to their places, dancing it, danced, or going back to do it again. */
  readonly phase: "places" | "go" | "done" | "back";
  /** Which piece, and how far through it, from 0 to 1. */
  readonly k: number;
  readonly u: number;
  /** The thumb's come up, and what it did was plain: they go on to the end of the piece. */
  readonly sure: boolean;
  readonly stray: Stray;
  /** How many times they've been through it. */
  readonly tries: number;
  /** What to do differently. */
  readonly fix: string | null;
  /** Seconds since the last piece, or since this began. */
  readonly since: number;
  /** A thumb counts once. */
  readonly used: number | null;
  /** Where they've got to, going back (beats). */
  readonly rewind: number;
}

/** What everybody goes through to begin with, in Ryan's order (2026-12-31): one thing each for a thumb, then a hand with it, turning as a couple, and then more than one piece to a move. */
export const FIRST_FEW: readonly SquareCallId[] = [...BEGIN_WITH, "star-thru", "california-twirl", "wheel-around", "right-and-left-thru", "right-and-left-grand"];
/** Those, then whatever else is on their dance card. */
export const practiceList = (wants: readonly SquareCallId[]): readonly SquareCallId[] => [...FIRST_FEW, ...wants.filter((id) => !FIRST_FEW.includes(id))];
/** These turn a couple about where they are, so they're danced from where a Pass Thru leaves everybody, facing out: that way they come back to each other. */
const FROM_FACING_OUT: ReadonlySet<SquareCallId> = new Set<SquareCallId>(["u-turn-back", "california-twirl"]);

/** One to go through: for some, as a couple and again half sashayed, with the two of them the other way about. */
export interface Go { readonly id: SquareCallId; readonly sashayed: boolean }
/** On their own spot and in toward their partner, so which way they turn is by which side their partner's on (Ryan, 2026-12-31). */
export const bothWays = (id: SquareCallId): boolean => id === "u-turn-back";
export const goesOf = (ids: readonly SquareCallId[]): readonly Go[] => ids.flatMap((id) => (bothWays(id) ? [{ id, sashayed: false }, { id, sashayed: true }] : [{ id, sashayed: false }]));
export const sameGo = (a: Go, b: Go): boolean => a.id === b.id && a.sashayed === b.sashayed;
/** Where it's danced from. */
function placeFor(id: SquareCallId, sashayed: boolean): { readonly at: SquareSet; readonly danced: Danced; readonly eight: boolean } {
  const move = taughtAs(id);
  if (move === null) throw new RangeError(`practice: ${id} isn't taught`);
  if (FROM_FACING_OUT.has(id)) {
    const swapped = sashayed ? legalNow(START).find(({ call }) => call.call === "half-sashay" && call.who === "all")?.after : undefined;
    const at = (swapped === undefined ? undefined : legalNow(swapped).find(({ call }) => call.call === "pass-thru" && call.who === "all"))?.after ?? demoOf(taughtAs("pass-thru") ?? move).danced.after;
    const danced = legalNow(at).find(({ call }) => call.call === id && call.who === "all");
    if (danced !== undefined) return { at, danced, eight: false };
  }
  const { before, danced } = demoOf(move);
  return { at: before.at(-1)?.after ?? (move.people === 8 ? SQUARED_SET : START), danced, eight: move.people === 8 };
}
/** `mine` is what they've chosen for each piece, if they've built it. */
export function practicing(id: SquareCallId, role: Role, mine?: readonly Piece[], sashayed = false): Practice {
  const { at, danced, eight } = placeFor(id, sashayed);
  return { role, id, sashayed, eight, at, danced, steps: asMine(askedOf(at, danced, ME[role]), mine), phase: "places", k: 0, u: 0, sure: false, stray: NONE, tries: 0, fix: null, since: 0, used: null, rewind: 0 };
}
/** One of a lesson's, from where the lesson has it, in a full square. */
export function walking(t: Teach, role: Role, mine?: readonly Piece[]): Practice {
  const { at, danced } = placeOf(t);
  return { ...practicing(t.id, role), line: t.line, ...(t.which === undefined ? {} : { which: t.which }), eight: true, at, danced, steps: asMine(askedOf(at, danced, ME[role]), mine) };
}
const lengthOf = ({ steps }: Practice): number => steps.at(-1)?.to ?? 0;
/** Back the way they came, and through it again. */
export const again = (p: Practice): Practice => (p.phase === "done" ? { ...p, phase: "back", rewind: lengthOf(p), since: 0 } : p);

/** Beats a second: by themselves, keeping up with a thumb, and going back. */
const [TEMPO, KEEPS_UP, BACK] = [2.1, 3.6, 4];
/** Pixels of thumb for all of a walk, and for a quarter turn. Degrees of curve for all of a half. */
const [WALK, FLICK, CURVE] = [90, 70, 150];
/** Straight on this far, it wasn't the start of a curve (px). */
const NO_CURVE = 80;
/** How far a dancer goes for something that wasn't asked for (m). */
const A_LITTLE = 0.5;
/** Seconds: before they go on by themselves when there's only waiting to do, and how long it's looked at when a piece is done. */
const [SETTLE, LOOK] = [1.2, 0.8];
const within = (v: number, most: number): number => Math.max(-most, Math.min(most, v));

interface Read { readonly u: number; /** If it came up now, that would be it. */ readonly ok: boolean; readonly stray: Stray; readonly wrong: string | null }
/** What a thumb's come to, for what's wanted. */
export function read(want: Want, { side, points }: Stroke): Read {
  const [first, last] = [points[0], points.at(-1)];
  if (first === undefined || last === undefined) return { u: 0, ok: false, stray: NONE, wrong: null };
  if (want.hands.length > 0 && !want.hands.includes(side)) return { u: 0, ok: false, stray: NONE, wrong: `That was your ${side} hand.` };
  if (want.act === "give") return { u: 1, ok: true, stray: NONE, wrong: null };
  const [right, up, bent] = [last.x - first.x, first.y - last.y, bentBy(points)];
  const going = goingOf(points);
  if (want.act === "ahead" || want.act === "back") {
    const far = want.act === "ahead" ? up : -up;
    if (going === null || going.way === want.act) return { u: Math.max(0, Math.min(1, far / WALK)), ok: going !== null, stray: NONE, wrong: null };
  } else {
    const [round, over] = want.way === "right" ? [bent, right] : [-bent, -right];
    if (going === null || going.way === want.way) {
      const flicked = Math.max(0, Math.min(1, over / FLICK));
      return { u: want.half ? Math.min(1, Math.max(round / CURVE, flicked / 2)) : flicked, ok: going !== null && (going.half || !want.half), stray: NONE, wrong: going !== null && want.half && !going.half ? "That’s the way. Keep curving, further round." : null };
    }
    // A curve goes straight on to begin with.
    if ((going.way === "ahead" || going.way === "back") && Math.hypot(right, up) < NO_CURVE) return { u: 0, ok: false, stray: NONE, wrong: `That ${DID[going.way]}.` };
  }
  const straight = going.way === "ahead" || going.way === "back";
  return { u: 0, ok: false, stray: straight ? { ...NONE, ahead: within((up / WALK) * A_LITTLE, A_LITTLE) } : { ...NONE, turn: going.half ? within(bent, 180) : within((right / FLICK) * 90, 90) }, wrong: `That ${DID[going.way]}.` };
}
const DID = { ahead: "walked you ahead", back: "backed you up", left: "turned you left", right: "turned you right" } as const;

function readDrawn(want: Want, drawn: Drawn, stroke: Stroke): Read {
  const { side } = stroke;
  if (drawn.side !== null && side !== drawn.side) return { u: 0, ok: false, stray: NONE, wrong: `That was your ${side} side.` };
  const it = match(drawn, pointsFor(drawn, stroke));
  const did = it.ok || it.u > 0.2 ? null : didOf(want, side, stroke.points, stroke.floor, drawn);
  return did === null ? { ...it, stray: NONE, wrong: null } : { u: 0, ok: false, stray: did, wrong: saysDid(did, false) };
}
/** Nothing, or a wrong way, goes back to where it was. */
function followed(p: Practice, { want, drawn }: Asked, thumb: Thumb | null): { readonly to: number; readonly stray: Stray; readonly rest: Partial<Practice> } {
  const holds = want.act === "give" && drawn === undefined;
  const stays = holds ? p.u : 0;
  if (p.sure) return { to: 1, stray: NONE, rest: {} };
  if (thumb === null || thumb.id === p.used) return { to: stays, stray: NONE, rest: {} };
  const { u, ok, stray, wrong } = drawn === undefined ? read(want, thumb) : readDrawn(want, drawn, thumb);
  if (thumb.up === null) return { to: ok || !holds ? u : stays, stray, rest: u > 0 && p.fix !== null ? { fix: null } : {} };
  const used = { used: thumb.id };
  if (holds && ok) return { to: p.u, stray: NONE, rest: { ...used, fix: "Keep holding until you’re there." } };
  if (ok) return { to: 1, stray: NONE, rest: { ...used, sure: true, fix: null } };
  return { to: stays, stray: NONE, rest: { ...used, fix: `${wrong === null ? "" : `${wrong} `}${doIt(want, drawn)}.` } };
}
const toward = (v: number, to: number, most: number): number => v + within(to - v, most);

/** `settled` is whether everybody's got to their place. */
export function tick(p: Practice, thumb: Thumb | null, settled: boolean, seconds: number): Practice {
  const since = p.since + seconds;
  // A thumb from before they were ready, or from the move before this one, isn't for this.
  const spent = thumb === null ? {} : { used: thumb.id };
  if (p.phase === "places") return { ...p, ...spent, ...(settled && p.since > 0.2 ? { phase: "go", since: 0 } : { since }) };
  if (p.phase === "done") return { ...p, ...spent, since };
  if (p.phase === "back") return p.rewind <= 0 ? { ...p, phase: "go", k: 0, u: 0, sure: false, since: 0 } : { ...p, since, rewind: Math.max(0, p.rewind - BACK * seconds), ...spent };
  const step = p.steps[p.k];
  if (step === undefined) return { ...p, phase: "done", since: 0, tries: p.tries + 1 };
  const beats = Math.max(0.5, step.to - step.from);
  const waits = step.want.act === "wait";
  const { to, stray, rest } = waits ? { to: since > (p.k === 0 ? SETTLE : 0.3) ? 1 : 0, stray: NONE, rest: {} } : followed(p, step, thumb);
  const u = toward(p.u, to, ((waits || (step.want.act === "give" && step.drawn === undefined) ? TEMPO : KEEPS_UP) * seconds) / beats);
  const next: Practice = { ...p, ...rest, since, u, stray: { hand: stray.hand, right: toward(p.stray.right, stray.right, 2.4 * seconds), turn: toward(p.stray.turn, stray.turn, 420 * seconds), ahead: toward(p.stray.ahead, stray.ahead, 2.4 * seconds) } };
  if (u < 1) return next;
  const last = p.k === p.steps.length - 1;
  return { ...next, k: last ? p.k : p.k + 1, u: last ? 1 : 0, phase: last ? "done" : "go", sure: false, stray: NONE, fix: null, since: 0, used: thumb?.id ?? next.used, tries: p.tries + (last ? 1 : 0) };
}

/** Where they are in the call, or null if nobody's begun. */
export function beatIn({ phase, steps, k, u, rewind }: Practice): number | null {
  if (phase === "back") return rewind;
  const step = steps[k];
  if (phase !== "go" || step === undefined || (k === 0 && u === 0)) return null;
  return step.from + u * (step.to - step.from);
}
/** While they're moving, and for a moment after, it's seen from where it was: if the view came round with them, turning would look like nothing. */
export const heldStill = ({ phase, k, u, since, stray }: Practice): boolean => (phase === "go" && (u > 0 || stray.turn !== 0 || stray.ahead !== 0 || stray.right !== 0 || (k > 0 && since < LOOK))) || (phase === "done" && since < LOOK);
export const drawnNow = ({ phase, steps, k, sure }: Practice): Drawn | undefined => (phase === "go" && !sure ? steps[k]?.drawn : undefined);
export const wantNow = ({ phase, steps, k, sure }: Practice): Want | null => (phase === "go" && !sure ? steps[k]?.want ?? null : null);
/** Long enough to have seen it, before there are buttons over it. */
export const asksWhatNext = ({ phase, since }: Practice): boolean => phase === "done" && since > LOOK;

/** What to do with a thumb, in a line. */
export function doIt(want: Want, drawn?: Drawn): string {
  if (want.act === "wait") return "Wait for the others";
  if (drawn !== undefined) return doDrawn(drawn);
  const one = want.hands.length === 1;
  const which = one ? `your ${sideFor(want)} thumb` : "either thumb";
  if (want.act === "ahead") return `Swipe up with ${which}`;
  if (want.act === "back") return `Swipe down with ${which}`;
  if (want.act === "give") return one ? `Hold the ${sideFor(want)} side` : "Hold either side";
  return want.act === "slide" ? `Slide ${which} to the ${want.way}` : want.half ? `Curve ${which} round to the ${want.way}` : `Flick ${which} to the ${want.way}`;
}
const CAME = (want: Want): string | null => (want.act === "ahead" ? "swiping up walks you ahead" : want.act === "back" ? "swiping down backs you up" : want.act === "turn" ? (want.half ? `curving ${want.way} turns you round` : `a flick ${want.way} turns you a quarter`) : null);
/** For the second time through one that's done both ways. */
export const SASHAYED = "You and your partner have traded places. It’s still in toward your partner, so now it’s the other way round.";
/** What NPC Ryan says: what the move is, what to do differently, or what they've just done. */
export function saysIn(p: Practice): string {
  if (p.fix !== null) return p.fix;
  if (p.phase === "back") return "Back you go, to try it again.";
  if (p.phase !== "done") return p.sashayed ? SASHAYED : p.line ?? taughtAs(p.id)?.line ?? "";
  if (p.tries > 1) return "You’ve got it. Go again, or on to the next one.";
  const [only, ...others] = p.steps;
  const came = only !== undefined && others.length === 0 && only.drawn === undefined ? CAME(only.want) : null;
  const name = calledHere(p.danced);
  return `That’s ${/^[AEIO]/.test(name) ? "an" : "a"} ${name}${came === null ? "!" : `: ${came}.`}`;
}
/** With only the four of them, it's all their own, and there's no need to say it's the centers'. */
export const calledHere = ({ call }: Danced): string => saying(call.who === "centers" ? { ...call, who: "all" } : call);
export const nameOf = (id: SquareCallId): string => moveName(id);
export const nameOfGo = ({ id, sashayed }: Go): string => `${nameOf(id)}${sashayed ? ", half sashayed" : ""}`;
