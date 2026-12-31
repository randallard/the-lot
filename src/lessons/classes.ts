/**
 * 🧪 **Lessons** (2026-12-29, exploratory). Ryan teaches more than one class, and each has been taught some of the moves. While lessons mode is on,
 * those are the only ones there are: on the buttons, by voice, in the hints and on the way home. Kept on this device, and nowhere else.
 */
import type { Danced } from "square-one";
import { arrayOf, isNumber, isRecord, isString, readStoredJson, recordOf } from "../services/json-guards";
import { VOICE_CALLS, type VoiceCall } from "../voice/call-vocabulary";
import { isFloorCall } from "../voice/floor-calls";

export interface Class {
  /** When it was made (ms), which is also its name to the code. */
  readonly id: number;
  readonly name: string;
  /** The moves it's been taught, each with the day it was ("2026-12-29"). */
  readonly taught: Readonly<Record<string, string>>;
}
export interface Lessons { readonly on: boolean; readonly using: number | null; readonly classes: readonly Class[]; /** Which level the dancers know while it isn't a class that's dancing (`levels.ts`); left out when they know every call. */ readonly crowd?: "mainstream" | "plus" }
export const NO_LESSONS: Lessons = { on: false, using: null, classes: [] };

/** Where what's written isn't what a caller would look for on a list. */
const TITLES: Readonly<Record<string, string>> = {
  run: "Run", trade: "Trade", fold: "Fold", "cross-run": "Cross Run", "arm-turn": "Arm Turn", "square-thru": "Square Thru", "left-square-thru": "Left Square Thru",
  "u-turn-back": "U-Turn Back", "first-couple-go-left": "First Couple Go Left or Right", "single-hinge": "Hinge", "and-roll": "Anything & Roll", "and-spread": "Anything & Spread",
};
const SMALL = new Set(["a", "the", "to", "and", "by", "in", "of"]);
const titleOf = ({ id, say }: VoiceCall): string => TITLES[id] ?? say.split(" ").map((w, i) => (i > 0 && SMALL.has(w) ? w : `${w[0]?.toUpperCase() ?? ""}${w.slice(1)}`)).join(" ");
export interface Move { readonly id: string; readonly name: string; /** Whether the dancers can do it yet. */ readonly danced: boolean }
/** Every move there is to teach, in the order of the lists they come from. */
export const MOVES: readonly Move[] = VOICE_CALLS.map((c) => ({ id: c.id, name: titleOf(c), danced: isFloorCall(c.id) }));
export const moveName = (id: string): string => MOVES.find((m) => m.id === id)?.name ?? id;

/** The day it is here, not in Greenwich. */
export const dayOf = (at: Date): string => `${String(at.getFullYear())}-${String(at.getMonth() + 1).padStart(2, "0")}-${String(at.getDate()).padStart(2, "0")}`;
/** Today, or the date, with the year when it isn't this one. */
export const dayName = (day: string, today: string): string => (day === today ? "Today" : new Date(`${day}T12:00`).toLocaleDateString(undefined, { month: "short", day: "numeric", ...(day.slice(0, 4) === today.slice(0, 4) ? {} : { year: "numeric" }) }));
export const chosen = ({ using, classes }: Lessons): Class | null => classes.find((c) => c.id === using) ?? null;
/** The class whose moves are the only ones, or null when all of them are. */
export const inClass = (l: Lessons): Class | null => (l.on ? chosen(l) : null);
export const howMany = ({ taught }: Class): number => MOVES.filter((m) => taught[m.id] !== undefined).length;

export const withClass = (l: Lessons, name: string, now = Date.now()): Lessons => {
  const id = Math.max(now, ...l.classes.map((c) => c.id + 1));
  return { ...l, on: true, using: id, classes: [...l.classes, { id, name, taught: {} }] };
};
export const changed = (l: Lessons, next: Class): Lessons => ({ ...l, classes: l.classes.map((c) => (c.id === next.id ? next : c)) });
/** Without the last class there's nobody to teach, so lessons mode goes off. */
export const without = (l: Lessons, id: number): Lessons => {
  const classes = l.classes.filter((c) => c.id !== id);
  return { ...l, on: l.on && classes.length > 0, using: l.using === id ? classes.at(-1)?.id ?? null : l.using, classes };
};
/** These ticked, the ones that were already keeping their day; or, with no day, not ticked. */
export const ticked = (c: Class, ids: readonly string[], day: string | null): Class => ({
  ...c, taught: day === null ? Object.fromEntries(Object.entries(c.taught).filter(([id]) => !ids.includes(id))) : { ...Object.fromEntries(ids.map((id) => [id, day])), ...c.taught },
});

/** The moves there are, or null for all of them: what the buttons and the searches go by. */
export type Taught = readonly string[] | null;
export const taughtTo = (c: Class | null): Taught => (c === null ? null : Object.keys(c.taught).sort());
export const knows = (taught: Taught, id: string): boolean => taught === null || taught.includes(id);
export const allowed = (taught: Taught): ((danced: Danced) => boolean) => {
  if (taught === null) return () => true;
  const all: ReadonlySet<string> = new Set(taught);
  return (danced) => all.has(danced.call.call) && !strands(taught, danced);
};
/** What anybody can do in a diamond but Hinge out of it again. */
const IN_DIAMONDS = ["diamond-circulate", "flip-the-diamond", "cut-the-diamond"] as const;
/** Whether a Hinge would leave them in diamonds with nothing they know to do there. */
export const strands = (taught: Taught, { formation }: Danced): boolean => formation.endsWith("-diamonds") && !IN_DIAMONDS.some((id) => knows(taught, id));

export const isDay = (x: unknown): x is string => isString(x) && /^\d{4}-\d\d-\d\d$/.test(x);
/** Whatever was stored, as far as it makes sense. */
export function readLessons(stored: unknown): Lessons {
  if (!isRecord(stored)) return NO_LESSONS;
  const classes = arrayOf(stored.classes, (x): x is { id: number; name: string; taught: unknown } => isRecord(x) && isNumber(x.id) && isString(x.name) && x.name !== "").map((c) => ({ id: c.id, name: c.name, taught: recordOf(c.taught, isDay) }));
  const using = classes.find((c) => c.id === stored.using)?.id ?? null;
  return { on: stored.on === true && using !== null, using, classes, ...(stored.crowd === "mainstream" || stored.crowd === "plus" ? { crowd: stored.crowd } : {}) };
}
const WHERE = "square-dance-classes";
export const loadLessons = (): Lessons => readLessons(readStoredJson(WHERE));
/** Says whether they could be kept. */
export const saveLessons = (l: Lessons): boolean => { try { localStorage.setItem(WHERE, JSON.stringify(l)); return true; } catch { return false; } };
