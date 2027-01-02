/** 🧪 The dancers made on this device (2026-12-31). */
import { arrayOf, isBoolean, isNumber, isRecord, isString, readStoredJson } from "../services/json-guards";
import { EYES, HEADS, IRISES, PARTS, type Mine } from "./recipe";

const WHERE = "square-dance-dancers";
/** Five squares of eight. */
export const MOST = 40;
const share = (x: unknown): x is number => isNumber(x) && x >= 0 && x <= 1;
const color = (x: unknown): x is string => isString(x) && /^#[0-9a-f]{6}$/i.test(x);
const oneOf = (of: readonly string[], x: unknown) => isString(x) && of.includes(x);
const isMine = (x: unknown): x is Mine => isRecord(x) && isNumber(x.id) && oneOf(PARTS, x.part) && share(x.tall) && share(x.wide) && share(x.arms) && share(x.size)
  && oneOf(HEADS, x.head) && isBoolean(x.cut) && oneOf(EYES, x.eye) && color(x.iris) && color(x.color);

/** The purple there was to pick until 2027-01-01 is NPC Ryan's: one who has it gets the color that took its place. */
const notHis = (m: Mine): Mine => (m.iris.toLowerCase() === "#554bdd" ? { ...m, iris: IRISES[1] } : m);

export const keptDancers = (): readonly Mine[] => arrayOf(readStoredJson(WHERE), isMine).slice(0, MOST).map(notHis);
export function keepDancers(all: readonly Mine[]): void {
  try { localStorage.setItem(WHERE, JSON.stringify(all)); } catch { /* A private window keeps nothing. */ }
}
