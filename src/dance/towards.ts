/**
 * 🧪 The sets that are nearer to a Right and Left Grand, and the ways to get to one, for `Hints.tsx` (2026-12-29, exploratory). Ryan: the
 * set first, to work the call out from, and only when it's tapped a few calls or quick chains to it, by how they'd flow and vary after
 * what's been called since home.
 */
import { callsNow, DANCERS, fasr, isAllemande, isGrand, isHome, legalNow, OLDER, PLUS, towardsGrand, type Beyond, type Danced, type SquareSet as Placements, goingOn } from "square-one";
import { relations, type Relation } from "../chains/relation";
import { callName } from "./called";
import { formationName, inWords } from "./fasr-words";
import { sayingAfter } from "./get-in";
import { allowed, knows, type Taught } from "../lessons/classes";
import { offered } from "./offers";

export interface Target {
  /** One of the sets like it, to draw. */
  readonly set: Placements;
  /** Its formation, then who's where, in what order and with whom. */
  readonly facts: readonly string[];
  /** How many calls it is from there to the finish, and which that is. */
  readonly left: number;
  readonly finish: "Allemande Left" | "Right and Left Grand";
}
const factsOf = (set: Placements): readonly string[] => { const now = fasr(set); return now === null ? [] : [formationName(now.formation), ...inWords(now)]; };

const mays = new Map<string, (d: Danced) => boolean>();
/** What a class can do of what the floor can draw. The same one for the same moves, whoever has the list: square-one keeps how far everything is for each. */
export function mayBy(taught: Taught): (d: Danced) => boolean {
  const key = taught === null ? "" : `of ${[...taught].sort().join()}`;
  const may = allowed(taught);
  const mine = mays.get(key) ?? ((d: Danced) => offered(d) && may(d));
  mays.set(key, mine);
  return mine;
}
/** How far past Mainstream the hints can go: to the older calls or the Plus ones only for dancers who've been taught one, and never when nobody's said who's dancing. */
export function beyond(taught: Taught): Beyond {
  const has = (calls: ReadonlySet<string>) => taught?.some((id) => calls.has(id)) === true;
  return has(PLUS) ? "plus" : has(OLDER) ? "older" : "mainstream";
}
/** The sets one call nearer. Two calls that leave the same one are one target, and nothing here says which calls they are. */
export function targetsFrom(at: Placements, taught: Taught = null): readonly Target[] {
  const found = new Map<string, Target>();
  if (!knows(taught, "right-and-left-grand")) return [];
  for (const { next, then } of towardsGrand(at, 12, mayBy(taught), beyond(taught))) {
    const facts = factsOf(next.after);
    if (!found.has(facts.join())) found.set(facts.join(), { set: next.after, facts, left: then.length, finish: isAllemande((then.at(-1) ?? next).after) ? "Allemande Left" : "Right and Left Grand" });
  }
  return [...found.values()].filter(({ finish }) => finish !== "Allemande Left" || knows(taught, "allemande-left"));
}

export interface Route {
  readonly calls: readonly Danced[];
  /** What there is to say about calling it now. */
  readonly note: string;
  readonly tone: Relation["tone"];
}
/** As many calls as make a quick chain, how many ways to offer, and how many to look at closely. */
const QUICK = 3;
const FEW = 4;
const CLOSELY = 30;
/** These finish a chain, so they're no way on. */
const FINISHES: ReadonlySet<string> = new Set(["allemande-left", "right-and-left-grand", "promenade"]);
const keyOf = (set: Placements): string => DANCERS.map((k) => `${String(set[k].x)} ${String(set[k].y)} ${String(((set[k].facing % 360) + 360) % 360)}`).join();
/** What's been called since they were last home. */
export const sinceHome = (danced: readonly Danced[]): readonly Danced[] => danced.slice(danced.reduce((from, d, i) => (isHome(d.after) ? i + 1 : from), 0));

/** What there is to call from somewhere, by where everybody is: different ways come through the same places over and over. Only a call that can go on into a Sweep makes any difference to that. */
const known = new Map<string, readonly Danced[]>();
const REMEMBERED = 40000;
function nowFrom(from: Placements, key: string, last: Danced | undefined, level: Beyond): readonly Danced[] {
  if (last?.sweeps !== undefined) return callsNow(from, last, level);
  const name = `${level} ${key}`;
  const had = known.get(name);
  if (had !== undefined) return had;
  const now = callsNow(from, undefined, level);
  if (known.size >= REMEMBERED) known.clear();
  known.set(name, now);
  return now;
}
/** What CALLERLAB's definition of & Spread has it after. It can go after nearly anything, but these are what it's for. */
const SPREADS_AFTER: ReadonlySet<string> = new Set(["ferris-wheel", "follow-your-neighbor", "grand-swing-thru", "spin-the-top", "acey-deucey", "fan-the-top", "bend-the-line"]);
/** & Roll and & Spread after a call, kept with it: the same one comes up on many ways. Never after one they've already finished, as they'd have stopped. */
const added = new WeakMap<Danced, readonly Danced[]>();
/** Which places are taken, whoever's in them and whichever way round the set is. */
const footprint = (set: Placements): string => { const of = (a: "x" | "y", b: "x" | "y") => DANCERS.map((k) => `${String(Math.abs(set[k][a]))}${String(Math.abs(set[k][b]))}`).sort().join(); const [m, n] = [of("x", "y"), of("y", "x")]; return m < n ? m : n; };
function addedTo(from: Placements, last: Danced | undefined): readonly Danced[] {
  if (last === undefined) return [];
  const mine = added.get(last) ?? goingOn(from, last).filter(({ call }) => call.call !== "and-spread" || SPREADS_AFTER.has(last.call.call));
  added.set(last, mine);
  return mine;
}
/** Every way there in up to {@link QUICK} calls that never comes back to where it's been, or calls the same thing twice. `now` is what there is to call first. */
function every(at: Placements, target: Target, may: (d: Danced) => boolean, now: readonly Danced[], level: Beyond): readonly (readonly Danced[])[] {
  const { facts } = target;
  const there = facts.join();
  const formation = facts[0];
  const out: (readonly Danced[])[] = [];
  // & Roll and & Spread go on from a call, so only the way there can say whether they fit.
  // Neither moves anybody to a place nobody was in, so as the last call they're only worth trying from the places the target has.
  const [adds, places] = [level === "plus", footprint(target.set)];
  const go = (from: Placements, by: readonly Danced[], seen: readonly string[]) => {
    for (const d of by.length === 0 ? now : [...nowFrom(from, seen.at(-1) ?? "", by.at(-1), level), ...(adds && (by.length < QUICK - 1 || footprint(from) === places) ? addedTo(from, by.at(-1)) : [])]) {
      if (!may(d) || (FINISHES.has(d.call.call) && d.call.who === "all") || by.some((b) => b.call.call === d.call.call)) continue;
      const key = keyOf(d.after);
      if (seen.includes(key)) continue;
      const way = [...by, d];
      if (formationName(d.formation) === formation && factsOf(d.after).join() === there) out.push(way);
      else if (way.length < QUICK) go(d.after, way, [...seen, key]);
    }
  };
  go(at, [], [keyOf(at)]);
  return out;
}
/** Whether it's as near the finish as the target is, which the words alone don't promise. */
const asNear = (set: Placements, left: number, may: (d: Danced) => boolean, level: Beyond): boolean => (left === 0 ? isAllemande(set) || isGrand(set) : towardsGrand(set, left, may, level)[0]?.then.length === left - 1);

/** A few ways to a target, the ones that would go best after `danced` first: that's everything since home, up to `at`. */
export function routesTo(at: Placements, target: Target, danced: readonly Danced[], taught: Taught = null): readonly Route[] {
  const [may, level] = [mayBy(taught), beyond(taught)];
  const used = new Map<string, number>();
  for (const d of danced) used.set(d.call.call, (used.get(d.call.call) ?? 0) + 1);
  // What's new to the chain can be told at a glance; how it flows takes working out.
  const stale = (way: readonly Danced[]) => way.reduce((sum, d) => sum + (used.get(d.call.call) ?? 0), 0) + (way.length - 1) / 2;
  // Dancers who know more than Mainstream get some of it, all else being equal: a little is all it takes to go before something as good.
  const more = (way: readonly Danced[]) => (level !== "mainstream" && way.some(({ call }) => PLUS.has(call.call) || OLDER.has(call.call)) ? 0.3 : 0);
  // Off the charts, as in a thar, the first call's whatever's legal: that's how the target was found.
  const standard = every(at, target, may, callsNow(at, undefined, level), level);
  const all = (standard.length > 0 ? standard : every(at, target, may, legalNow(at), level)).map((calls) => ({ calls, stale: stale(calls) - more(calls) })).sort((a, b) => a.stale - b.stale);
  // One call by itself is always looked at.
  const close = [...all.filter((w) => w.calls.length === 1), ...all.filter((w) => w.calls.length > 1).slice(0, CLOSELY)];
  const ranked = close.map(({ calls }) => {
    const how = relations([...danced, ...calls], formationName).slice(-calls.length);
    const cost = how.reduce((sum, r) => sum + (r.tone === "change" ? 4 : 0) + (r.join === "rough" ? 2 : r.join === "again" ? 1 : 0), 0) + (calls.length - 1) / 2 - more(calls);
    return { calls, how, cost };
  }).sort((a, b) => a.cost - b.cost);
  const few: typeof ranked = [];
  for (const way of ranked) {
    if (few.length === FEW) break;
    // Different from each other from the first call on, so there's a choice.
    if (few.some((f) => f.calls[0]?.call.call === way.calls[0]?.call.call) || !asNear(way.calls.at(-1)?.after ?? at, target.left, may, level)) continue;
    few.push(way);
  }
  return few.map(({ calls, how }) => {
    const says = how.flatMap((r, i) => {
      const name = calls[i] === undefined ? "" : callName(calls[i].call);
      return r.why.length > 0 ? [`${name}: ${r.why.map((w) => (/^(Still|The|One|\d)/.test(w) ? w.charAt(0).toLowerCase() + w.slice(1) : w.toLowerCase())).join(" ")}`] : r.join === "again" ? [`${name} again.`] : [];
    });
    return { calls, note: says.length === 0 ? "Smooth, and new to this chain." : says.join(" "), tone: how.some((r) => r.tone === "change") ? "change" : how.some((r) => r.tone === "fun") ? "fun" : "plain" };
  });
}
export const routeSays = (calls: readonly Danced[]): string => calls.map((d, i) => sayingAfter(calls[i - 1]?.call, d.call)).join(", ");
