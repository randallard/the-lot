/**
 * 🧪 **NPC Ryan's last lesson: looking back at a dance** (2026-12-30, exploratory). Two they know, to show what the marks are for, and then one of their own with
 * nothing worth changing. What he points at is what the review itself says (`chains/relation.ts`), so he can't disagree with it.
 */
import { SQUARED_SET, type Danced, type SquareCall } from "square-one";
import { FOR_FUN, relations, type Relation } from "../chains/relation";
import { danceChain } from "../chains/saved-chains";
import { saying } from "../dance/called";
import { formationName } from "../dance/fasr-words";
import { HOMEWARD } from "./moves";
import { PLUCKER } from "./plucker";

const HOME: SquareCall = { call: "promenade", who: "all" };
const LONG: readonly SquareCall[] = [...PLUCKER.map((s) => s.call), HOME];
/** The first way home he showed them, and the long way round. */
export const LOOKS = { back: LONG.filter((_, n) => n === 0 || n >= LONG.length - 3), again: LONG } as const;
/** Calls enough to be worth looking at, leaving out the promenade nobody calls. */
export const ENOUGH_CALLS = 6;

export interface Looked { readonly danced: readonly Danced[]; readonly all: readonly Relation[] }
export function lookOver(calls: readonly SquareCall[]): Looked | null {
  const danced = danceChain(SQUARED_SET, calls);
  return danced === null ? null : { danced, all: relations(danced, formationName) };
}
/** Where a mark is, counting from 0. */
export const marked = (all: readonly Relation[], is: (r: Relation) => boolean): readonly number[] => all.flatMap((r, n) => (is(r) ? [n] : []));

export interface Verdict { readonly good: boolean; readonly text: string; readonly at: readonly number[] }
/** What he makes of theirs: the first thing worth changing, or that there's nothing. */
export function verdict(calls: readonly SquareCall[]): Verdict {
  const looked = lookOver(calls);
  const n = calls.filter(({ call }) => call !== "promenade").length;
  if (looked === null) return { good: false, text: "I lost track of that one. Call me another?", at: [] };
  const at = marked(looked.all, (r) => r.tone === "change");
  const first = at.find((k) => (looked.all[k]?.why.length ?? 0) > 0) ?? at[0];
  const call = first === undefined ? undefined : calls[first];
  if (first !== undefined && call !== undefined) return { good: false, text: `Look at call ${String(first + 1)}, ${saying(call)}. ${looked.all[first]?.why[0] ?? ""} What else could go there?`, at };
  if (n < ENOUGH_CALLS) return { good: false, text: `Nothing to change, but it’s only ${String(n)} ${n === 1 ? "call" : "calls"}. Try for ${String(ENOUGH_CALLS)}.`, at: [] };
  const rough = marked(looked.all, (r) => r.join === "rough");
  return { good: true, text: `${String(n)} calls and nothing to change${rough.length === 0 ? "" : rough.length < FOR_FUN ? ", with a rough spot for fun" : ", with a couple of rough spots for fun"}! That’s a dance people would enjoy.`, at: [] };
}
/** The calls they have for it: the four moves, what brings people back round, and the finish. From home, only for the heads. */
export function forTheirs(at: { readonly home: boolean; readonly grand: boolean }, legal: readonly Danced[]): readonly Danced[] {
  return legal.filter(({ call }) => (call.call === "allemande-left" ? !at.home : call.call === "right-and-left-grand" ? at.grand && !at.home : HOMEWARD.includes(call.call) && (!at.home || call.who === "heads")));
}
