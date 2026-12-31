/**
 * 🧪 **Staying in** (2026-12-29, exploratory). Ryan: after the first call of a get-in, the heads or sides shouldn't go back out to where they
 * started. By CALLERLAB's convention they do, and square-one has them back on their spots, which is what makes the next call theirs to
 * begin from a square. So that's only how it's worked out: they're drawn waiting in the middle, and go on from there. They back out when
 * it's somebody else's turn, or when they're home and nothing follows.
 */
import { DANCERS, formationOf, type CallStep, type Danced, type SquareCall, type SquareSet as Placements } from "square-one";
import { beatsOf, callName, saying } from "./called";
import { starIn, starOf } from "./in-star";

/** The boys or the girls only in a star of theirs (`in-star.ts`). */
export type In = "heads" | "sides" | "boys" | "girls";
const SQUARES: ReadonlySet<string> = new Set(["squared-set", "inverted-square", "out-facing-square"]);
/** Calls that start from their own spots: round the outside, and a Lead, which two big couples nose to nose haven't the room to turn in. */
const FROM_OUT: ReadonlySet<string> = new Set(["separate", "cloverleaf", "promenade", "wrong-way-promenade", "lead-right", "lead-left", "forward-and-back", "grand-square", "teacup-chain"]);

const inner = new WeakMap<Placements, Partial<Record<In, Placements>>>();
/** The same set with those two couples up in the middle. */
export function movedIn(at: Placements, who: In): Placements {
  const mine = inner.get(at) ?? {};
  inner.set(at, mine);
  if (who === "boys" || who === "girls") return mine[who] ??= starIn(at, who);
  const up = (v: number) => (Math.abs(v) === 3 ? Math.sign(v) : v);
  return mine[who] ??= Object.fromEntries(DANCERS.map((k) => [k, who === "heads" ? { ...at[k], y: up(at[k].y) } : { ...at[k], x: up(at[k].x) }])) as unknown as Placements /* cast: every dancer's there (ADR-0071) */;
}
const byWhom = (d: Danced): In | null => (d.call.who === "heads" || d.call.who === "sides" ? d.call.who : starOf(d) ?? (d.call.call === "star-promenade" && (d.call.who === "boys" || d.call.who === "girls") ? d.call.who : null));
const backsOut = ({ steps }: Danced): boolean => steps.length > 1 && steps.at(-1)?.figure === "back-out";
/** Whether they can go straight on into this, from the middle. */
export const goesOn = (now: In, next: Danced): boolean => byWhom(next) === now && !FROM_OUT.has(next.call.call);

/** A call as it's drawn: where it starts, what's danced, and who's left in the middle. */
export interface Drawn { readonly from: Placements; readonly danced: Danced; readonly left: In | null }
const drawn = new WeakMap<Danced, Map<In | null, Drawn>>();
/** `now` is who's in the middle already, for a call that {@link goesOn}. */
export function drawnFrom(stand: Placements, danced: Danced, now: In | null): Drawn {
  const mine = drawn.get(danced) ?? new Map<In | null, Drawn>();
  drawn.set(danced, mine);
  const known = mine.get(now);
  if (known !== undefined) return known;
  const who = byWhom(danced);
  const star = starOf(danced);
  const left = who !== null && SQUARES.has(danced.formation) && (star !== null || (who !== "boys" && who !== "girls" && (now !== null || backsOut(danced)))) ? who : null;
  const steps = backsOut(danced) ? danced.steps.slice(0, -1) : danced.steps;
  // From the middle, anything done on the spot is done there.
  const there = (step: CallStep, i: number): CallStep => (star !== null ? { ...step, after: movedIn(step.after, star) } : now === null || (left === null && i === steps.length - 1) ? step : { ...step, after: movedIn(step.after, now) });
  const made: Drawn = left === null && now === null ? { from: stand, danced, left }
    : { from: now === null ? stand : movedIn(stand, now), danced: { ...danced, steps: steps.map(there), after: left === null ? danced.after : movedIn(danced.after, left) }, left };
  mine.set(now, made);
  return made;
}
/** How long backing out takes (beats). */
export const OUT = 2;
const outs = new WeakMap<Placements, Danced>();
/** Backing out to their spots, as something to draw. */
export function outTo(stand: Placements, now: In): Drawn {
  const back: Danced = outs.get(stand) ?? { call: { call: "pass-thru", who: now }, steps: [{ figure: "back-out", hand: "none", pairs: [], from: 0, to: OUT, after: stand }], beats: OUT, after: stand, formation: formationOf(stand) ?? "squared-set" };
  outs.set(stand, back);
  return { from: movedIn(stand, now), danced: back, left: null };
}

/** What a square's doing, as much of it as says how it's drawn. */
export interface Going { readonly stand: Placements; readonly call: Danced | null; /** Who's waiting in the middle. */ readonly in?: In | null; /** They're on their way back out, `beat` beats into it. */ readonly out?: boolean }
/** What to draw: from where, and what they're dancing, if anything. */
export function drawnNow({ stand, call, in: now = null, out = false }: Going): { readonly from: Placements; readonly danced: Danced | null } {
  if (now !== null && out) return outTo(stand, now);
  return call !== null ? drawnFrom(stand, call, now) : { from: now === null ? stand : movedIn(stand, now), danced: null };
}
/** How long each of these takes, one after another (beats), with any backing out before it. */
export function lengthsIn(stand: Placements, now: In | null, calls: readonly Danced[]): readonly number[] {
  let [at, left] = [stand, now];
  return calls.map((d) => {
    const back = left !== null && !goesOn(left, d) ? OUT : 0;
    const next = drawnFrom(at, d, back > 0 ? null : left);
    [at, left] = [d.after, next.left];
    return back + beatsOf(next.from, next.danced);
  });
}
/** The call as it's said after `before`: once it's the heads', it's theirs until somebody else is named. */
export const sayingAfter = (before: SquareCall | undefined, call: SquareCall): string => ((call.who === "heads" || call.who === "sides") && before?.who === call.who ? callName(call) : saying(call));
