/**
 * 🧪 **A thar's star backs up while they wait, and a promenade that's told to keep walking does** (2026-12-30, exploratory), as it does on any floor: everybody goes round with it, the boys backwards and the girls forwards. Where they stand is always
 * the nearest quarter to where they are, so what fits, the hints and the way home are from there, and the rest is only how they're drawn. A call starts on its beat, and what's left over goes as they dance it.
 * square-one keeps the quarters with the call (`on`), so a chain of calls danced again comes out where it did.
 */
import { isInStar, wayOf } from "./in-star";
import type { In } from "./get-in";
import { isStarOn, waitsFor } from "./star-on";
import { dance, DANCERS, goingRound, startOf, wayRound, type Danced, type SquareCall, type SquareSet as Placements } from "square-one";

const QUARTER = Math.PI / 2;
/** How long a quarter of the way round takes, and how long they are getting up to that, or losing what's left over in the next call (beats). */
export const A_QUARTER = 4;
const [UP_TO, LOSES] = [1, 4];
/** Which way they go round while they wait: a thar's star, or a promenade that's keeping on walking. Counterclockwise is 1, and 0 is nowhere. In two circles it's the inside one. */
export const starWay = goingRound;
/** Two circles going opposite ways, where who's passing whom changes twice a quarter. */
const areTwo = (stand: Placements): boolean => DANCERS.some((k) => wayRound(stand, k) !== goingRound(stand));
/** How much of a quarter it is from one place to stand to the next. */
const stepOf = (stand: Placements): 0.5 | 1 => (areTwo(stand) ? 0.5 : 1);
/** A star that's waiting for a Star Promenade is twice as quick to a quarter: it's a small one, and two beats is what a star takes. */
const A_STAR = 2;
const isStar = (inside: In | null | undefined): inside is "boys" | "girls" => inside === "boys" || inside === "girls";
/** Which way they're going, and how many beats a quarter takes them: everybody, or only those `inside` in a star. */
const goingOn = (stand: Placements, inside: In | null | undefined): { readonly way: 1 | -1 | 0; readonly beats: number } => (isStar(inside) ? { way: wayOf(inside), beats: A_STAR } : { way: starWay(stand), beats: A_QUARTER });
/** How far round dancer `d` has gone, when the inside of them has gone `by`. */
export const goneBy = (stand: Placements, d: number, by: number, inside: In | null = null): number => {
  if (isStar(inside)) return isInStar(d, inside) ? by : 0;
  const key = DANCERS[d];
  return key === undefined || goingRound(stand) === 0 ? by : by * wayRound(stand, key) * goingRound(stand);
};

/** How far round they've gone since they got there (radians, counterclockwise from above), and how fast they're going (a beat). */
export interface Turn { readonly turned: number; readonly turning: number }
export const NO_TURN: Turn = { turned: 0, turning: 0 };
/** As a call ends. Out of one that has them walk on they don't break step. */
export const arriving = (call: SquareCall, stand: Placements): Turn => (call.into === "walking" ? { turned: 0, turning: (starWay(stand) * QUARTER) / A_QUARTER } : NO_TURN);
/** `by` beats later. */
export function turnsOn({ turned, turning }: Turn, by: number, stand: Placements, inside: In | null = null): Turn {
  const { way, beats } = goingOn(stand, inside);
  if (way === 0) return { turned, turning };
  const most = QUARTER / beats;
  const now = Math.min(most, Math.abs(turning) + (most / UP_TO) * by);
  return { turned: turned + (way * by * (Math.abs(turning) + now)) / 2, turning: way * now };
}
/** What's left of it `beat` beats into the next call, that takes `beats`: on as fast as they were going, and gone. */
export function leftOver({ turned, turning }: Turn, beat: number, beats: number): number {
  const over = Math.min(LOSES, beats);
  const u = Math.min(1, Math.max(0, beat / over));
  return turned * (1 - u) ** 2 * (1 + 2 * u) + turning * over * u * (1 - u) ** 2;
}
/** Beats till the star's as far round as a call that says so wants it. */
export function starsLeft({ turned }: Turn, stand: Placements, next: SquareCall | undefined): number {
  return next?.on === undefined || starWay(stand) === 0 ? 0 : Math.max(0, next.on * A_QUARTER - (Math.abs(turned) / QUARTER) * A_QUARTER);
}

const onward = new WeakMap<Placements, Placements>();
const first = new WeakMap<Placements, Placements>();
/** The same thar with its star a quarter further on, or two circles an eighth. Four of those is where it began, or eight, and the very same set, so whatever's been worked out for it needn't be again. */
export function aQuarterOn(stand: Placements): Placements {
  const known = onward.get(stand);
  if (known !== undefined) return known;
  const all = [stand];
  for (const on of areTwo(stand) ? ([0.5, 1, 1.5, 2, 2.5, 3, 3.5] as const) : ([1, 2, 3] as const)) all.push(startOf(stand, { call: "slip-the-clutch", who: "all", on }));
  // Nobody has anybody else to go on with but in two circles, where it's all different from one to the next.
  all.forEach((at, i) => { onward.set(at, all[(i + 1) % all.length] ?? stand); first.set(at, areTwo(stand) ? at : stand); });
  return onward.get(stand) ?? stand;
}
/** Where the star was when they got there. How far it is to an Allemande Left, and what's nearer to one, are the same from all four, so they're asked from here and don't change as it goes round. */
export const asTheyCame = (stand: Placements): Placements => first.get(stand) ?? stand;
/** Whether these are the same thar, however far its star's gone. */
export const isSameStar = (a: Placements, b: Placements): boolean => isStarOn(a, b) || starWay(a) !== 0 && [1, 2, 3, 4, 5, 6, 7].reduce<readonly Placements[]>((all) => [...all, aQuarterOn(all.at(-1) ?? a)], [a]).includes(b);
/** Once they're nearer the next quarter, or eighth, that's where they stand. */
export function settled(stand: Placements, { turned, turning }: Turn): { readonly stand: Placements; readonly turn: Turn; /** How much of a quarter that was. */ readonly on: number } | null {
  const step = stepOf(stand);
  return starWay(stand) === 0 || Math.abs(turned) < (step * QUARTER) / 2 ? null : { stand: aQuarterOn(stand), turn: { turned: turned - starWay(stand) * step * QUARTER, turning }, on: step };
}
/** A star that's waiting, once it's nearer the next quarter: what's left of its turn. */
export const starGone = ({ turned, turning }: Turn, who: "boys" | "girls"): Turn | null => (Math.abs(turned) < QUARTER / 2 ? null : { turned: turned - wayOf(who) * QUARTER, turning });
/** Where a call that says how far round it wants them starts from, now they're there. */
export function startsAt(stand: Placements, call: SquareCall, { turned, turning }: Turn): { readonly stand: Placements; readonly turn: Turn } {
  const way = starWay(stand);
  return call.on === undefined || way === 0 ? { stand, turn: { turned, turning } } : { stand: startOf(stand, call), turn: { turned: turned - way * call.on * QUARTER, turning } };
}
const same = (a: Placements, b: Placements): boolean => DANCERS.every((k) => a[k].x === b[k].x && a[k].y === b[k].y && (a[k].facing - b[k].facing) % 360 === 0);
const picked = new WeakMap<Danced, Danced>();
/** The call as it was picked, for whoever remembers it by that. */
export const asPicked = (danced: Danced): Danced => picked.get(danced) ?? danced;
/** Calls picked from another quarter of the star, from where it is now. */
export function fromHere(stand: Placements, calls: readonly Danced[], inside: In | null = null): readonly Danced[] {
  const [first] = calls;
  if (first === undefined || (starWay(stand) === 0 && !isStar(inside)) || waitsFor(first) !== null) return calls;
  const now = dance(stand, first.call);
  if (now !== null && same(now.after, first.after)) return calls;
  const out: Danced[] = [];
  for (const was of calls) {
    const { call, picksUp, round } = was;
    const made = dance(out.at(-1)?.after ?? stand, call);
    if (made === null) break;
    const again = { ...made, ...(picksUp === undefined ? {} : { picksUp }), ...(round === undefined ? {} : { round }) };
    picked.set(again, was);
    out.push(again);
  }
  return out;
}
