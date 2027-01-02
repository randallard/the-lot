/**
 * 🧪 **Learning at speed** (Ryan, 2027-01-01, exploratory): *"every new move taught, then mixed in at speed with music - … using it frequently for a bit … then mixing all moves that we know for a bit at
 * speed with music and repeat that process with one or maybe two moves at a time"*. Each lesson goes through its moves once with no music, then `focus` in order, and then whatever's fit to follow from
 * every lesson so far. `course.test.ts` holds it all to square-one. Pure.
 */
import { dance, DANCERS, SQUARED_SET, type Danced, type SquareCall, type SquareCallId, type SquareDancer, type SquareSet } from "square-one";
import { c } from "../guide/way";
import { isNumber, isRecord, readStoredJson } from "../services/json-guards";
import type { Role } from "./lesson";

/** Home, or on the circle facing their partner or their corner: between calls, a stretch of dancing starts and ends at one of these. */
export type Where = "home" | "partner" | "corner";
export interface Bit { readonly from: Where; readonly to: Where; readonly calls: readonly SquareCall[] }
/** From `before`, out of a squared set. */
export interface Teach { readonly id: SquareCallId; readonly before: readonly SquareCall[]; readonly call: SquareCall; readonly line: string; /** What sort of it this is, if it's gone through more than one way. */ readonly which?: string }
export interface CourseLesson { readonly name: string; readonly teach: readonly Teach[]; readonly focus: readonly Bit[]; readonly mix: readonly Bit[] }

const [LEFT, RIGHT, DOSADO, HOME] = [c("allemande-left"), c("allemande-right"), c("dosado"), c("promenade")];
const [PASS, BACK, STAR, TWIRL, WHEEL, THRU] = [c("pass-thru", "heads"), c("u-turn-back", "heads"), c("star-thru"), c("california-twirl"), c("wheel-around"), c("right-and-left-thru", "heads")];
const [GRAND, SQUARE, SWING, CIRCLE, UP] = [c("right-and-left-grand"), c("square-thru", "heads", 4), c("swing"), c("circle-left", "all", 2), c("forward-and-back")];
const bit = (from: Where, to: Where, ...calls: readonly SquareCall[]): Bit => ({ from, to, calls });
const teach = (line: string, ...calls: readonly [...SquareCall[], SquareCall]): Teach => {
  const call = calls.at(-1) ?? LEFT;
  return { id: call.call, before: calls.slice(0, -1), call, line };
};

export const LESSONS: readonly CourseLesson[] = [
  {
    name: "Allemande Left and Right",
    teach: [
      teach("Your corner, by the left. Walk right round each other, and come back to your partner.", LEFT),
      teach("Now your partner, by the right. Walk right round, and come back to your corner.", LEFT, RIGHT),
    ],
    focus: [bit("home", "corner", LEFT, RIGHT, LEFT, RIGHT, LEFT, RIGHT)],
    mix: [bit("corner", "partner", LEFT), bit("partner", "corner", RIGHT), bit("home", "partner", LEFT)],
  },
  {
    name: "Dosado",
    teach: [teach("Walk round each other, back to back, and never turn while you do it. It’s whoever you’re facing.", LEFT, DOSADO)],
    focus: [bit("home", "partner", LEFT, DOSADO, RIGHT, DOSADO, LEFT, DOSADO)],
    mix: [bit("partner", "corner", DOSADO, RIGHT), bit("partner", "corner", RIGHT, DOSADO), bit("corner", "partner", DOSADO, LEFT), bit("corner", "partner", LEFT, DOSADO), bit("home", "partner", LEFT, DOSADO)],
  },
  {
    name: "Promenade",
    teach: [teach("Side by side with your partner, and walk round the set together till you’re home.", LEFT, DOSADO, HOME)],
    focus: [bit("home", "home", LEFT, DOSADO, HOME), bit("home", "home", LEFT, RIGHT, LEFT, DOSADO, HOME), bit("home", "home", LEFT, DOSADO, RIGHT, DOSADO, LEFT, DOSADO, HOME)],
    mix: [bit("partner", "home", HOME), bit("partner", "home", DOSADO, HOME), bit("corner", "home", LEFT, HOME)],
  },
  {
    name: "Pass Thru and U-Turn Back",
    teach: [
      teach("Walk ahead past the one you’re facing, right shoulder to right shoulder, and stay facing that way.", PASS),
      teach("Turn round on your own spot, in toward your partner.", PASS, BACK),
      { ...teach("You and your partner have traded places. It’s still in toward your partner, so now it’s the other way round.", PASS, BACK, PASS, BACK), which: "the other way" },
    ],
    focus: [bit("home", "home", PASS, BACK, PASS, BACK), bit("home", "partner", PASS, BACK, PASS, BACK, LEFT, DOSADO), bit("partner", "home", HOME), bit("home", "home", PASS, BACK, PASS, BACK)],
    mix: [bit("home", "home", PASS, BACK, PASS, BACK), bit("home", "partner", PASS, BACK, PASS, BACK, LEFT)],
  },
  {
    name: "Star Thru and California Twirl",
    teach: [
      teach("Boy’s right hand, girl’s left. She goes under, he goes round, and you end up side by side.", LEFT, STAR),
      teach("Join inside hands. She goes under, he goes round, and you’ve turned your couple about.", LEFT, STAR, TWIRL),
    ],
    focus: [bit("home", "home", LEFT, STAR, TWIRL), bit("home", "home", LEFT, DOSADO, STAR, TWIRL), bit("home", "home", PASS, { ...TWIRL, who: "heads" }, PASS, { ...TWIRL, who: "heads" }), bit("home", "home", LEFT, STAR, TWIRL)],
    mix: [bit("partner", "home", STAR, TWIRL), bit("partner", "home", DOSADO, STAR, TWIRL), bit("home", "home", PASS, { ...TWIRL, who: "heads" }, PASS, { ...TWIRL, who: "heads" })],
  },
  {
    name: "Wheel Around",
    teach: [teach("Turn half round as a couple. The one on the left backs up.", PASS, { ...WHEEL, who: "heads" })],
    focus: [bit("home", "home", LEFT, STAR, WHEEL), bit("home", "home", PASS, { ...WHEEL, who: "heads" }, PASS, { ...WHEEL, who: "heads" }), bit("home", "home", LEFT, DOSADO, STAR, WHEEL)],
    mix: [bit("partner", "home", STAR, WHEEL), bit("home", "home", PASS, { ...WHEEL, who: "heads" }, PASS, { ...WHEEL, who: "heads" })],
  },
  {
    name: "Right and Left Thru",
    teach: [teach("Pull by with the right, then a courtesy turn, and you’re facing back in.", THRU)],
    focus: [bit("home", "home", THRU, THRU), bit("home", "partner", { ...STAR, who: "heads" }, { ...THRU, who: "centers" }, { ...PASS, who: "centers" }, LEFT), bit("partner", "home", DOSADO, HOME), bit("home", "home", THRU, THRU)],
    mix: [bit("home", "home", THRU, THRU), bit("home", "partner", { ...STAR, who: "heads" }, { ...THRU, who: "centers" }, { ...PASS, who: "centers" }, LEFT)],
  },
  {
    name: "Right and Left Grand",
    teach: [teach("Right hand to your partner and pull by, then left to the next, right, and left, all round the ring.", LEFT, GRAND)],
    focus: [bit("home", "home", LEFT, GRAND, HOME), bit("home", "home", LEFT, RIGHT, LEFT, GRAND, HOME), bit("home", "home", LEFT, DOSADO, GRAND, HOME)],
    mix: [bit("partner", "home", GRAND, HOME), bit("home", "home", GRAND, HOME)],
  },
  {
    name: "Square Thru and Swing",
    teach: [
      teach("Right hand pull by, turn a quarter, left hand pull by. Count four hands, and don’t turn after the last one.", SQUARE),
      teach("Step in close and swing. Finish with the girl on the boy’s right.", LEFT, SWING),
    ],
    focus: [bit("home", "partner", SQUARE, LEFT), bit("partner", "home", SWING), bit("home", "partner", SQUARE, DOSADO, LEFT), bit("partner", "home", SWING, HOME)],
    mix: [bit("home", "partner", SQUARE, LEFT), bit("partner", "home", SWING), bit("partner", "home", SWING, HOME)],
  },
  {
    name: "Circle Left, and Forward and Back",
    teach: [
      teach("Join hands and walk round to the left. Halfway, and you’re across from home.", CIRCLE),
      teach("Up to the middle for four beats, and back for four. That’s one for the music.", UP),
    ],
    focus: [bit("home", "partner", CIRCLE, LEFT), bit("partner", "home", HOME), bit("home", "home", UP), bit("home", "partner", CIRCLE, UP, LEFT), bit("partner", "home", DOSADO, HOME)],
    mix: [bit("home", "partner", CIRCLE, LEFT), bit("home", "home", UP), bit("home", "partner", CIRCLE, UP, LEFT)],
  },
];

const boyOf = (k: SquareDancer): number => Number(k.charAt(0));
/** Whose turn it is with them: their own partner, or their corner, who's on a boy's left and a girl's right. Null if it's somebody else, or nobody. */
export function whoWith({ steps }: Danced, me: SquareDancer): { readonly other: SquareDancer; readonly is: "partner" | "corner" | null } | null {
  const two = steps[0]?.pairs.find((p) => p.includes(me));
  const other = two?.find((k) => k !== me);
  if (other === undefined) return null;
  const [boy, girl] = me.endsWith("b") ? [boyOf(me), boyOf(other)] : [boyOf(other), boyOf(me)];
  return { other, is: me.endsWith("b") === other.endsWith("b") ? null : boy === girl ? "partner" : girl === ((boy + 2) % 4) + 1 ? "corner" : null };
}
export const partnerOf = (me: SquareDancer): SquareDancer => DANCERS.find((k) => k !== me && boyOf(k) === boyOf(me)) ?? me;
export const cornerOf = (me: SquareDancer): SquareDancer => DANCERS.find((k) => k.endsWith("b") !== me.endsWith("b") && (me.endsWith("b") ? boyOf(k) === ((boyOf(me) + 2) % 4) + 1 : boyOf(me) === ((boyOf(k) + 2) % 4) + 1)) ?? me;

export function danceOne(at: SquareSet, call: SquareCall): Danced {
  const d = dance(at, call);
  if (d === null) throw new RangeError(`course: ${call.who} ${call.call} isn't there to call`);
  return d;
}
export function placeOf({ before, call }: Teach): { readonly at: SquareSet; readonly danced: Danced } {
  const at = before.reduce((s, k) => danceOne(s, k).after, SQUARED_SET);
  return { at, danced: danceOne(at, call) };
}

/** How many lessons they've finished, in each part. */
export type Reached = Readonly<Record<Role, number>>;
const WHERE = "townage-dance-course";
const upTo = (v: unknown): number => (isNumber(v) ? Math.max(0, Math.min(LESSONS.length, Math.floor(v))) : 0);
export const readReached = (v: unknown): Reached => (isRecord(v) ? { boy: upTo(v["boy"]), girl: upTo(v["girl"]) } : { boy: 0, girl: 0 });
export const loadReached = (): Reached => readReached(readStoredJson(WHERE));
export const saveReached = (r: Reached): void => { try { localStorage.setItem(WHERE, JSON.stringify(r)); } catch { /* It's only forgotten. */ } };
export const finishedOne = (r: Reached, role: Role, n: number): Reached => ({ ...r, [role]: Math.max(r[role], n + 1) });
/** Where they pick up: the first they've not finished, or the last of all. */
export const nextLesson = (r: Reached, role: Role): number => Math.min(r[role], LESSONS.length - 1);
