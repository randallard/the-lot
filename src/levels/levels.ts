/**
 * 🧪 **What level a call is** (2026-12-30, exploratory), and which of them the dancers know. A level belongs to the dancers and not to any one list: it's picked once, in settings, and the buttons, the voice, the
 * hints and the way home all go by it, as they do by what a class has been taught.
 */
import { OLDER, type Danced } from "square-one";
import { inClass, strands, taughtTo, type Lessons, type Taught } from "../lessons/classes";
import { VOICE_CALLS } from "../voice/call-vocabulary";

export const LEVELS = ["mainstream", "plus", "older"] as const;
export type Level = (typeof LEVELS)[number];
/** Who's dancing, when it isn't a class: anyone knows every call there is, older ones too. */
export type Crowd = "anyone" | "mainstream" | "plus";

/** CALLERLAB's Plus list, by its definitions of 2025-08-20, but for Single Circle to a Wave, which its Mainstream of 2026 has. None of our older calls is on it. */
const PLUS: ReadonlySet<string> = new Set([
  "acey-deucey", "all-8-spin-the-top", "and-roll", "and-spread", "chase-right", "coordinate", "crossfire", "cut-the-diamond", "diamond-circulate", "dixie-grand", "explode-and", "explode-the-wave", "fan-the-top", "flip-the-diamond",
  "follow-your-neighbor", "grand-swing-thru", "linear-cycle", "load-the-boat", "peel-off", "peel-the-top", "ping-pong-circulate", "relay-the-deucey", "spin-chain-and-exchange-the-gears", "spin-chain-the-gears", "teacup-chain", "track-2",
  "trade-the-wave", "triple-scoot",
]);
/** Danced and hinted at here, and in the programs before 2026, but not in CALLERLAB's Mainstream of 2026-03-29. square-one's own `OLDER` are the ones it never hints at. */
const GONE: ReadonlySet<string> = new Set([...OLDER, "cloverleaf", "circle-to-a-line", "pass-to-the-center"]);
export const levelOf = (id: string): Level => (PLUS.has(id) ? "plus" : GONE.has(id) ? "older" : "mainstream");
export const LEVEL_NAMES: Readonly<Record<Level, string>> = { mainstream: "Mainstream", plus: "Plus", older: "Older calls" };
/** Whether the dancers can do any at this level. */
export const hasAny = (level: Level): boolean => VOICE_CALLS.some(({ id }) => levelOf(id) === level);

const upTo = (...levels: readonly Level[]): readonly string[] => VOICE_CALLS.map(({ id }) => id).filter((id) => levels.includes(levelOf(id))).sort();
/** The same list every time it's asked for, as what's been worked out is kept by it. Plus was written on top of the programs before 2026, so whoever dances it knows the older calls: that's ours, and not CALLERLAB's word. */
const KNOWN: Readonly<Record<Crowd, Taught>> = { anyone: null, mainstream: upTo("mainstream"), plus: upTo(...LEVELS) };
/** The calls the dancers know, or null for all of them: a class's own, or a level's. */
export function knownTo(l: Lessons): Taught {
  const lesson = inClass(l);
  return lesson === null ? KNOWN[l.crowd ?? "anyone"] : taughtTo(lesson);
}
/** Why the dancers don't know a call that somebody's said, to go after its name; null if they do. `here` is everything there is from where they are. */
export function whyNot(taught: Taught, inLesson: boolean, id: string, here: readonly Danced[] = []): string | null {
  if (taught === null) return null;
  // They know the call, but not what comes after it from here.
  if (taught.includes(id)) return here.some((d) => d.call.call === id && strands(taught, d)) ? "makes diamonds here, and those are Plus" : null;
  if (inLesson) return "hasn't been taught yet";
  return levelOf(id) === "plus" ? "is a Plus call" : "is an older call";
}
