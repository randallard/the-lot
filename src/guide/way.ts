/** 🧪 What a lesson for one move is made of (2026-12-30, exploratory), and short ways to write one down. */
import type { SquareCall } from "square-one";

export interface Way {
  /** What he calls first, to get them where it can be called. */
  readonly setup: readonly SquareCall[];
  readonly call: SquareCall;
  /** Before it's called, and once they've danced it. */
  readonly before: string;
  readonly after: string;
  /** What he says would come next, so each has to be there to press in its turn. */
  readonly next?: readonly SquareCall[];
}
export interface Move { readonly id: SquareCall["call"]; readonly name: string; readonly tell: string; readonly ways: readonly Way[] }
/** Moves that belong together, to pick one from. */
export interface Chapter { readonly name: string; readonly moves: readonly Move[] }

export const c = (call: SquareCall["call"], who: SquareCall["who"] = "all", count?: SquareCall["count"], more: Partial<SquareCall> = {}): SquareCall => ({ call, who, ...(count === undefined ? {} : { count }), ...more });
export const way = (setup: readonly SquareCall[], call: SquareCall, before: string, after: string, ...next: readonly SquareCall[]): Way => ({ setup, call, before, after, ...(next.length === 0 ? {} : { next }) });

export const TWO = c("square-thru", "heads", 2);
export const FOUR = c("square-thru", "heads", 4);
export const STAR = c("star-thru", "heads");
export const PASS = c("pass-thru");
export const BY = c("trade-by");
export const SLIDE = c("slide-thru");
export const FIX = c("right-and-left-thru");
export const LEFT = c("allemande-left");
export const GRAND = c("right-and-left-grand");
export const WAVE = c("ocean-wave");
export const VEER = c("veer-left");
export const TOUCH = c("touch-a-quarter");
