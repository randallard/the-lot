/** 🧪 What there is to practice the timing of: a few short dances, each of them home by a Right and Left Grand, and whatever's been kept on this device. */
import { dance, SQUARED_SET, type Danced, type SquareCall, type SquareSet } from "square-one";
import { danceChain, savedChains } from "../chains/saved-chains";
import { beatsOf, saying } from "../dance/called";
import { PLUCKER } from "../guide/plucker";
import { levelOf } from "../levels/levels";
import { wordsOn, type Step } from "./timing";

export interface Move extends Step { readonly danced: Danced; /** Where they are once they've danced it. */ readonly after: SquareSet }
export interface Dance { readonly id: string; readonly name: string; readonly level: "mainstream" | "plus" | "yours"; readonly calls: readonly SquareCall[] }

const c = (call: SquareCall["call"], who: SquareCall["who"] = "all", count?: SquareCall["count"]): SquareCall => ({ call, who, ...(count === undefined ? {} : { count }) });
const SQUARE_THRU = c("square-thru", "heads", 4);
const HOME = [c("allemande-left"), c("right-and-left-grand")];
export const DANCES: readonly Dance[] = [
  { id: "plucker", name: "Ryan’s Chicken Plucker", level: "mainstream", calls: PLUCKER.map((s) => s.call) },
  { id: "swing", name: "Swing Thru, Boys Run", level: "mainstream", calls: [SQUARE_THRU, c("swing-thru"), c("run", "boys"), c("wheel-and-deal"), ...HOME] },
  { id: "ferris", name: "Ferris Wheel", level: "mainstream", calls: [SQUARE_THRU, c("swing-thru"), c("run", "boys"), c("ferris-wheel"), c("pass-thru", "centers"), ...HOME] },
  { id: "quick", name: "Quick ones: Veer Left, Bend the Line", level: "mainstream", calls: [c("lead-right", "heads"), c("veer-left"), c("bend-the-line"), c("square-thru", "all", 2), ...HOME] },
  { id: "ocean", name: "Pass the Ocean, Extend", level: "mainstream", calls: [c("pass-the-ocean", "heads"), c("extend"), c("swing-thru"), c("swing-thru"), c("extend"), c("trade-by"), ...HOME] },
  { id: "neighbor", name: "Follow Your Neighbor", level: "plus", calls: [SQUARE_THRU, c("touch-a-quarter"), c("follow-your-neighbor"), ...HOME] },
  { id: "boat", name: "Load the Boat", level: "plus", calls: [SQUARE_THRU, c("slide-thru"), c("load-the-boat"), c("square-thru", "all", 2), ...HOME] },
  { id: "track", name: "Track 2", level: "plus", calls: [c("star-thru", "heads"), c("double-pass-thru"), c("track-2"), c("circulate"), c("right-and-left-thru"), ...HOME] },
];
/** The dances they've called and kept, newest first, as many as fit in a list. */
export const yours = (): readonly Dance[] => [...savedChains()].sort((a, b) => b.at - a.at).slice(0, 12).map((k) => {
  const names = k.calls.map(saying);
  return { id: String(k.id), name: `${names.slice(0, 2).join(", ")}${names.length > 2 ? "…" : ""}`, level: "yours", calls: k.calls };
});

/** As they'll dance it, home again, or null if one of the calls can't be danced any more. */
export function movesOf(calls: readonly SquareCall[]): readonly Move[] | null {
  const danced = danceChain(SQUARED_SET, calls);
  if (danced === null) return null;
  const last = danced.at(-1);
  // They promenade by themselves after a Right and Left Grand.
  const home = last?.call.call === "right-and-left-grand" ? dance(last.after, { call: "promenade", who: "all" }) : null;
  let at = SQUARED_SET;
  return [...danced, ...(home === null ? [] : [home])].map((d: Danced) => {
    const name = saying(d.call);
    const move = { name, words: wordsOn(name), beats: Math.max(1, Math.round(beatsOf(at, d))), auto: d === home || (d.call.call === "promenade" && d === last && danced.at(-2)?.call.call === "right-and-left-grand"), hard: levelOf(d.call.call) === "plus", danced: d, after: d.after };
    at = d.after;
    return move;
  });
}
