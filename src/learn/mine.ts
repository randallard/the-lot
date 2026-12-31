/**
 * 🧪 **The moves a player's built** (Ryan, 2026-12-31, exploratory), in each part, with what they chose for each piece. Kept on this device, and in townage's backup file (ADR-0007). As in cycle-in, once there's
 * something to lose they're asked to keep it safe, and never when nothing's changed since.
 */
import type { SquareCallId } from "square-one";
import { isNumber, isRecord, isString, readStoredJson } from "../services/json-guards";
import { taughtAs } from "./class-list";
import { blockOf, readDrawn, type Pick } from "./cue";
import type { Role } from "./lesson";
import type { Asked } from "./wants";

export interface Piece { readonly block: string; readonly pick: Pick }
type Built = Readonly<Partial<Record<SquareCallId, readonly Piece[]>>>;
/** `changes` only goes up: it's how many times one's been built. */
export interface Mine extends Readonly<Record<Role, Built>> { readonly changes: number }
export const NONE_YET: Mine = { boy: {}, girl: {}, changes: 0 };

export const isBuilt = (m: Mine, role: Role, id: SquareCallId): boolean => m[role][id] !== undefined;
/** Whether they've chosen for every piece of it, from where it's danced: a U Turn Back goes the other way for a couple who've traded places. */
export const hasAll = (m: Mine, role: Role, id: SquareCallId, steps: readonly Asked[]): boolean => steps.every(({ want }) => want.act === "wait" || (m[role][id]?.some((p) => p.block === blockOf(want)) ?? false));
/** What they chose for a kind of piece that isn't in it this time is kept. */
export const withMove = (m: Mine, role: Role, id: SquareCallId, pieces: readonly Piece[]): Mine => ({ ...m, [role]: { ...m[role], [id]: [...pieces, ...(m[role][id] ?? []).filter((was) => !pieces.some((p) => p.block === was.block))] }, changes: m.changes + 1 });
export const howManyBuilt = ({ boy, girl }: Mine): number => new Set([...Object.keys(boy), ...Object.keys(girl)]).size;
/** Their own way of doing each piece. The same call from somewhere else can have other pieces, and those are done as he suggests. */
export function asMine<T extends Asked>(steps: readonly T[], pieces: readonly Piece[] | undefined): readonly T[] {
  if (pieces === undefined) return steps;
  return steps.map((s, k) => {
    const block = blockOf(s.want);
    const here = pieces[k];
    const pick = here?.block === block ? here.pick : pieces.find((p) => p.block === block && p.pick?.kind !== "path" && p.pick?.kind !== "floor")?.pick ?? null;
    return pick === null ? s : { ...s, drawn: pick };
  });
}
/** What they did for a piece like this before, if it was their own. */
export function before(m: Mine, block: string): Pick {
  const all = [...Object.values(m.boy), ...Object.values(m.girl)].flat();
  return all.filter((p) => p.block === block && p.pick?.kind === "own").at(-1)?.pick ?? null;
}

const WHERE = "townage-dance-moves";
const readBuilt = (v: unknown): Built => (isRecord(v) ? Object.fromEntries(Object.entries(v).flatMap(([k, pieces]) => {
  const move = taughtAs(k);
  if (move === null || !Array.isArray(pieces)) return [];
  return [[move.id, pieces.flatMap((p: unknown): readonly Piece[] => (isRecord(p) && isString(p["block"]) ? [{ block: p["block"], pick: readDrawn(p["pick"]) }] : []))]];
})) : {});
export function readMine(v: unknown): Mine {
  if (!isRecord(v)) return NONE_YET;
  return { boy: readBuilt(v["boy"]), girl: readBuilt(v["girl"]), changes: isNumber(v["changes"]) ? Math.max(0, Math.round(v["changes"])) : 0 };
}
export const loadMine = (): Mine => readMine(readStoredJson(WHERE));
export const saveMine = (m: Mine): void => { try { localStorage.setItem(WHERE, JSON.stringify(m)); } catch { /* It's only forgotten. */ } };

/** When to ask, if anything's changed. */
export type Plan = "daily" | "weekly" | "never";
export interface Safe { readonly plan: Plan; /** When the last was made (ms), and how many changes there were by then. */ readonly last: { readonly at: number; readonly changes: number } | null; /** Put off, on this day. */ readonly notNow: string | null }
export const NO_BACKUP: Safe = { plan: "daily", last: null, notNow: null };
/** Moves before they're asked at all. */
export const A_COUPLE = 2;
const dayOf = (ms: number): string => { const d = new Date(ms); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].join("-"); };
export function backupDue({ plan, last, notNow }: Safe, m: Mine, now: number): boolean {
  if (howManyBuilt(m) < A_COUPLE || notNow === dayOf(now) || m.changes <= (last?.changes ?? 0) || plan === "never") return false;
  return last === null || (plan === "daily" ? dayOf(last.at) !== dayOf(now) : now - last.at >= 7 * 24 * 60 * 60 * 1000);
}
export const putOff = (s: Safe, now: number): Safe => ({ ...s, notNow: dayOf(now) });
export const backedUp = (s: Safe, m: Mine, now: number): Safe => ({ ...s, last: { at: now, changes: m.changes }, notNow: null });

/** This device's own, so it isn't in the backup. */
const SAFE = "townage-dance-backup";
export function readSafe(v: unknown): Safe {
  if (!isRecord(v)) return NO_BACKUP;
  const { plan, last, notNow } = v;
  return { plan: plan === "weekly" || plan === "never" ? plan : "daily", last: isRecord(last) && isNumber(last["at"]) && isNumber(last["changes"]) ? { at: last["at"], changes: last["changes"] } : null, notNow: isString(notNow) ? notNow : null };
}
export const loadSafe = (): Safe => readSafe(readStoredJson(SAFE));
export const saveSafe = (s: Safe): void => { try { localStorage.setItem(SAFE, JSON.stringify(s)); } catch { /* It's only forgotten. */ } };
