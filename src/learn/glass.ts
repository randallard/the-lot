/**
 * 🧪 **The glass over the floor, and what there is to see through it** (2026-12-30, exploratory): where the thumbs are and have been, who's dancing, and what a page asks the floor to show. Read every
 * frame, so none of it is state. `Hall.tsx` draws it.
 */
import { DANCERS, type Danced, type SquareSet } from "square-one";
import { samplePair } from "../dance/body-sample";
import { ownEyes } from "../dancers/own-eyes";
import { squareOf, type Spot } from "../dance/square-set";
import { getBodyShape, getLook } from "../services/body-shapes";
import { floorWay, goTo, type Block, type Trod } from "./build";
import { isOnFloor } from "./cue";
import type { Stray } from "./did";
import { ME, type Role, type Round } from "./lesson";
import type { Point, Side, Stroke } from "./thumbs";
import { US } from "./start";

/** Who's in the other three places, by where they stand. The four who come in later are made up, as they are on the squares page, and take up their room from the start. */
export const OTHERS = ["myco", "ember", "sprout"] as const;
export const ours = US.map((k) => DANCERS.indexOf(k));
export const more = DANCERS.map((_, n) => n).filter((n) => !ours.includes(n));
/** Which of the made-up dancers they are. */
export const FIRST = 9000;
export function castFor(role: Role) {
  const me = DANCERS.indexOf(ME[role]);
  const rest = ours.filter((n) => n !== me);
  const later = [samplePair(FIRST), samplePair(FIRST + 1)].flatMap(({ shapes }) => shapes.map(ownEyes));
  const shapes = DANCERS.map((_, n) => (n === me ? getLook("player") : ours.includes(n) ? getBodyShape(OTHERS[Math.max(0, rest.indexOf(n))] ?? "myco") : later[more.indexOf(n)] ?? getBodyShape("myco")));
  return { me, set: squareOf(shapes) };
}
export type Cast = ReturnType<typeof castFor>;

/** Where the thumbs are and have been, and the band's beat. Read every frame, so it isn't state. */
export interface Glass { strokes: Map<number, { side: Side; points: Point[]; up: number | null; trace: Trace }>; done: (Stroke & { readonly trace: Trace })[]; beat: number | null }
export const HALL = { light: { wall: "#dfe7ea", floor: "#d9c3a0", lines: "#c9b18b", door: "#8c8a82" }, dark: { wall: "#29323b", floor: "#6b5a45", lines: "#5d4d3a", door: "#12161b" } } as const;
/** What there is to see this frame. */
export interface Showing {
  readonly at: SquareSet;
  /** The call that's on, and how far through it they are. */
  readonly going: { readonly danced: Danced; readonly beat: number } | null;
  /** The others are on their way in. */
  readonly coming: boolean;
  /** Seen from where it was, however they move. */
  readonly still: boolean;
  /** What the player's done that isn't in the call. */
  readonly stray: Stray;
  /** How far through it the player's own dancer is, if that's only as far as they've taken them: they get there, and to whatever else they did, at a walk. */
  readonly own?: number;
  /** Where the player's put them, and the hand they're giving, while they're building. */
  readonly put?: { readonly spot: Spot; readonly hand: Side | null } | null;
  /** Seen so that all of this is in it, from behind where it starts. */
  readonly across?: readonly Spot[];
  /** On the floor, in gold: where to go, which way to face, and the way there. */
  readonly marks?: { readonly to: Spot | null; readonly face: Spot | null; readonly path: readonly Spot[]; /** It's a turn, close round the player's dancer, and takes the place of the ring they have. */ readonly round?: boolean };
}
/** What a finger on the glass is worth on the floor: metres across and ahead for a pixel, and where the player's dancer is in the picture (px). */
export interface Lens { readonly across: number; readonly ahead: number; readonly x: number; readonly y: number; /** What's under a place in the picture (px), or null over the far wall. */ readonly floorAt: (x: number, y: number) => { readonly x: number; readonly z: number } | null; /** Which dancer is there, or near enough. */ readonly whoAt: (x: number, y: number) => number | null }
export const NO_LENS: Lens = { across: 0.01, ahead: 0.01, x: 0, y: 0, floorAt: () => null, whoAt: () => null };
/** Where a finger's been on the floor. One that began on a hand moves as far from where the piece starts as it has on the glass. */
export interface Trace { readonly pad: boolean; readonly from: Spot; x: number; y: number; right: number; ahead: number; readonly trod: Trod[] }
export const MIDDLE: Spot = { x: 0, z: 0, yaw: 0 };
export type Place = { readonly clientX: number; readonly clientY: number };
export const isIn = (r: DOMRect, { clientX: x, clientY: y }: Place): boolean => x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
/** `page` is the whole of it: held sideways, the glass goes under everything, so it's only where a finger is that says what it's on. */
export function traceOf(page: Element | null, at: Place, beat: number, lens: Lens, from: Spot): Trace {
  const pad = [...(page?.querySelectorAll(".learn-hand") ?? [])].some((x) => isIn(x.getBoundingClientRect(), at));
  const trace: Trace = { pad, from, x: at.clientX, y: at.clientY, right: 0, ahead: 0, trod: [] };
  traceOn(page, trace, at, beat, lens);
  return trace;
}
export function traceOn(page: Element | null, t: Trace, at: Place, beat: number, lens: Lens): void {
  t.right += (at.clientX - t.x) * lens.across;
  t.ahead -= (at.clientY - t.y) * lens.ahead;
  [t.x, t.y] = [at.clientX, at.clientY];
  const room = page?.querySelector(".learn-floor")?.getBoundingClientRect();
  const on = t.pad ? goTo(t.from, t.from.yaw, t.right, t.ahead) : room === undefined ? null : lens.floorAt(at.clientX - room.left, at.clientY - room.top);
  if (on !== null) t.trod.push({ x: on.x, z: on.z, beat });
}
/** The piece they're to draw on the floor now, if it's one of those: the one that's on, or once that's done, the next from when it can be started. */
export function onTheFloor(round: Round | null, blocks: readonly Block[], now: number): Block | null {
  if (round === null || now < round.start - round.words.length - 4) return null;
  const at = now - round.start;
  const [by, undone] = [round.steps.findIndex(({ to }) => at < to + 0.3), round.steps.findIndex((p) => p.judged.done === null)];
  // The one they've not done is the one it's stopped at, and a finger may still be on it.
  const k = undone !== -1 && (by === -1 || undone < by) ? undone : by;
  const [step, next] = [round.steps[k], round.steps[k + 1]];
  const ahead = step?.judged.done != null && isOnFloor(next?.drawn) && next !== undefined && at >= next.from - 1;
  return ahead ? blocks[k + 1] ?? null : isOnFloor(step?.drawn) ? blocks[k] ?? null : null;
}
export const startOnFloor = (block: Block | null | undefined): Spot | undefined => (block == null ? undefined : floorWay(block)[0]);
