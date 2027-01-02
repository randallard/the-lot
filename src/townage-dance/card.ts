/**
 * 🧪 **The dance card** (Ryan, 2026-12-30, exploratory): what the player's asked to learn, like somebody in a class, and how well they know it in each part. It's kept on this
 * device, on their character's phone.
 */
import type { SquareCallId } from "square-one";
import { CLASS_LIST, taughtAs } from "../learn/class-list";
import { BEGIN_WITH, type Moves, type Role } from "../learn/lesson";
import { isDay } from "../lessons/classes";
import { isNumber, isRecord, isString, arrayOf, readStoredJson, recordOf } from "../services/json-guards";

type Known = Readonly<Partial<Record<SquareCallId, number>>>;
type Covered = Readonly<Partial<Record<SquareCallId, string>>>;
/** `covered` and `called` are the checklists on the squares page: each move they've danced, in each part, and each they've called and got them home from, with the day it was ("2026-12-31"). */
export interface Card { readonly wants: readonly SquareCallId[]; readonly known: Readonly<Record<Role, Known>>; readonly stars: number; readonly covered: Readonly<Record<Role, Covered>>; readonly called: Covered }
/** Which side of a move it is: a part in it, or calling it. */
export type Side = Role | "called";
export const FRESH: Card = { wants: BEGIN_WITH, known: { boy: {}, girl: {} }, stars: 0, covered: { boy: {}, girl: {} }, called: {} };
/** As well as it's counted: from here on nothing's shown for it. */
export const BY_HEART = 4;

/** In the order they're taught, whatever order they were picked in. */
export const picked = (c: Card, id: SquareCallId, on: boolean): Card => ({ ...c, wants: CLASS_LIST.map((m) => m.id).filter((k) => (k === id ? on : c.wants.includes(k))) });
export const movesOn = ({ wants }: Card): Moves => {
  const all = CLASS_LIST.filter((m) => wants.includes(m.id));
  return { four: all.filter((m) => m.people === 4).map((m) => m.id), eight: all.filter((m) => m.people === 8).map((m) => m.id) };
};
/** What's called with the music on: what they've been through without it, or have a star for already. What takes eight and is only on their card is for when there's nothing left on it that four can go through. */
export function withMusic(c: Card, role: Role, walked: readonly SquareCallId[]): Moves {
  const all = movesOn(c);
  const met = (id: SquareCallId): boolean => walked.includes(id) || (c.known[role][id] ?? 0) > 0;
  const those = (people: 4 | 8, also: readonly SquareCallId[]) => CLASS_LIST.filter((m) => m.people === people && (met(m.id) || also.includes(m.id))).map((m) => m.id);
  const four = those(4, []);
  const eight = those(8, all.four.every((id) => four.includes(id)) ? all.eight : []);
  return { four: four.length > 0 || eight.length > 0 ? four : BEGIN_WITH, eight };
}
/** The next few that a class would come to, for somebody who knows what they've picked. */
export const nextFew = ({ wants }: Card, n = 4): readonly SquareCallId[] => CLASS_LIST.filter((m) => !wants.includes(m.id)).slice(0, n).map((m) => m.id);
export const knowsAll = (c: Card, role: Role): boolean => c.wants.every((id) => (c.known[role][id] ?? 0) >= BY_HEART);

export const ticksOf = ({ covered, called }: Card, side: Side): Covered => (side === "called" ? called : covered[side]);
/** Covered, which keeps the first day it was; or not, with no day. */
export function cover(c: Card, id: SquareCallId, day: string | null, side: Side): Card {
  const was = ticksOf(c, side);
  const now = day === null ? Object.fromEntries(Object.entries(was).filter(([k]) => k !== id)) : { ...was, [id]: was[id] ?? day };
  return side === "called" ? { ...c, called: now } : { ...c, covered: { ...c.covered, [side]: now } };
}
export const howManyCovered = (c: Card, side: Side): number => CLASS_LIST.filter((m) => ticksOf(c, side)[m.id] !== undefined).length;
/** What to go on to: the first that isn't covered after this one, in the order they're taught, or else the first of all. Null when there's nothing left. */
export function nextToCover(c: Card, after: SquareCallId | null, side: Side): SquareCallId | null {
  const left = (m: { readonly id: SquareCallId }): boolean => m.id !== after && ticksOf(c, side)[m.id] === undefined;
  return (CLASS_LIST.slice(CLASS_LIST.findIndex((m) => m.id === after) + 1).find(left) ?? CLASS_LIST.find(left))?.id ?? null;
}

const WHERE = "townage-dance-card";
const knownIn = (v: unknown): Known => Object.fromEntries(Object.entries(recordOf(v, isNumber)).flatMap(([k, n]) => { const m = taughtAs(k); return m === null ? [] : [[m.id, Math.max(0, Math.round(n))]]; }));
const coveredIn = (v: unknown): Covered => Object.fromEntries(Object.entries(recordOf(v, isDay)).flatMap(([k, day]) => { const m = taughtAs(k); return m === null ? [] : [[m.id, day]]; }));
/** For a few hours the parts were ticked together, and there's no telling which it was, so those are ticked for both. */
const partsIn = (v: unknown): Card["covered"] => (isRecord(v) && (isRecord(v["boy"]) || isRecord(v["girl"])) ? { boy: coveredIn(v["boy"]), girl: coveredIn(v["girl"]) } : { boy: coveredIn(v), girl: coveredIn(v) });
export function readCard(v: unknown): Card {
  if (!isRecord(v)) return FRESH;
  const known = isRecord(v["known"]) ? v["known"] : {};
  const wants = Array.isArray(v["wants"]) ? arrayOf(v["wants"], isString).flatMap((k) => { const m = taughtAs(k); return m === null ? [] : [m.id]; }) : BEGIN_WITH;
  return { wants, known: { boy: knownIn(known["boy"]), girl: knownIn(known["girl"]) }, stars: isNumber(v["stars"]) ? Math.max(0, v["stars"]) : 0, covered: partsIn(v["covered"]), called: coveredIn(v["called"]) };
}
export const loadCard = (): Card => readCard(readStoredJson(WHERE));
export const saveCard = (c: Card): void => { try { localStorage.setItem(WHERE, JSON.stringify(c)); } catch { /* It's only forgotten. */ } };
