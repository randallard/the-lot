/**
 * 🧪 **Getting four people together for a dance** (Ryan, 2026-12-30, exploratory): NPC Ryan says to find three more. The player asks one from their phone, that one goes to fetch
 * another, the player asks the last, and then they meet at the dance floor. Only what's happened is kept; the rest is worked out from it. Pure, but for the two at the end.
 */
import { isBoolean, isRecord, readStoredJson } from "../services/json-guards";

export const FOLK = ["myco", "ember", "sprout"] as const;
export type Folk = (typeof FOLK)[number];
export interface Gather {
  /** NPC Ryan's said he'll teach them. */
  readonly asked: boolean;
  /** Whoever's said yes, in order. The second was fetched by the first. */
  readonly coming: readonly Folk[];
  /** They've danced before, so it needn't be explained again. */
  readonly danced: boolean;
}
export const NOBODY: Gather = { asked: false, coming: [], danced: false };
export const INVITE = "I can teach you some square dance! Find 3 more people and we’ll get started.";
export const NAMES: Readonly<Record<Folk, string>> = { myco: "Myco", ember: "Ember", sprout: "Sprout" };

export const allHere = ({ coming }: Gather): boolean => coming.length === FOLK.length;
export const notYet = ({ coming }: Gather): readonly Folk[] => FOLK.filter((f) => !coming.includes(f));
export const invited = (g: Gather): Gather => ({ ...g, asked: true });
export function ask(g: Gather, who: Folk): Gather {
  if (!g.asked || g.coming.includes(who)) return g;
  const [fetched] = notYet(g).filter((f) => f !== who);
  return { ...g, coming: g.coming.length === 0 && fetched !== undefined ? [who, fetched] : [...g.coming, who] };
}
/** They've been to the floor and gone home again. */
export const wentHome = (g: Gather): Gather => ({ ...g, coming: [], danced: true });
/** Once they know the way, one ask will do. */
export const everybody = (g: Gather): Gather => ({ ...g, asked: true, coming: FOLK });

/** What `who` said to being asked. */
export function saysTo({ coming }: Gather, who: Folk, asleep: boolean): string {
  const yawn = asleep ? "*yaaawn* I was asleep, but for a dance? " : "";
  const [, fetched] = coming;
  const last = FOLK.find((f) => f !== coming[0] && f !== fetched);
  if (coming[0] === who && fetched !== undefined && last !== undefined) return `${yawn}I’m in! I’ll go and get ${NAMES[fetched]}. Can you ask ${NAMES[last]}?`;
  return `${yawn}Count me in! See you at the dance floor.`;
}
/** Said to somebody, or typed at them. */
export const wantsToDance = (text: string): boolean => /\b(square\s*danc|teach me (how )?to dance|learn (how )?to dance|do-?si-?do)/i.test(text);

export const FLOOR = { x: -12, z: -18 } as const;
export type Spot = readonly [number, number];
/** Where they stand to wait, round the near corner of the floor. */
const WAITS: Readonly<Record<Folk, Spot>> = { myco: [FLOOR.x - 2.2, FLOOR.z - 1.2], ember: [FLOOR.x, FLOOR.z - 2.4], sprout: [FLOOR.x + 2.2, FLOOR.z - 1.2] };
/** How fast they go (m/s). It's a way across town, so they hurry. */
export const PACE = 6;
export interface Walk { readonly by: readonly Spot[]; /** Seconds before they set off: somebody being fetched is asked when their friend gets there. */ readonly after: number }
export function walkOf({ coming }: Gather, who: Folk, homes: Readonly<Record<Folk, Spot>>): Walk | null {
  if (!coming.includes(who)) return null;
  const [first, fetched] = coming;
  const beside = ([x, z]: Spot): Spot => [x + 1.3, z + 0.6];
  if (who === first && fetched !== undefined) return { by: [beside(homes[fetched]), WAITS[who]], after: 0.8 };
  if (who === fetched && first !== undefined) { const [a, b] = [homes[first], beside(homes[who])]; return { by: [WAITS[who]], after: 1.6 + Math.hypot(a[0] - b[0], a[1] - b[1]) / PACE }; }
  return { by: [WAITS[who]], after: 0.8 };
}

const WHERE = "townage-square-dance";
export function readGather(v: unknown): Gather {
  if (!isRecord(v)) return NOBODY;
  const was = v["coming"];
  return { asked: v["asked"] === true, danced: isBoolean(v["danced"]) && v["danced"], coming: Array.isArray(was) ? FOLK.filter((f) => was.includes(f)).sort((a, b) => was.indexOf(a) - was.indexOf(b)) : [] };
}
export const loadGather = (): Gather => readGather(readStoredJson(WHERE));
export const saveGather = (g: Gather): void => { try { localStorage.setItem(WHERE, JSON.stringify(g)); } catch { /* It's only forgotten. */ } };
