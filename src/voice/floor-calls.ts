/**
 * 🧪 What a caller said → calls the floor can dance (2026-12-29, `#squares`).
 *
 * `sound-alike.ts` names calls from a formation. The floor needs more: who the call is to ("boys run"), how many hands
 * ("square thru three"), and whether it's one of the calls on offer from where all eight stand. So this walks the words with
 * the floor's own offers, moving the set on with each call it hears. It uses `sound-alike.ts`'s keys and limits: a call that's on
 * offer may be heard loosely, any other only strictly, and the closest sound wins. So a call that can't be danced from
 * here is still heard as itself, and the page can say so, instead of being bent into one that can.
 *
 * Pure: tested without a microphone.
 */
import { relationOf, type Danced, type SquareCall, type SquareCallId, type SquareSet, type Who } from "square-one";
import { whenItComesTo } from "../dance/offers";
import { VOICE_CALLS } from "./call-vocabulary";
import { normalise } from "./match-call";
import { editDistance, nearEnough, sharesWord, soundKey } from "./sound-alike";

/** What can be called from a position. */
export type Offers = (at: SquareSet) => readonly Danced[];

export interface Heard {
  /** The vocabulary's id: one of the floor's calls, or one it doesn't dance yet. */
  readonly id: string;
  /** Who it was said to; null when nobody was named. */
  readonly who: Who | null;
  /** Hands of a Square Thru, or how many a Separate goes around; null when none were said. */
  readonly count: number | null;
  /** Where a Separate ends, or that a promenade doesn't; and the way the first couple goes, when it isn't the usual. */
  readonly into?: "middle" | "walking";
  readonly way?: "left" | "right";
  /** Which way to face after a Tag the Line. */
  readonly face?: "in" | "out" | "left" | "right";
  /** Who to Swing, if it's said. */
  readonly with?: "partner" | "corner";
  /** The word after it, counting only the words that count. */
  readonly ends: number;
  /** The word it starts on, counted the same way. */
  readonly begins: number;
  /** The words it was heard in, and whether they spell it, are what it was taught, or only sound like it. */
  readonly words: string;
  readonly how: How;
}
export type How = "spelled" | "taught" | "sound";

/** How this person's phone writes a call, learned by asking for it (`teaching.ts`): the words that count, without who or how many. */
export interface Learned { readonly id: string; readonly words: readonly string[] }

const FILLER = new Set(["a", "an", "the", "to", "and", "of", "your", "you", "with"]);
const FLOOR_CALLS: ReadonlySet<string> = new Set<SquareCallId>([
  "pass-thru", "star-thru", "square-thru", "right-and-left-thru", "dosado", "california-twirl", "partner-trade", "allemande-left", "right-and-left-grand",
  "promenade", "ocean-wave", "touch-a-quarter", "swing-thru", "run", "trade", "bend-the-line", "wheel-and-deal", "circulate", "extend", "double-pass-thru",
  "trade-by", "zoom", "pass-the-ocean", "slide-thru", "pass-to-the-center", "left-square-thru", "left-swing-thru", "ferris-wheel", "couples-trade",
  "lead-right", "lead-left", "veer-left", "veer-right", "dive-thru", "box-the-gnat", "half-sashay", "rollaway", "u-turn-back",
  "courtesy-turn", "ladies-chain", "chain-down-the-line", "flutterwheel", "reverse-flutterwheel", "sweep-a-quarter", "wheel-around", "reverse-wheel-around", "first-couple-go-left",
  "circle-to-a-line", "cloverleaf", "separate", "split-two",
  "single-hinge", "couples-hinge", "scoot-back", "recycle", "spin-the-top", "cast-off-three-quarters", "fold", "cross-fold", "cross-run", "centers-in",
  "tag-the-line", "three-quarter-tag", "half-tag", "quarter-tag", "allemande-right", "single-circle-to-a-wave", "circle-left", "circle-right", "alamo-style", "balance", "right-hand-star", "left-hand-star", "forward-and-back", "wrong-way-promenade", "star-promenade", "single-file-promenade", "grand-square", "weave-the-ring", "wrong-way-grand", "swing", "arm-turn", "ladies-in-men-sashay", "dosado-to-a-wave",
  "walk-and-dodge", "turn-thru", "left-turn-thru", "eight-chain-thru", "spin-chain-thru", "dixie-style",
  "do-paso", "walk-around-the-corner", "see-saw", "allemande-thar", "wrong-way-thar", "slip-the-clutch", "shoot-the-star", "shoot-the-star-full-around", "backtrack",
  "acey-deucey", "explode-the-wave", "trade-the-wave", "fan-the-top", "chase-right", "and-roll",
  "grand-swing-thru", "follow-your-neighbor", "triple-scoot", "track-2", "linear-cycle", "peel-off", "peel-the-top", "explode-and", "load-the-boat", "crossfire", "coordinate", "dixie-grand", "and-spread", "diamond-circulate", "flip-the-diamond", "cut-the-diamond", "all-8-spin-the-top", "ping-pong-circulate", "relay-the-deucey", "spin-chain-the-gears", "spin-chain-and-exchange-the-gears", "teacup-chain",
]);
export const isFloorCall = (id: string): id is SquareCallId => FLOOR_CALLS.has(id);

/** Who, as a caller says it and a recogniser writes it ("Ed's pass through", 10-30 (10)). */
const WHO: readonly (readonly [Who, readonly string[]])[] = [
  ["heads", ["heads", "head", "head couples", "ed s", "eds"]],
  ["sides", ["sides", "side", "side couples"]],
  ["boys", ["boys", "boy", "men", "gents"]],
  ["girls", ["girls", "girl", "ladies"]],
  ["centers", ["centers", "center", "centres", "centre"]],
  ["outsides", ["ends", "end", "outsides", "outside"]],
  ["couples", ["couples"]],
  ["all", ["all 8", "everybody", "everyone", "all"]],
];

/** Numbers a recogniser writes as another word, where only a number makes sense. */
export const COUNTS: Readonly<Record<string, number>> = { "1": 1, "2": 2, "3": 3, "4": 4, too: 2, tree: 3, free: 3, for: 4, fore: 4 };

/** How many hands of an Eight Chain Thru, which is all of them if nobody says. */
const HANDS: Readonly<Record<string, number>> = { ...COUNTS, "5": 5, "6": 6, "7": 7, "8": 8 };
/** The numbers that can come after a call, and how many it is without one; null for a call that isn't counted in hands. */
const handsOf = (id: string): { readonly said: Readonly<Record<string, number>>; readonly usual: number } | null => (id === "eight-chain-thru" ? { said: HANDS, usual: 8 } : id.endsWith("square-thru") ? { said: COUNTS, usual: 4 } : null);

/** Who's named in a call that says whose arm, or who to pick up. */
const named = (words: readonly string[]): { readonly with?: "partner" | "corner" } => (words.includes("partner") ? { with: "partner" } : words.includes("corner") ? { with: "corner" } : {});
/** Whether each boy does it with his own partner, or his own corner. */
const isWith = ({ steps }: Danced, whom: "partner" | "corner" | undefined): boolean => steps[0]?.pairs.length === 4 && steps[0].pairs.every(([a, b]) => { const [boy, girl] = a.endsWith("b") ? [a, b] : [b, a]; return boy.endsWith("b") && girl.endsWith("g") && relationOf(boy, girl) === whom; });
/** Said with "left" for the left-handed one, and by the right otherwise. */
const isLeftToo = (id: string): boolean => id === "ocean-wave" || id === "touch-a-quarter" || id === "dosado" || id === "grand-swing-thru";
export const byQuarters = (id: string): boolean => id === "circle-left" || id === "circle-right" || id === "right-hand-star" || id === "left-hand-star" || id === "promenade" || id === "wrong-way-promenade" || id === "arm-turn";
/** How far round to circle, to turn a star or to promenade, in quarters. */
const AROUND = [[1, ["1/4"]], [2, ["1/2", "half", "halfway"]], [3, ["3/4"]], [4, ["full", "once"]]] as const;

/** A promenade of any kind, which can keep on walking. */
const isPromenade = (id: string): boolean => id === "promenade" || id === "wrong-way-promenade" || id === "single-file-promenade";

/** Every word that counts. "To" is filler except after "square thru", where it's a two. */
export function wordsOf(text: string): readonly string[] {
  return normalise(text).replace(/\b(square thru) (?:to|too)\b/g, "$1 2").split(" ").filter((w) => w !== "" && !FILLER.has(w));
}

interface Spelling { readonly id: string; readonly words: readonly string[]; readonly key: string }
const keyOf = (words: readonly string[]): string => words.map(soundKey).join("");
export const whoAt = (said: readonly string[], i: number): { readonly who: Who; readonly n: number } | null => {
  let best: { who: Who; n: number } | null = null;
  for (const [who, spellings] of WHO) for (const s of spellings) {
    const words = s.split(" ");
    if (words.length > (best?.n ?? 0) && words.every((w, j) => said[i + j] === w)) best = { who, n: words.length };
  }
  return best;
};

/** Calls the vocabulary spells with somebody in front ("boys run"): here, who is heard on its own. */
const DIRECTED = new Set(["run", "trade", "circulate", "fold", "cross-fold", "cross-run", "zoom"]);
const SPELLINGS: readonly Spelling[] = (() => {
  const seen = new Set<string>();
  return VOICE_CALLS.flatMap((call) => [call.say, ...call.heard, ...(call.id === "circulate" ? ["circulate", "circulated"] : [])].flatMap((s): readonly Spelling[] => {
    let words = wordsOf(s);
    if (DIRECTED.has(call.id)) words = words.slice(whoAt(words, 0)?.n ?? 0);
    if (handsOf(call.id)?.said[words.at(-1) ?? ""] !== undefined) words = words.slice(0, -1);
    const key = `${call.id} ${words.join(" ")}`;
    if (words.length === 0 || seen.has(key)) return [];
    seen.add(key);
    return [{ id: call.id, words, key: keyOf(words) }];
  }));
})();

interface Best { readonly taught?: true; readonly s: Spelling; readonly n: number; readonly d: number; readonly exact: boolean; readonly here: boolean }
/** The best call starting at word `i`: closest sound, then spelled right, then on offer, then the longer. */
function callAt(said: readonly string[], i: number, here: ReadonlySet<string>, learned: readonly Learned[]): Best | null {
  let best: Best | null = null;
  for (const s of SPELLINGS) {
    // A U-Turn Back fits nearly everywhere, so that it does says nothing: "then boys" isn't one.
    const on = here.has(s.id) && s.id !== "u-turn-back";
    // A one-word call is heard in two words only if it's long: "flutter wheel", but never "so run".
    const most = s.words.length === 1 && s.key.length < 6 ? 1 : s.words.length + 1;
    for (let n = Math.max(1, s.words.length - 1); n <= most && i + n <= said.length; n++) {
      const window = said.slice(i, i + n);
      const exact = n === s.words.length && window.every((w, j) => w === s.words[j]);
      const key = keyOf(window);
      const d = exact ? 0 : editDistance(key, s.key) / Math.max(key.length, s.key.length, 1);
      if (!exact && !nearEnough(d, s.key, on)) continue;
      const better = best === null || d < best.d || (d === best.d && (exact !== best.exact ? exact : on !== best.here ? on : n > best.n || (exact && s.words.length > best.s.words.length)));
      if (better) best = { s, n, d, exact, here: on };
    }
  }
  // The longest right spelling beats a shorter one: "left square thru" isn't "square thru", and "swing thru" isn't "swing".
  if (best?.exact === true) for (const s of SPELLINGS) if (s.words.length > best.n && s.words.every((w, j) => said[i + j] === w)) best = { s, n: s.words.length, d: 0, exact: true, here: here.has(s.id) };
  // What they've taught it counts as spelled right, but only word for word.
  for (const { id, words } of learned) if ((best?.exact !== true || words.length > best.n) && words.every((w, j) => said[i + j] === w)) best = { s: { id, words, key: keyOf(words) }, n: words.length, d: 0, exact: true, here: here.has(id), taught: true };
  return best;
}

/** The call on offer that was meant, or null. Nobody named means everyone, or whose turn it still is, or whoever it is when there's only one choice. */
export function onOffer(heard: Heard, offers: readonly Danced[], turn: Who | null = null): Danced | null {
  const count = heard.count ?? (heard.id === "separate" ? 1 : handsOf(heard.id)?.usual ?? 4);
  const same = offers.filter(({ call }) => call.call === heard.id && (!(handsOf(call.call) !== null || call.call === "separate" || byQuarters(call.call)) || (call.count ?? 4) === count)
    && ((call.call !== "separate" && !isPromenade(call.call)) || call.into === heard.into) && (call.call !== "first-couple-go-left" || call.way === (heard.way ?? "left")) && ((call.call !== "arm-turn" && !isLeftToo(call.call)) || call.way === heard.way) && (call.call !== "tag-the-line" || call.face === heard.face));
  if (heard.id === "arm-turn") {
    // Face to face it has to be said who, and it's them or nobody.
    const named = same.filter(({ call }) => call.with === heard.with);
    // In a wave they have somebody by that hand already, and it's whoever that is or it doesn't fit.
    const theirs = named.length > 0 || heard.with === undefined ? named : same.filter((d) => d.call.with === undefined && isWith(d, heard.with));
    return heard.who !== null ? theirs.find(({ call }) => call.who === heard.who) ?? null : theirs.find(({ call }) => call.who === "all") ?? theirs[0] ?? null;
  }
  // A Star Promenade's with whoever they've come to, or if somebody's named, with her.
  if (heard.id === "star-promenade" && heard.with !== undefined) {
    // The star goes on turning, so if it isn't her yet it soon will be.
    const [now] = same;
    return same.find((d) => d.picksUp === heard.with) ?? (now === undefined ? null : whenItComesTo(now, heard.with));
  }
  if (heard.id.startsWith("circle-") && /^circle (four|4)\b/.test(heard.words.replace(/^(heads|sides|centers) /, ""))) {
    // Never all eight of them, when it's four who are asked to.
    const fours = same.filter(({ steps }) => steps[0]?.figure === "circle");
    return heard.who !== null ? fours.find(({ call }) => call.who === heard.who) ?? null : fours.find(({ call }) => call.who === "all") ?? fours.find(({ call }) => call.who === turn) ?? (fours.length === 1 ? fours[0] ?? null : null);
  }
  if (heard.who !== null) return same.find(({ call }) => call.who === heard.who) ?? null;
  if (heard.id === "swing") {
    const [plain, corner] = [same.find(({ call }) => call.with === undefined) ?? null, same.find(({ call }) => call.with === "corner") ?? null];
    if (heard.with === "corner") return corner;
    // Theirs is whoever a Swing's with, unless that's their corner: where the two come to the same, he's facing her.
    const facesCorner = plain !== null && corner !== null && plain.steps[0]?.pairs.every((two) => corner.steps[0]?.pairs.some((other) => two.every((k) => other.includes(k))) === true) === true;
    return heard.with === "partner" && facesCorner ? null : plain;
  }
  // It's the sides who face, if nobody says.
  if (heard.id === "grand-square") return same.find(({ call }) => call.who === "sides") ?? null;
  return same.find(({ call }) => call.who === "all") ?? same.find(({ call }) => call.who === turn) ?? (same.length === 1 ? same[0] ?? null : null);
}

/** How many words from here say not to stop: "keep walking", "don't stop", "don't stop, don't slow down". */
function walkingOn(said: readonly string[], from: number): number {
  let next = from;
  const take = (...words: readonly (readonly string[])[]) => { if (words.every((any, j) => any.includes(said[next + j] ?? ""))) { next += words.length; return true; } return false; };
  const dont = (what: string) => take(["don"], ["t"], [what]) || take(["dont"], [what]) || take(["don"], ["t"], ["dare"], [what]) || take(["dont"], ["dare"], [what]);
  if (!take(["keep"], ["walking", "moving", "going"]) && !dont("stop")) return 0;
  if (dont("slow")) take(["down"]);
  return next - from;
}
/** What a caller says after a Separate: how many to go around, and where to; and after the first couple's been sent, where the next goes. */
function rest(id: string, said: readonly string[], from: number, starts: (i: number) => boolean): { readonly next: number; readonly count: number | null; readonly into?: "middle" | "walking"; readonly face?: "in" | "out" | "left" | "right"; readonly with?: "partner" | "corner" } {
  let next = from;
  const take = (...words: readonly (readonly string[])[]) => { if (words.every((any, j) => any.includes(said[next + j] ?? ""))) { next += words.length; return true; } return false; };
  if (id === "first-couple-go-left") {
    const at = next;
    if (take(["next"])) { take(["couple", "1"]); take(["go"]); if (!take(["left", "right"])) next = at; }
    return { next, count: null };
  }
  if (id === "swing") {
    for (const whom of ["partner", "corner"] as const) if (take([whom, `${whom}s`])) return { next, count: null, with: whom };
    return { next, count: null };
  }
  if (id === "tag-the-line") {
    // "Tag the line, face right", or only "tag the line right".
    const at = next;
    // Without "face", a left or a right may only be the start of the next call: "tag the line, right and left thru".
    const told = take(["face"]) || take(["everybody"], ["face"]);
    if (told || !starts(next)) for (const face of ["in", "out", "left", "right"] as const) if (take([face])) return { next, count: null, face };
    return { next: at, count: null };
  }
  if (isPromenade(id)) {
    // Only right after it: they're easy words to say to anybody.
    const home = take(["home"]);
    const on = walkingOn(said, next);
    if (on > 0) return { next: next + on, count: null, into: "walking" };
    if (home) return { next, count: null };
  }
  if (byQuarters(id)) {
    // Unless it's the start of the next call: "circle left, half sashay".
    if (starts(next)) return { next, count: null };
    if (take(["4"], ["quarters"]) || take(["all"], ["way"])) { take(["around", "round"]); return { next, count: 4 }; }
    for (const [count, words] of AROUND) if (take([...words])) { take(["way"]); take(["around", "round"]); return { next, count }; }
    return { next: from, count: null };
  }
  if (id !== "separate") return { next, count: null };
  take(["go"]);
  let count: number | null = null;
  if (["around", "round"].includes(said[next] ?? "")) {
    const n = { ...COUNTS, won: 1 }[said[next + 1] ?? ""];
    if (n !== undefined) { count = n; next += 2; }
  }
  const at = next;
  take(["come"]); take(["into", "in", "down", "make"]);
  if (take(["middle", "center"])) return { next, count, into: "middle" };
  if (!take(["line"])) next = at;
  return { next, count };
}

/** Every call in what was said, in order, each heard from where the ones before it leave the set. */
export function hearForFloor(text: string, start: SquareSet, offers: Offers, learned: readonly Learned[] = [], turn: (at: SquareSet) => Who | null = () => null): readonly Heard[] {
  const said = wordsOf(text);
  const out: Heard[] = [];
  let at = start;
  let now = offers(at);
  let here = new Set<string>(now.map(({ call }) => call.call));
  for (let i = 0; i < said.length;) {
    // Not after a promenade, it isn't a call, and "keep walking" sounds like one.
    const talk = walkingOn(said, i);
    if (talk > 0) { i += talk; continue; }
    const who = whoAt(said, i);
    const from = i + (who?.n ?? 0);
    const [plain, directed] = [callAt(said, i, here, learned), who === null ? null : callAt(said, from, here, learned)];
    // "Ladies chain" and "centers in" start with somebody and are calls by themselves, so a name spelled right goes first.
    const own = directed === null || (plain?.exact === true && plain.n > (who?.n ?? 0));
    const best = own ? plain : directed;
    const begins = own ? i : from;
    if (best === null) { i++; continue; }
    // Passed over when the next word starts a closer one.
    if (!best.exact) {
      // Or when somebody's named in the middle of it and the call after that is spelled right: "four ladies star right" isn't their chain.
      const named = whoAt(said, begins + 1);
      const to = begins + 1 + (named?.n ?? 0);
      if (named !== null && to < begins + best.n && callAt(said, to, here, learned)?.exact === true) { i++; continue; }
      const later = callAt(said, begins + 1, here, learned);
      if (later !== null && (later.d < best.d || (later.d === best.d && later.exact)) && !sharesWord(begins + best.n, begins + 1, later, (j) => callAt(said, j, here, learned))) { i++; continue; }
    }
    let next = begins + best.n;
    const count = handsOf(best.s.id)?.said[said[next] ?? ""] ?? null;
    if (count !== null) next++;
    const more = rest(best.s.id, said, next, (j) => callAt(said, j, here, learned)?.exact === true);
    next = more.next;
    const four = best.s.id === "ladies-chain" && best.s.words[0] === "4";
    const heard: Heard = { id: best.s.id, begins: i, who: best.s.id === "ladies-in-men-sashay" ? (["men", "boys"].includes(best.s.words[0] ?? "") ? "boys" : "girls") : four ? "girls" : own ? null : who?.who ?? null, count: count ?? more.count, ...(more.into === undefined ? {} : { into: more.into }), ...(more.face === undefined ? {} : { face: more.face }), ...(more.with === undefined ? {} : { with: more.with }), ...(best.s.id === "first-couple-go-left" && best.s.words.includes("right") ? { way: "right" as const } : {}), ...(isLeftToo(best.s.id) && best.s.words.includes("left") ? { way: "left" as const } : {}), ...(best.s.id === "star-promenade" ? named(best.s.words) : {}), ...(best.s.id === "arm-turn" ? { way: best.s.words.includes("left") ? "left" as const : "right" as const, ...named(best.s.words.slice(0, 2)) } : {}), ends: next, words: said.slice(i, next).join(" "), how: best.taught === true ? "taught" : best.d === 0 ? "spelled" : "sound" };
    out.push(heard);
    i = next;
    const danced = onOffer(heard, now, turn(at));
    if (danced === null) continue;
    at = danced.after;
    now = offers(at);
    here = new Set(now.map(({ call }) => call.call));
  }
  return out;
}

/** The words after the last call: nothing yet, or the start of the next one. */
export const leftover = (text: string, calls: readonly Heard[]): string => wordsOf(text).slice(calls.at(-1)?.ends ?? 0).join(" ");

/** How far some words are, by sound, from the nearest spelling of a call, and which call that is, among those `among` allows. */
export function nearest(words: readonly string[], among: (id: string) => boolean): { readonly id: string; readonly d: number } | null {
  const key = keyOf(words);
  let best: { id: string; d: number } | null = null;
  for (const s of SPELLINGS) {
    if (!among(s.id)) continue;
    const d = editDistance(key, s.key) / Math.max(key.length, s.key.length, 1);
    if (best === null || d < best.d) best = { id: s.id, d };
  }
  return best;
}

/** The call as said, for `saying`; null when the floor doesn't dance it. */
export const asCall = ({ id, who, count, into, way, face, with: whom }: Heard): SquareCall | null =>
  !isFloorCall(id) ? null : { call: id, who: who ?? "all", ...(id === "eight-chain-thru" ? { count: (count ?? 8) as NonNullable<SquareCall["count"]> /* cast: `HANDS` only holds 1 to 8 (ADR-0071) */ } : {}), ...(id.endsWith("square-thru") || (byQuarters(id) && (!id.endsWith("promenade") || who === "heads" || who === "sides")) ? { count: (count ?? 4) as 1 | 2 | 3 | 4 /* cast: `COUNTS` only holds 1 to 4 (ADR-0071) */ } : {}),
    ...(isPromenade(id) && into === "walking" ? { into } : {}), ...(id === "separate" ? { count: (count ?? 1) as 1 | 2 | 3 | 4 /* cast: as above (ADR-0071) */, ...(into === undefined ? {} : { into }) } : {}), ...(id === "first-couple-go-left" ? { way: way ?? "left" } : {}), ...(id === "arm-turn" ? { way: way ?? "right" } : {}), ...(isLeftToo(id) && way === "left" ? { way } : {}), ...(face === undefined ? {} : { face }), ...(whom === undefined ? {} : { with: whom }) };
/** What a call the floor doesn't dance is called. */
export const nameOf = (id: string): string => {
  const say = VOICE_CALLS.find((c) => c.id === id)?.say ?? id;
  return `${say[0]?.toUpperCase() ?? ""}${say.slice(1)}`;
};
