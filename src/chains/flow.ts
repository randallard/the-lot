/**
 * 🧪 **How a chain of calls flows** (2026-12-29): whose hand is still busy when the next call wants it, who turns too long one
 * way, and whether everybody goes left about as much as right. square-one's `turning.ts` says who
 * turns which way and by which hand. Where the definitions leave that open, so does this: nobody's judged on a guess.
 *
 * Turning back sharply on the spot isn't here. It was tried on 250 made-up chains of the calls there are, and never once came up.
 */
import { DANCERS, partsIn, SQUARED_SET, type Danced, type Part, type SquareCall, type SquareDancer } from "square-one";
import type { Note } from "./review";

/** A hand just used is busy this long, and somebody who's stood this long isn't flowing on from anything (beats). Rich Reel's rule. */
const BUSY = 2;
/** This long without turning, and somebody's steady again (beats). Ours: long enough to be a rest, and a Veer Left between two turns isn't. */
const STEADY = 3;
/** Too far one way without a rest (degrees): what CALLERLAB's own example of too much comes to, its Lead Right counted in. They say to watch out from 270, but nearly every chain has that. */
export const TOO_FAR = 630;
/** Turning mostly one way matters once there's this much of it (degrees), and this share of it is one way. Ours. */
const MUCH = 1080;
const MOSTLY = 0.9;

interface Moment { readonly call: number; readonly from: number; readonly to: number; readonly part: Part }
const standing = (p: Part): boolean => p.turns.length === 0 && p.hands.length === 0 && p.flow.start === "still" && p.flow.end === "still";

/** Everything a dancer does in the chain, leaving out when they stand. */
function momentsOf(danced: readonly Danced[], dancer: SquareDancer): readonly Moment[] {
  let at = 0;
  return danced.flatMap((d, call) => {
    const began = at;
    at += d.beats;
    return partsIn(danced[call - 1]?.after ?? SQUARED_SET, d, dancer).flatMap((part, n) => {
      const step = d.steps[n];
      return step === undefined || standing(part) ? [] : [{ call, from: began + step.from, to: began + step.to, part }];
    });
  });
}

const settled = (p: Part, what: "turns" | "hands"): boolean => p.open?.includes(what) !== true;

export interface Snag { readonly dancer: SquareDancer; readonly call: number; readonly hand: "left" | "right" }
/** Who wants a hand for a call that they've only just used in the one before. Inside a call there's nothing a caller can do about it. */
export function snagsIn(danced: readonly Danced[]): readonly Snag[] {
  return DANCERS.flatMap((dancer) => {
    const all = momentsOf(danced, dancer);
    return all.flatMap((next, i): readonly Snag[] => {
      const before = all[i - 1];
      if (before === undefined || before.call === next.call || next.from - before.to >= BUSY) return [];
      if (!settled(before.part, "hands") || !settled(next.part, "hands")) return [];
      const wanted = next.part.hands.find((h) => h.with === "partner");
      // Kept, it's still in the hand that's wanted, as in a wave, so there's nothing to get back.
      const busy = before.part.hands.some((h) => h.with === "partner" && h.hand === wanted?.hand && h.until === "end" && h.ready !== true);
      return wanted !== undefined && busy ? [{ dancer, call: next.call, hand: wanted.hand }] : [];
    });
  });
}

export interface Spin { readonly dancer: SquareDancer; readonly by: number; readonly from: number; readonly to: number }
/** The furthest each dancer turns one way without turning back or having a rest from it: more than nothing to the left. */
export function spinsIn(danced: readonly Danced[]): readonly Spin[] {
  return DANCERS.map((dancer) => {
    let [best, run]: [Spin, Spin] = [{ dancer, by: 0, from: 0, to: 0 }, { dancer, by: 0, from: 0, to: 0 }];
    let turned = 0;
    for (const { call, from, to, part } of momentsOf(danced, dancer)) {
      if (!settled(part, "turns")) { run = { dancer, by: 0, from: call, to: call }; continue; }
      if (part.turns.length === 0) continue;
      if (from - turned >= STEADY) run = { dancer, by: 0, from: call, to: call };
      turned = to;
      for (const { by } of part.turns) {
        run = run.by * by > 0 ? { ...run, by: run.by + by, to: call } : { dancer, by, from: call, to: call };
        if (Math.abs(run.by) > Math.abs(best.by)) best = run;
      }
    }
    return best;
  });
}

/** How far each dancer turns to the left and to the right, all told, where it's settled. */
export function turnedIn(danced: readonly Danced[]): readonly { readonly dancer: SquareDancer; readonly left: number; readonly right: number }[] {
  return DANCERS.map((dancer) => {
    const turns = momentsOf(danced, dancer).filter((m) => settled(m.part, "turns")).flatMap((m) => m.part.turns.map((t) => t.by));
    return { dancer, left: turns.filter((by) => by > 0).reduce((a, b) => a + b, 0), right: -turns.filter((by) => by < 0).reduce((a, b) => a + b, 0) };
  });
}

/** Some dancers, as a caller would say it: by where they started. */
export function whoAre(some: readonly SquareDancer[]): string {
  const keys = DANCERS.filter((k) => some.includes(k));
  const [boys, girls] = [keys.filter((k) => k.endsWith("b")), keys.filter((k) => k.endsWith("g"))];
  const side = (all: readonly SquareDancer[]) => { const n = all.map((k) => k[0]).join(""); return n === "1234" ? "" : n === "13" ? "head " : n === "24" ? "side " : null; };
  if (keys.length === 8) return "everybody";
  const [b, g] = [side(boys), side(girls)];
  if (girls.length === 0 && b !== null) return `the ${b}boys`;
  if (boys.length === 0 && g !== null) return `the ${g}girls`;
  if (b !== null && b === g) return `the ${b.trim()}s`;
  if (keys.length === 1) return `one of the ${boys.length === 0 ? "girls" : "boys"}`;
  return `${String(keys.length)} of the ${boys.length === 0 ? "girls" : girls.length === 0 ? "boys" : "dancers"}`;
}
const capital = (s: string): string => `${s[0]?.toUpperCase() ?? ""}${s.slice(1)}`;
const does = (some: readonly SquareDancer[], verb: string): string => `${capital(whoAre(some))} ${verb}${some.length === 1 ? "s" : ""}`;
/** Turns, to the nearest quarter. */
const around = (degrees: number): string => {
  const quarters = Math.round(degrees / 90);
  const [whole, part] = [Math.floor(quarters / 4), ["", "¼", "½", "¾"][quarters % 4] ?? ""];
  if (quarters === 0) return "no turns";
  return whole === 0 ? `${part} of a turn` : `${String(whole)}${part} ${quarters === 4 ? "turn" : "turns"}`;
};

export function flowNotes(danced: readonly Danced[], saying: (call: SquareCall) => string): readonly Note[] {
  const notes: Note[] = [];
  const snags = snagsIn(danced);
  danced.forEach((next, i) => {
    const before = danced[i - 1];
    if (before === undefined) return;
    for (const hand of ["left", "right"] as const) {
      const who = snags.filter((s) => s.call === i && s.hand === hand).map((s) => s.dancer);
      if (who.length > 0) notes.push({ about: "free", look: true, says: `${does(who, "need")} the ${hand} hand for ${saying(next.call)}, just after using it in ${saying(before.call)}.`, at: [i - 1, i] });
    }
  });
  if (notes.length === 0) notes.push({ about: "free", look: false, says: "Going from call to call, the hand they need is free.", at: [] });

  const spins = spinsIn(danced);
  const one = spins.reduce((a, b) => (Math.abs(b.by) > Math.abs(a.by) ? b : a));
  const far = Math.abs(one.by);
  if (far > 0) {
    const same = spins.filter((s) => s.from === one.from && s.to === one.to && s.by === one.by).map((s) => s.dancer);
    const says = far >= TOO_FAR ? `${does(same, "make")} ${around(far)} to the ${one.by > 0 ? "left" : "right"} with no rest from it.` : `The most anybody turns one way without a rest is ${around(far)}.`;
    notes.push({ about: "turning", look: far >= TOO_FAR, says, at: Array.from({ length: one.to - one.from + 1 }, (_, k) => one.from + k) });
  }
  const turned = turnedIn(danced);
  const lopsided = turned.filter(({ left, right }) => left + right >= MUCH && Math.max(left, right) >= MOSTLY * (left + right));
  for (const way of ["left", "right"] as const) {
    const who = lopsided.filter((t) => (t.left > t.right) === (way === "left")).map((t) => t.dancer);
    if (who.length > 0) notes.push({ about: "balance", look: true, says: `${capital(whoAre(who))} nearly always ${who.length === 1 ? "turns" : "turn"} to the ${way}.`, at: [] });
  }
  if (lopsided.length === 0) {
    const [left, right] = [turned.reduce((a, t) => a + t.left / 8, 0), turned.reduce((a, t) => a + t.right / 8, 0)];
    notes.push({ about: "balance", look: false, says: `On average, ${around(left)} to the left and ${around(right)} to the right.`, at: [] });
  }
  return notes;
}
