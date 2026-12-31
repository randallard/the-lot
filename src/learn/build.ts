/**
 * 🧪 **Building a move before it's danced** (Ryan, 2026-12-31, exploratory): *"the other dancers move themselves into place then the player drags their character into place and sets the rotation and hand position, as
 * directed by the caller instructor, then play the rough animation of them getting there, then talk them through choosing the thumb movements to depict the building blocks"*. One reducer, `build`, that the page runs
 * every frame, and what NPC Ryan says. Everything's worked out from where they go in the call, so there's nothing here for any one move. Pure.
 */
import type { Danced, SquareCallId, SquareSet } from "square-one";
import type { Spot } from "../dance/square-set";
import { saying } from "../dance/called";
import { taughtAs } from "./class-list";
import { blockOf, FLOOR_METRE, isTap, onFloorOf, ownOf, pathOf, type Drawn, type Pick } from "./cue";
import type { Role } from "./lesson";
import type { Piece } from "./mine";
import { practicing, SASHAYED } from "./practice";
import type { Point, Side, Stroke } from "./thumbs";
import { sideFor, type Asked, type Want } from "./wants";

/** One piece of it, for the player's dancer. Beats are from the start of the call. */
export interface Block {
  readonly want: Want;
  readonly from: number;
  readonly to: number;
  readonly path: readonly Spot[];
  /** Where to drag them to, in order, and the beat they're there on. None, if they stay where they are. */
  readonly stops: readonly { readonly beat: number; readonly spot: Spot }[];
  /** How far round they end up from where they began, and how far they turn to get there: degrees, more than nothing to the right. */
  readonly turn: number;
  readonly round: number;
}
export type Phase = "places" | "others" | "place" | "turn" | "hand" | "rewind" | "watch" | "pick" | "draw" | "like" | "built";
export interface Build {
  readonly role: Role;
  readonly id: SquareCallId;
  readonly sashayed: boolean;
  readonly eight: boolean;
  readonly at: SquareSet;
  readonly danced: Danced;
  readonly blocks: readonly Block[];
  readonly phase: Phase;
  /** Which piece, and which of its stops. */
  readonly k: number;
  readonly s: number;
  /** Where the player's put their dancer. */
  readonly me: Spot;
  /** Where they were when this finger went down. */
  readonly was: Spot;
  readonly hand: Side | null;
  /** How far through the call the others are. */
  readonly beat: number;
  /** Seconds in this phase. */
  readonly since: number;
  /** A finger counts once. */
  readonly used: number | null;
  readonly fix: string | null;
  /** By piece; undefined isn't chosen yet. */
  readonly picks: readonly (Pick | undefined)[];
  readonly drew: Drawn | null;
}
/** A finger, and what it's come to on the floor: metres to their right and ahead, as it's seen, and degrees round to the right. */
export interface Finger extends Stroke { readonly id: number; readonly right: number; readonly ahead: number; readonly round: number }

const SAMPLES = 24;
const DEGREES = 180 / Math.PI;
export const wrapped = (rad: number): number => Math.atan2(Math.sin(rad), Math.cos(rad));
const apart = (a: Spot, b: Spot): number => Math.hypot(b.x - a.x, b.z - a.z);
/** From one place, facing as they do, how far to their right and ahead another is. */
export function seenFrom(from: Spot, { x, z }: { readonly x: number; readonly z: number }): { readonly right: number; readonly ahead: number } {
  const [dx, dz, s, c] = [x - from.x, z - from.z, Math.sin(from.yaw), Math.cos(from.yaw)];
  return { right: dz * s - dx * c, ahead: dx * s + dz * c };
}
/** Somewhere on the floor, and when a finger was there. */
export interface Trod { readonly x: number; readonly z: number; readonly beat: number }
/** Where a finger's been on the floor, as a path from there is drawn. */
export const trodFrom = (from: Spot, trod: readonly Trod[]): readonly Point[] => trod.map((p) => { const { right, ahead } = seenFrom(from, p); return { x: right * FLOOR_METRE, y: -ahead * FLOOR_METRE, beat: p.beat }; });
export function goTo(from: Spot, yaw: number, right: number, ahead: number): Spot {
  const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
  return { x: from.x - right * c + ahead * s, z: from.z + right * s + ahead * c, yaw: from.yaw };
}
const lengthOf = (path: readonly Spot[]): number => path.reduce((sum, p, k) => sum + (k === 0 ? 0 : apart(path[k - 1] ?? p, p)), 0);

/** Less than this isn't going anywhere (m), and less than this isn't a turn (degrees). */
const [STAYS, FACES] = [0.4, 20];
export function blocksOf(steps: readonly Asked[], spot: (beat: number) => Spot): readonly Block[] {
  return steps.map(({ want, from, to }) => {
    const beats = Array.from({ length: SAMPLES + 1 }, (_, n) => from + ((to - from) * n) / SAMPLES);
    const path = beats.map(spot);
    const [first, last] = [spot(from), spot(to)];
    const long = lengthOf(path);
    // Going round, it's by way of a place or two, so that it's the way it's danced and not straight across.
    const parts = long < STAYS ? [] : long < 1.3 * apart(first, last) ? [1] : long < 4 ? [0.5, 1] : [1 / 3, 2 / 3, 1];
    const stops = parts.map((part) => {
      if (part === 1) return { beat: to, spot: last };
      const n = Math.max(1, path.findIndex((_, i) => lengthOf(path.slice(0, i + 1)) >= long * part));
      return { beat: beats[n] ?? to, spot: path[n] ?? last };
    });
    const round = -DEGREES * path.reduce((sum, p, n) => sum + (n === 0 ? 0 : wrapped(p.yaw - (path[n - 1] ?? p).yaw)), 0);
    return { want, from, to, path, stops, turn: -DEGREES * wrapped(last.yaw - first.yaw), round };
  });
}

/** `spot` is where the player's dancer is on each beat of the call it's given. */
export function building(id: SquareCallId, role: Role, spotIn: (at: SquareSet, danced: Danced) => (beat: number) => Spot, sashayed = false): Build {
  const { at, danced, steps, eight } = practicing(id, role, undefined, sashayed);
  const spot = spotIn(at, danced);
  const blocks = blocksOf(steps, spot);
  const me = spot(0);
  return { role, id, sashayed, eight, at, danced, blocks, phase: "places", k: 0, s: 0, me, was: me, hand: null, beat: 0, since: 0, used: null, fix: null, picks: blocks.map(({ want }) => (want.act === "wait" ? null : undefined)), drew: null };
}

const startOf = ({ path }: Block, me: Spot): Spot => path[0] ?? me;
const endOf = ({ path }: Block, me: Spot): Spot => path.at(-1) ?? me;
type Doing = "place" | "turn" | "hand";
/** What there is to do for a piece, in order. */
function doingFor({ want, stops, turn }: Block): readonly Doing[] {
  const all: Doing[] = [];
  if (stops.length > 0) all.push("place");
  if (Math.abs(turn) >= FACES) all.push("turn");
  if (want.hands.length === 1) all.push("hand");
  return all;
}
/** On to what's after `done` in this piece, or to the next piece, or to watching it all. */
function onward(b: Build, done: Doing | null): Build {
  const block = b.blocks[b.k];
  if (block === undefined) return { ...b, phase: "rewind", since: 0, hand: null, fix: null };
  const all = block.want.act === "wait" ? [] : doingFor(block);
  const next = all[done === null ? 0 : all.indexOf(done) + 1];
  if (next !== undefined) return { ...b, phase: next, s: 0, since: 0, fix: null };
  if (done === null) return { ...b, phase: "others", since: 0, fix: null };
  return pieceDone(b, block);
}
const pieceDone = (b: Build, block: Block): Build => {
  const end = endOf(block, b.me);
  return onward({ ...b, k: b.k + 1, s: 0, me: end, was: end, hand: null }, null);
};

/** Beats a second: getting there, going back, and showing it. */
const [TEMPO, BACK] = [2.1, 5];
/** How near is near enough to let go, and to be there already (m); and the same in degrees. */
const [LET_GO, PAST, THERE, FACING, FACED] = [0.55, 0.35, 0.14, 35, 10];
/** Further from it than this isn't nearly (m). */
const ASTRAY = 1.6;
/** Seconds before a finger counts, to see how a piece ended, and between one showing of it and the next. */
const [READY, LOOK, AGAIN] = [0.25, 0.7, 0.9];

const SAY = { left: "left", right: "right" } as const;
export function build(b: Build, finger: Finger | null, settled: boolean, seconds: number): Build {
  const since = b.since + seconds;
  const block = b.blocks[b.k];
  const spent = finger === null ? {} : { used: finger.id };
  const end = b.blocks.at(-1)?.to ?? 0;
  if (b.phase === "places") {
    // Long enough to be told what the move is, or till they've tapped.
    const told = since > 1.5 + 0.36 * saysBuilding(b).split(" ").length || (finger !== null && finger.up !== null && finger.id !== b.used && since > 0.6);
    return settled && told ? onward({ ...b, ...spent }, null) : { ...b, ...(told || since < 0.6 ? spent : {}), since };
  }
  if (b.phase === "rewind") return since < LOOK ? { ...b, ...spent, since } : b.beat <= 0 ? { ...b, phase: "watch", since: 0 } : { ...b, ...spent, since, beat: Math.max(0, b.beat - BACK * seconds) };
  if (b.phase === "watch") {
    if (since < LOOK) return { ...b, ...spent, since };
    if (b.beat < end) return { ...b, ...spent, beat: Math.min(end, b.beat + TEMPO * seconds), since: LOOK };
    return since < LOOK + AGAIN ? { ...b, ...spent, since } : pickNext({ ...b, ...spent });
  }
  if (b.phase === "built" || block === undefined) return b;
  if (b.phase === "pick" || b.phase === "draw" || b.phase === "like") {
    // Over and over, with a moment at each end. `since` is how long it's been at the end.
    const beat = b.beat < block.to ? Math.min(block.to, b.beat + TEMPO * seconds) : since > AGAIN ? block.from : b.beat;
    const shown = { ...b, beat, since: beat < block.to ? 0 : since };
    if (b.phase !== "draw") return { ...shown, ...spent };
    if (finger === null || finger.id === b.used || finger.up === null) return shown;
    return { ...shown, ...spent, phase: "like", drew: ownOf(finger.side, finger.points) };
  }
  const stop = block.stops[b.s];
  const by = b.phase === "place" ? stop?.beat ?? block.to : block.to;
  const next: Build = { ...b, since, beat: Math.min(Math.max(by, b.beat), b.beat + TEMPO * seconds) };
  if (b.phase === "others") return next.beat >= block.to && since > 1.6 ? pieceDone({ ...next, ...spent }, block) : { ...next, ...spent };
  if (since < READY && finger?.id !== b.used) return { ...next, ...spent };
  // Between fingers, it's from wherever they've been left.
  if (finger === null || finger.id === b.used) return { ...next, was: b.me };
  if (b.phase === "hand") {
    const right = sideFor(block.want);
    return finger.side === right ? { ...onward({ ...next, ...spent, hand: right }, "hand") } : { ...next, ...spent, fix: `That’s your ${SAY[finger.side]} hand. Tap your ${SAY[right]}.` };
  }
  if (b.phase === "turn") {
    const to = endOf(block, b.me).yaw;
    const yaw = b.was.yaw - finger.round / DEGREES;
    const off = Math.abs(wrapped(to - yaw)) * DEGREES;
    const there = off < FACED || (finger.up !== null && off < FACING);
    if (there) return onward({ ...next, ...spent, me: { ...b.me, yaw: to }, was: { ...b.me, yaw: to } }, "turn");
    const me = { ...b.me, yaw };
    return finger.up === null ? { ...next, me } : { ...next, ...spent, me, was: me, fix: "Keep going round, till you face the way the gold arrow points." };
  }
  if (stop === undefined) return onward(next, "place");
  const byWay = b.s < block.stops.length - 1;
  const me = goTo(b.was, startOf(block, b.me).yaw, finger.right, finger.ahead);
  const off = apart(me, stop.spot);
  // By way of a place, they can keep dragging, and on to the next.
  if (byWay && off < (finger.up === null ? PAST : LET_GO)) return { ...next, ...(finger.up === null ? {} : { ...spent, was: me }), me, s: b.s + 1, fix: null };
  if (!byWay && (off < THERE || (finger.up !== null && off < LET_GO))) {
    const there = { ...stop.spot, yaw: b.me.yaw };
    return onward({ ...next, ...spent, me: there, was: there }, "place");
  }
  if (finger.up === null) return { ...next, me };
  // Well out of it, they'd be off the page.
  if (off > ASTRAY) return { ...next, ...spent, me: b.was, fix: `Not that way. The gold ring’s ${whereIs({ ...b.was, yaw: startOf(block, b.me).yaw }, stop.spot)}.` };
  return { ...next, ...spent, me, was: me, fix: "Nearly. Right onto the gold ring." };
}

/** The next piece there's nothing chosen for. */
function pickNext(b: Build): Build {
  const k = b.picks.findIndex((p) => p === undefined);
  const block = b.blocks[k];
  return block === undefined ? { ...b, phase: "built", since: 0 } : { ...b, phase: "pick", k, beat: block.from, since: 0, drew: null, fix: null };
}
/** How far out from them a turn's drawn (m), nearly on them (Ryan, 2026-12-31), and how much of it's left off each end, so that it's only down the side of them they turn to. */
const [ROUND_THEM, OFF_EACH] = [0.46, 0.2];
/** What there is to draw on the floor: the way they go, or if they only turn, with no hand in it, a small curve close beside them, on the side they turn to. */
export function floorWay({ want, path, stops, round }: Block): readonly Spot[] {
  const [first] = path;
  if (first === undefined || stops.length > 0) return path;
  if (want.act !== "turn" || want.hands.length > 0 || Math.abs(round) < FACES) return [];
  return Array.from({ length: SAMPLES + 1 }, (_, n) => { const yaw = first.yaw - (round * (OFF_EACH + ((1 - 2 * OFF_EACH) * n) / SAMPLES)) / DEGREES; return { x: first.x + ROUND_THEM * Math.sin(yaw), z: first.z + ROUND_THEM * Math.cos(yaw), yaw }; });
}
/** The path they take, if they go anywhere. */
export function pathFor(block: Block, on: "path" | "floor" = "path"): Drawn | null {
  const goes = block.stops.length > 0;
  const way = on === "floor" ? floorWay(block) : goes ? block.path : [];
  const [first] = way;
  if (first === undefined) return null;
  const steps = way.map((p) => seenFrom({ ...first, yaw: block.path[0]?.yaw ?? first.yaw }, p));
  return on === "path" ? pathOf(steps) : onFloorOf(steps, goes ? "floor" : "round");
}
/** What they've chosen for this piece, and for any other that's the same. */
export function choose(b: Build, pick: "his" | "path" | "floor" | Drawn): Build {
  const block = b.blocks[b.k];
  if (block === undefined || (b.phase !== "pick" && b.phase !== "like")) return b;
  const same = blockOf(block.want);
  const picks = b.picks.map((was, k) => { const it = b.blocks[k]; return was !== undefined || it === undefined || blockOf(it.want) !== same ? was : pick === "his" ? null : pick === "path" || pick === "floor" ? pathFor(it, pick) : pick; });
  return pickNext({ ...b, picks });
}
export const drawOwn = (b: Build): Build => (b.phase === "pick" || b.phase === "like" ? { ...b, phase: "draw", drew: null } : b);
export const backToPicking = (b: Build): Build => (b.phase === "draw" || b.phase === "like" ? { ...b, phase: "pick", drew: null } : b);
export const piecesOf = ({ blocks, picks }: Build): readonly Piece[] => blocks.map(({ want }, k) => ({ block: blockOf(want), pick: picks[k] ?? null }));

const isDoing = (phase: Phase): boolean => phase === "others" || phase === "place" || phase === "turn" || phase === "hand";
/** Where the player's put them, while they're putting them there; the rest of the time, they go as the call does. */
export const putAt = ({ phase, me }: Build): Spot | null => (isDoing(phase) && phase !== "others" ? me : null);
/** What it's seen across: this piece, or all of it. */
export const acrossOf = ({ phase, k, blocks }: Build): readonly Spot[] => (phase === "places" || phase === "rewind" || phase === "watch" || phase === "built" ? blocks.flatMap((x) => x.path) : blocks[k]?.path ?? []);
/** Where to go, which way to face there, and the way there. */
export function marksIn({ phase, k, s, blocks }: Build): { readonly to: Spot | null; readonly face: Spot | null; readonly path: readonly Spot[]; readonly round?: boolean } {
  const block = blocks[k];
  if (block === undefined) return { to: null, face: null, path: [] };
  const [end, path] = [block.path.at(-1) ?? null, block.stops.length > 0 ? block.path : []];
  if (phase === "place") return { to: block.stops[s]?.spot ?? null, face: null, path };
  if (phase === "turn") return { to: null, face: end, path: [] };
  return phase === "pick" || phase === "draw" || phase === "like" ? { to: null, face: null, path: floorWay(block), round: block.stops.length === 0 } : { to: null, face: null, path: [] };
}
/** Whether the page has to be drawn again. */
export const looksTheSame = (a: Build, b: Build): boolean => a.id === b.id && a.sashayed === b.sashayed && a.role === b.role && a.phase === b.phase && a.k === b.k && a.s === b.s && a.fix === b.fix && a.drew === b.drew && a.picks === b.picks && a.hand === b.hand;

/** Where a place is, as he'd say it. */
function whereIs(from: Spot, to: Spot): string {
  const { right, ahead } = seenFrom(from, to);
  const [aside, on] = [right > 0 ? "right" : "left", ahead > 0 ? "ahead" : "back"];
  const far = Math.max(Math.abs(right), Math.abs(ahead));
  if (Math.abs(right) < 0.35 * far) return on === "ahead" ? "straight ahead" : "straight back";
  return Math.abs(ahead) < 0.35 * far ? `out to your ${aside}` : `${on} and to your ${aside}`;
}
function howFar({ round, turn }: Block): string {
  const by = Math.abs(round) > 300 || Math.abs(round) < FACES ? turn : round;
  const way = by > 0 ? "right" : "left";
  const much = Math.abs(by);
  return much < 60 ? `a little to your ${way}` : much < 135 ? `a quarter to your ${way}` : much < 225 ? `half round to your ${way}` : `three quarters round to your ${way}`;
}
/** What a piece is, for choosing what to do for it. */
export function pieceName(want: Want): string {
  const [side, way] = [want.hands.length === 1 ? sideFor(want) : null, want.way];
  const hand = side === null ? "" : `, by the ${side}`;
  if (want.act === "ahead") return `walking ahead${hand}`;
  if (want.act === "back") return `backing up${hand}`;
  if (want.act === "slide") return `going sideways to the ${way}`;
  if (want.act === "turn") return `turning ${want.half ? "round" : "a quarter"} to the ${way}${hand}`;
  return side === null ? "taking hands" : `giving your ${side} hand`;
}
export function saysBuilding(b: Build): string {
  if (b.fix !== null) return b.fix;
  const block = b.blocks[b.k];
  const name = saying(b.danced.call);
  if (b.phase === "places" && b.sashayed) return `Now a ${name} half sashayed. ${SASHAYED}`;
  if (b.phase === "places") return `Let’s build ${/^[AEIO]/.test(name) ? "an" : "a"} ${name}. ${taughtAs(b.id)?.line ?? ""}`;
  if (b.phase === "rewind" || b.phase === "watch") return `That’s all of it. Here’s how your ${name} goes.`;
  if (b.phase === "built" || block === undefined) return "That’s yours now. Let’s dance it.";
  const start = b.k === 0 ? "" : "Then ";
  const so = (t: string): string => (start === "" ? t : `${start}${t.charAt(0).toLowerCase()}${t.slice(1)}`);
  if (b.phase === "others") return so(block.stops.length > 0 ? "There’s nothing to do here: go along with the others." : "You stay there while the others go.");
  if (b.phase === "place") {
    const stop = block.stops[b.s];
    const where = stop === undefined ? "" : whereIs({ ...b.me, yaw: startOf(block, b.me).yaw }, stop.spot);
    const line = b.s > 0 ? `Keep going, to the next ring: ${where}.` : so(`Drag yourself onto the gold ring, ${where}.`);
    return line;
  }
  if (b.phase === "turn") return `Now turn yourself ${howFar(block)}. Go round with your finger.`;
  if (b.phase === "hand") return `Which hand? It’s your ${sideFor(block.want)}. Tap it.`;
  if (b.phase === "draw") return "Draw it with either thumb, on the side that feels right. A tap counts too.";
  if (b.phase === "like") return b.drew !== null && isTap(b.drew) ? `A tap with your ${b.drew.side ?? "right"} thumb. Shall we use that?` : "Shall we use that?";
  const many = new Set(b.blocks.filter(({ want }) => want.act !== "wait").map(({ want }) => blockOf(want))).size;
  return `${many > 1 ? "This piece is" : "That’s"} ${pieceName(block.want)}. What should your thumb do for it?`;
}
