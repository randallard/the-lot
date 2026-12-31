/**
 * 🧪 **The dance card** (Ryan, 2026-12-30, exploratory): what the player's asked to learn, like somebody in a class, and how well they know it in each part. It's kept on this
 * device, on their character's phone.
 */
import type { SquareCallId } from "square-one";
import { CLASS_LIST, taughtAs } from "../learn/class-list";
import { BEGIN_WITH, type Moves, type Role } from "../learn/lesson";
import { isNumber, isRecord, isString, arrayOf, readStoredJson, recordOf } from "../services/json-guards";

type Known = Readonly<Partial<Record<SquareCallId, number>>>;
export interface Card { readonly wants: readonly SquareCallId[]; readonly known: Readonly<Record<Role, Known>>; readonly stars: number }
export const FRESH: Card = { wants: BEGIN_WITH, known: { boy: {}, girl: {} }, stars: 0 };
/** As well as it's counted: from here on nothing's shown for it. */
export const BY_HEART = 4;

/** In the order they're taught, whatever order they were picked in. */
export const picked = (c: Card, id: SquareCallId, on: boolean): Card => ({ ...c, wants: CLASS_LIST.map((m) => m.id).filter((k) => (k === id ? on : c.wants.includes(k))) });
export const movesOn = ({ wants }: Card): Moves => {
  const all = CLASS_LIST.filter((m) => wants.includes(m.id));
  return { four: all.filter((m) => m.people === 4).map((m) => m.id), eight: all.filter((m) => m.people === 8).map((m) => m.id) };
};
/** What's called with the music on: what they've been through without it, or have a star for already. All eight are for when there's nothing left on their card to go through. */
export function withMusic(c: Card, role: Role, walked: readonly SquareCallId[]): Moves {
  const all = movesOn(c);
  const met = (id: SquareCallId): boolean => walked.includes(id) || (c.known[role][id] ?? 0) > 0;
  const four = CLASS_LIST.filter((m) => m.people === 4 && met(m.id)).map((m) => m.id);
  return { four: four.length > 0 ? four : BEGIN_WITH, eight: all.four.every((id) => four.includes(id)) ? all.eight : all.eight.filter(met) };
}
/** The next few that a class would come to, for somebody who knows what they've picked. */
export const nextFew = ({ wants }: Card, n = 4): readonly SquareCallId[] => CLASS_LIST.filter((m) => !wants.includes(m.id)).slice(0, n).map((m) => m.id);
export const knowsAll = (c: Card, role: Role): boolean => c.wants.every((id) => (c.known[role][id] ?? 0) >= BY_HEART);

const WHERE = "townage-dance-card";
const knownIn = (v: unknown): Known => Object.fromEntries(Object.entries(recordOf(v, isNumber)).flatMap(([k, n]) => { const m = taughtAs(k); return m === null ? [] : [[m.id, Math.max(0, Math.round(n))]]; }));
export function readCard(v: unknown): Card {
  if (!isRecord(v)) return FRESH;
  const known = isRecord(v["known"]) ? v["known"] : {};
  const wants = Array.isArray(v["wants"]) ? arrayOf(v["wants"], isString).flatMap((k) => { const m = taughtAs(k); return m === null ? [] : [m.id]; }) : BEGIN_WITH;
  return { wants, known: { boy: knownIn(known["boy"]), girl: knownIn(known["girl"]) }, stars: isNumber(v["stars"]) ? Math.max(0, v["stars"]) : 0 };
}
export const loadCard = (): Card => readCard(readStoredJson(WHERE));
export const saveCard = (c: Card): void => { try { localStorage.setItem(WHERE, JSON.stringify(c)); } catch { /* It's only forgotten. */ } };
