/**
 * 🧪 **NPC Ryan's first lesson: the Chicken Plucker** (2026-12-30, exploratory). Somebody learning to call has nearly always danced these, so it's
 * the calling that's new. It's the one Ryan learned, with a Pass Thru and a Trade By where others Dive Thru. He leads them through it once, then they do it by themselves. Nothing's drawn in here, and the words are his.
 */
import { DANCERS, formationOf, isAllemande, isGrand, type Danced, type SquareCall, type SquareSet } from "square-one";
import { FIRST, HOMES, homeWith, MOVES, type Learning } from "./moves";
import type { Spotting } from "./picture";
import type { Beating } from "./beat";

interface Step { readonly call: SquareCall; readonly say: string }
const step = (say: string, call: SquareCall["call"], who: SquareCall["who"] = "all", count?: 4): Step => ({ say, call: { call, who, ...(count === undefined ? {} : { count }) } });
export const PLUCKER: readonly Step[] = [
  step("You’ve danced a Chicken Plucker. Now you get to call one! Start with the heads.", "square-thru", "heads", 4),
  step("Everybody’s got their corner, so you could Allemande Left right now. Let’s take the long way instead.", "right-and-left-thru"),
  step("Now pass them thru. Half of them will be facing out.", "pass-thru"),
  step("Trade By turns those around, and everybody meets somebody new.", "trade-by"),
  step("Halfway. The boys have their right-hand girl now, not their corner. So we do it all again.", "right-and-left-thru"),
  step("Pass Thru again.", "pass-thru"),
  step("And Trade By. Watch who they meet.", "trade-by"),
  step("Corners again, and everybody’s in order. That’s your Allemande Left!", "allemande-left"),
  step("And there’s their partner. After this they promenade home on their own.", "right-and-left-grand"),
];
const isLike = (a: SquareCall, b: SquareCall): boolean => a.call === b.call && a.count === b.count && (a.who === b.who || (b.who === "heads" && a.who === "sides"));

/** Out of what's legal, the calls of a Chicken Plucker. They may Allemande when it's wrong, and find out, but not from home, where it's no lesson. */
export function inPlucker(at: SquareSet, legal: readonly Danced[]): readonly Danced[] {
  const home = formationOf(at) === "squared-set";
  return legal.filter(({ call }) => PLUCKER.some((p) => isLike(call, p.call)) && (home ? call.call === "square-thru" : call.call !== "right-and-left-grand" || isGrand(at)));
}
/** Only the one he's pointing at. */
export const onlyStep = (n: number, legal: readonly Danced[]): readonly Danced[] => legal.filter(({ call }) => { const s = PLUCKER[n]; return s !== undefined && isLike(call, s.call) && call.who === s.call.who; });

const keyOf = (at: SquareSet): string => DANCERS.map((k) => `${String(at[k].x)} ${String(at[k].y)} ${String(((at[k].facing % 360) + 360) % 360)}`).join();
/** What to call next to get them home the shortest way, or null if there's none in a Chicken Plucker. */
export function nudge(at: SquareSet, offers: (at: SquareSet) => readonly Danced[]): Danced | null {
  const seen = new Set([keyOf(at)]);
  let edge: readonly { readonly first: Danced | null; readonly at: SquareSet }[] = [{ first: null, at }];
  while (edge.length > 0) {
    const next: { readonly first: Danced; readonly at: SquareSet }[] = [];
    for (const from of edge) for (const d of inPlucker(from.at, offers(from.at))) {
      const first = from.first ?? d;
      if (d.call.call === "right-and-left-grand" || (d.call.call === "allemande-left" && isAllemande(from.at))) return first;
      if (d.call.call === "allemande-left" || seen.has(keyOf(d.after))) continue;
      seen.add(keyOf(d.after));
      next.push({ first, at: d.after });
    }
    edge = next;
  }
  return null;
}
/** Why the call they've just done was the wrong Allemande Left, or null if it wasn't one. */
export function whyWrong(last: Danced | null): string | null {
  if (last?.call.call !== "allemande-left" || isGrand(last.after)) return null;
  // "1b" is the first boy, and his corner's the fourth girl.
  const corners = last.steps[0]?.pairs.every((two) => { const [boy, girl] = [...two].sort((a, b) => a.charCodeAt(1) - b.charCodeAt(1)); return (Number(boy?.[0]) + 3) % 4 === Number(girl?.[0]) % 4; }) ?? false;
  return corners
    ? "They had their corners, but the couples were out of order, so that’s not their partner. Happens to us all."
    : "Those weren’t their corners, so there’s no Right and Left Grand from here. Happens to us all.";
}

/**
 * Meeting him, then being led, their turn, and what may come up in it. Then the set's picture, what its words are, and looking for an Allemande Left in it.
 * Then a move at a time: what it's for, calling it a `way`, getting home from there (`own`), the `next` way, and home with it by themselves (`free`).
 * Then music: a tune, how fast, calling `ahead`, a dance on the `beat`, and how that went.
 * Then the microphone: a dance read `aloud` off a card, and one `byvoice` with nothing to read.
 * Then looking `back` at two dances they know, and calling one that's `better`.
 */
export type Part = "peek" | "hello" | "menu" | "npc" | "led" | "turn" | "alone" | "nudged" | "ready" | "picture" | "words" | "corners" | "spot" | "seen" | "tell" | "way" | "own" | "next" | "mine" | "free" | "moved" | "tune" | "tempo" | "ahead" | "beat" | "beaten" | "mic" | "aloud" | "heard" | "byvoice" | "voiced" | "back" | "rough" | "again" | "yours" | "better" | "looked" | "finished";
export interface Lesson {
  readonly part: Part;
  /** How many times they've got them home by themselves. */
  readonly homes: number;
  readonly spot?: Spotting;
  readonly learn?: Learning;
  readonly beat?: Beating;
  /** The dance of theirs he's looking at. */
  readonly theirs?: readonly SquareCall[];
  /** They've asked what's next, and he's saying. */
  readonly hint?: boolean;
  /** The way they just called ended at home, so he hasn't said where it left them. */
  readonly ended?: boolean;
  /** He got them home, so it isn't one of theirs. */
  readonly helped?: boolean;
}
export const HELLO: Lesson = { part: "peek", homes: 0 };
export const ENOUGH = 2;
/** Everybody's home, by these calls, and this many of them on the beat. It only counts as one if it was a Chicken Plucker's, start to finish. */
export function gotHome(l: Lesson, calls: readonly SquareCall[], stars = 0): Lesson {
  if (l.part === "beat") return l.helped === true ? { ...l, helped: false } : { ...l, part: "beaten", beat: { gold: l.beat?.gold ?? true, stars } };
  if (l.part === "aloud" || l.part === "byvoice") return l.helped === true ? { ...l, helped: false } : { ...l, part: l.part === "aloud" ? "heard" : "voiced" };
  if (l.part === "better") return l.helped === true ? { ...l, helped: false } : { ...l, part: "looked", theirs: calls };
  if (l.part === "led") return { ...l, part: "turn" };
  if (l.part === "way") {
    // One that takes them all the way home, like a Swing.
    const learn = homeWith(l.learn ?? FIRST, calls);
    return learn.way === l.learn?.way ? l : { ...l, helped: false, learn, ended: true, part: learn.way >= (MOVES[learn.move]?.ways.length ?? 0) ? "mine" : "next" };
  }
  // By voice they can call it without waiting for him to ask. What was on its way home when he started isn't that.
  if (l.part === "tell" || l.part === "next" || l.part === "mine") {
    if (l.helped === true) return { ...l, helped: false };
    const learn = homeWith(l.learn ?? FIRST, calls);
    if (learn === l.learn) return l;
    if (l.part === "mine") return learn.homes.length === 0 ? l : { ...l, learn, part: learn.homes.length >= HOMES ? "moved" : "free" };
    return learn.way === l.learn?.way ? l : { ...l, learn, ended: false, part: learn.way >= (MOVES[learn.move]?.ways.length ?? 0) ? "mine" : "next" };
  }
  if (l.part === "own" || l.part === "free") {
    const { helped = false, hint: _, ended: __, ...rest } = l;
    const was = l.learn ?? FIRST;
    // From a way he's shown them, however they got home, they've called it and seen where it goes.
    if (l.part === "free" && helped) return { ...rest, helped: false };
    const learn = homeWith(was, calls);
    if (l.part === "free") return { ...rest, helped: false, learn, part: learn.homes.length >= HOMES ? "moved" : "free" };
    return { ...rest, helped: false, learn, part: learn.way >= (MOVES[learn.move]?.ways.length ?? 0) ? "mine" : "next" };
  }
  if (l.part !== "alone" && l.part !== "nudged") return l;
  const theirs = calls.every((c) => c.call === "promenade" || PLUCKER.some((p) => isLike(c, p.call))) && calls.some((c) => c.call === "right-and-left-grand");
  const homes = l.homes + (theirs ? 1 : 0);
  return { part: homes >= ENOUGH ? "ready" : "alone", homes };
}

const WHERE = "square-dance-guide";
/** He says hello to somebody who's never been here, and again if they left before he was done: `been` is whether there's anything of theirs already. */
export const isNew = (been: boolean): boolean => { try { const met = localStorage.getItem(WHERE); return met === "learning" || (met === null && !been); } catch { return false; } };
const write = (how: "learning" | "met"): void => { try { localStorage.setItem(WHERE, how); } catch { /* He'll go by what else is kept. */ } };
export const startLearning = (): void => { write("learning"); };
export const metHim = (): void => { write("met"); };

/** How far through they'd got, for when they're back: the picture, which move, the music, calling out loud, or looking back. */
export type Reached = "picture" | "music" | "voice" | "review" | number;
const REACHED = "square-dance-guide-at";
/** A move's kept by its name, as there'll be more of them. It was a number when there were nine. */
export const reached = (): Reached | null => {
  try {
    const at = localStorage.getItem(REACHED);
    if (at === null || at === "picture" || at === "music" || at === "voice" || at === "review") return at;
    const n = /^\d$/.test(at) ? Number(at) : MOVES.findIndex((m) => m.id === at);
    return n >= 0 && n < MOVES.length ? n : null;
  } catch { return null; }
};
export const keepReached = (at: Reached): void => { try { localStorage.setItem(REACHED, typeof at === "number" ? MOVES[at]?.id ?? "picture" : at); } catch { /* They can pick it from the menu. */ } };
/** Whether he's somebody they know, so he asks where to start in place of saying who he is. */
export const knowsHim = (): boolean => { try { return localStorage.getItem(WHERE) === "met" || reached() !== null; } catch { return false; } };
