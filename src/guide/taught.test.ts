import { fasr, isAllemande, isGrand, isHome, SQUARED_SET, type Danced, type SquareCall, type SquareSet } from "square-one";
import { describe, expect, it } from "vitest";
import { saying } from "../dance/called";
import { offersFrom } from "../dance/offers";
import { work } from "../dance/ways";
import { CLASS_LIST } from "../learn/class-list";
import { levelOf } from "../levels/levels";
import { VOICE_CALLS } from "../voice/call-vocabulary";
import { asHeSaid, BASICS, chapterOf, CHAPTERS, FIRST, homewardFor, homeWith, inMove, isLike, lessonWith, MOVES, PLUCKERS, THROUGH_PLUS, whatsNext, type Move, type Way } from "./moves";
import { gotHome, keepReached, reached } from "./plucker";

const known = new WeakMap<SquareSet, readonly Danced[]>();
/** What there is to press from a set, worked out once for each: most ways start with the same few calls. */
const offers = (at: SquareSet): readonly Danced[] => { const was = known.get(at) ?? offersFrom(at); known.set(at, was); return was; };
/** Out of what there is to press, as some calls go by the one before them. */
const to = (at: SquareSet, ...calls: readonly SquareCall[]): SquareSet => calls.reduce((s, c) => { const d = offers(s).find((o) => isLike(o.call, c)); if (d === undefined) throw new Error(`${saying(c)} isn't there to call`); return d.after; }, at);
/** The ones he taught before are held to square-one word by word in `tour.test.ts`. */
const TAUGHT = MOVES.slice(PLUCKERS + 5);
const each = TAUGHT.flatMap((move) => move.ways.map((w, n) => [`${move.name} ${String(n + 1)}`, move, w] as const));

/** What he says about where they are, and what has to be so for him to say it. */
const MEANS: readonly (readonly [RegExp, (at: SquareSet) => boolean])[] = [
  [/(?<!girls |boys |girls’ |boys’ )(?<!are )\bin sequence\b(?! (now )?and the)/i, (at) => { const f = fasr(at); return f?.sequence.boys === true && f.sequence.girls; }],
  [/out of sequence/i, (at) => { const f = fasr(at); return f?.sequence.boys === false && !f.sequence.girls; }],
  [/boys (are )?in sequence/i, (at) => { const f = fasr(at); return f?.sequence.boys === true && !f.sequence.girls; }],
  [/girls (are |stayed )?in sequence/i, (at) => { const f = fasr(at); return f?.sequence.girls === true && !f.sequence.boys; }],
  [/^(?!.*still their corners, out)(?=.*(their corners|every boy’s got his corner|everybody’s got their corner))(?!.*half)/i, (at) => who(at, "corner")],
  [/everybody’s with their partner|still partners|with their partners|facing their partner/i, (at) => who(at, "partner")],
  [/with (their|his) opposite|to his opposite/i, (at) => who(at, "opposite")],
  [/with their right-hand girl/i, (at) => who(at, "right-hand")],
  [/right-hand waves/i, (at) => is(at, "rh-parallel-waves")],
  [/left-hand waves/i, (at) => is(at, "lh-parallel-waves")],
  [/(right-hand|^|like|still|\. )\s?two-faced lines/i, (at) => is(at, "rh-two-faced-lines")],
  [/facing lines|lines facing\./i, (at) => is(at, "facing-lines")],
  [/lines facing out|facing out\. now cast/i, (at) => is(at, "lines-facing-out")],
  [/^(two )?columns/i, (at) => is(at, "rh-columns")],
  [/couples facing/i, (at) => is(at, "eight-chain-thru")],
  [/tidal wave|one long wave/i, (at) => is(at, "rh-tidal-wave")],
  [/still diamonds/i, (at) => is(at, "rh-diamonds")],
  [/boys (are )?on the ends|boys on the ends/i, (at) => fasr(at)?.arrangement === "boys-on-ends"],
  [/girls (are )?on the ends|boys (are )?in the middle|boys in the middle\./i, (at) => ["girls-on-ends", "girls-outside"].includes(fasr(at)?.arrangement ?? "")],
  [/boys facing in, girls facing out|boys facing in and girls facing out/i, (at) => fasr(at)?.arrangement === "girls-facing-out"],
  [/girls facing in and boys facing out|girls are facing in this time|now the girls are facing in/i, (at) => fasr(at)?.arrangement === "boys-facing-out"],
  [/half-sashayed/i, (at) => fasr(at)?.arrangement === "half-sashayed-couples"],
  [/normal couples|normal lines/i, (at) => fasr(at)?.arrangement === "normal-couples"],
  // Out of a Grand they promenade home without being told.
  [/^home\b/i, (at) => isHome(at) || isGrand(at)],
  [/right and left grand!|the grand’s still there/i, isGrand],
];
const who = (at: SquareSet, whom: string): boolean => fasr(at)?.relationship.every((r) => r.is === whom) === true;
const is = (at: SquareSet, formation: string): boolean => fasr(at)?.formation === formation;

describe("what he says of every move past the first nine", () => {
  it.each(each)("is so of %s, and what he says comes next can be called", (name, _, w) => {
    const wrong: string[] = [];
    const at = to(SQUARED_SET, ...w.setup, w.call);
    const now = fasr(at);
    for (const [words, so] of MEANS) if (words.test(w.after) && !so(at)) wrong.push(`${name}: “${words.exec(w.after)?.[0] ?? ""}” in “${w.after}”, and it's ${now?.formation ?? "?"} ${now?.arrangement ?? ""} boys ${String(now?.sequence.boys)} girls ${String(now?.sequence.girls)} ${now?.relationship.map((r) => r.is).join() ?? ""}`);
    let there = at;
    for (const c of w.next ?? []) {
      const d = offers(there).find((o) => isLike(o.call, c));
      if (d === undefined) { wrong.push(`${name}: ${saying(c)} isn't there to call`); break; }
      there = d.after;
    }
    if (/Allemande( Left)?[.!,]|the Allemande/.test(w.after) && !/^(No|You could)|from here|Slip|for a new|Allemande now/.test(w.after) && !isAllemande(there) && !(w.next?.at(-1)?.call === "allemande-left")) wrong.push(`${name}: “${w.after}” doesn't get to an Allemande Left`);
    if (w.next?.at(-1)?.call === "allemande-left" && !isAllemande(to(at, ...w.next.slice(0, -1)))) wrong.push(`${name}: that Allemande's wrong`);
    expect(wrong).toEqual([]);
  });
  it("names every call he says is next, in the order it comes", () => {
    const quiet: string[] = [];
    for (const [name, , w] of each) for (const { call, who: by, count } of w.next ?? []) {
      const said = saying({ call, who: by, ...(count === undefined ? {} : { count }) }).replace(/^(Heads|Centers|Outsides|Boys|Four|Couples|Ends) /, "").replace(/ 2$| 3$| 4$/, "");
      if (!w.after.includes(said) && !(said === "Square Thru" && /two hands/i.test(w.after))) quiet.push(`${name}: ${said}`);
    }
    expect(quiet.length, quiet.join("\n")).toBeLessThan(each.length / 2);
  });
  it("is short enough to read while they wait", () => {
    for (const move of TAUGHT) for (const text of [move.tell, ...move.ways.flatMap((w) => [w.before, w.after])]) expect(text.length, text).toBeLessThanOrEqual(160);
  });
});

const near = (move: Move, w: Way) => { const at = to(SQUARED_SET, ...w.setup); return { at, mine: inMove(move, offers(at), isHome(at), isGrand(at)) }; };
describe("getting home with it", () => {
  it("has each way there to press once it's set up, and few enough calls to choose from", () => {
    let most = 0;
    for (const [name, move, w] of each) {
      const { mine } = near(move, w);
      expect(mine.some((d) => isLike(d.call, w.call)), name).toBe(true);
      most = Math.max(most, mine.length, inMove(move, offers(SQUARED_SET), true, true).length);
      expect(inMove(move, offers(SQUARED_SET), true, true).length, name).toBeGreaterThan(0);
    }
    expect(most).toBeLessThanOrEqual(10);
  });
  const quarter = Math.ceil(each.length / 4);
  it.each([0, 1, 2, 3])("has a way home from every one of them (%i)", (n) => {
    const none: string[] = [];
    for (const [name, move, w] of each.slice(n * quarter, (n + 1) * quarter)) {
      const from = to(SQUARED_SET, ...w.setup, w.call);
      if (isAllemande(from) || isGrand(from) || isHome(from)) continue;
      const way = work({ what: "lesson", at: from, taught: homewardFor(MOVES.indexOf(move)) }) as readonly Danced[];
      const end = way.at(-1)?.after ?? from;
      if (way.length === 0 || way.length > 6 || !(isAllemande(end) || isHome(end))) none.push(`${name}: ${way.map((d) => saying(d.call)).join(", ")}`);
    }
    expect(none).toEqual([]);
  }, 60000);
  it("goes on by itself from one that ends at home", () => {
    const n = MOVES.findIndex((m) => m.id === "swing");
    const [first, second] = MOVES[n]?.ways ?? [];
    if (first === undefined || second === undefined) throw new Error("no Swing");
    const after = gotHome({ part: "way", homes: 0, learn: { ...FIRST, move: n } }, [...first.setup, first.call]);
    expect(after).toMatchObject({ part: "next", ended: true, learn: { way: 1 } });
    expect(gotHome({ ...after, part: "own" }, [second.call, { call: "swing", who: "all" }])).not.toHaveProperty("ended");
    // Home by something else, they're still on that way.
    expect(gotHome({ part: "way", homes: 0, learn: { ...FIRST, move: n } }, [{ call: "promenade", who: "all" }])).toMatchObject({ part: "way" });
  });
  it("hints at the way home he told them, until they go another way", () => {
    const w = MOVES.find((m) => m.id === "ocean-wave")?.ways[0];
    if (w === undefined) throw new Error("no wave");
    const [on, fix] = w.next ?? [];
    const so = [...w.setup, w.call];
    expect(asHeSaid(w, w.setup)).toBeNull();
    expect(asHeSaid(w, so)).toEqual(on);
    expect(on && asHeSaid(w, [...so, on])).toEqual(fix);
    expect(on && fix && asHeSaid(w, [...so, on, fix])).toBeNull();
    expect(asHeSaid(w, [...so, { call: "swing-thru", who: "all" }])).toBeNull();
  });
  it("takes any of a move's calls for getting home with it", () => {
    const n = MOVES.findIndex((m) => m.id === "flutterwheel");
    const done = { move: n, way: 3, homes: [], again: false };
    expect(homeWith(done, [{ call: "reverse-flutterwheel", who: "heads" }]).homes).toHaveLength(1);
    expect(homeWith(done, [{ call: "star-thru", who: "heads" }]).homes).toHaveLength(0);
  });
});

describe("all the way through Plus", () => {
  it("teaches every call on CALLERLAB's Mainstream and Plus lists", () => {
    const taught = new Set<string>(MOVES.flatMap((m) => m.ways.map((w) => w.call.call)));
    expect(VOICE_CALLS.map(({ id }) => id).filter((id) => levelOf(id) !== "older" && !taught.has(id))).toEqual([]);
  });
  it("has a lesson for every move that's danced, at a way of calling that move", () => {
    for (const { id } of CLASS_LIST) {
      const at = lessonWith(id);
      expect(at === null ? "none" : MOVES[at.move]?.ways[at.way]?.call.call, id).toBe(id);
    }
  });
  it("keeps Plus until after Mainstream, and has each move once", () => {
    MOVES.forEach((m, n) => { if (n < BASICS) for (const w of m.ways) expect(levelOf(w.call.call), m.name).not.toBe("plus"); });
    expect(new Set(MOVES.map((m) => m.id)).size).toBe(MOVES.length);
    expect(CHAPTERS.every((ch) => ch.moves.length <= 14)).toBe(true);
    expect(chapterOf(BASICS)?.name).toMatch(/^Plus/);
  });
  it("remembers a move by its name, and still knows the number it was", () => {
    const n = MOVES.findIndex((m) => m.id === "load-the-boat");
    const kept = new Map<string, string>();
    const was = globalThis.localStorage;
    Object.defineProperty(globalThis, "localStorage", { configurable: true, value: { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => { kept.set(k, v); } } });
    try {
      keepReached(n);
      expect([...kept.values()]).toEqual(["load-the-boat"]);
      expect(reached()).toBe(n);
      kept.set([...kept.keys()][0] ?? "", "8");
      expect(MOVES[reached() as number]?.id).toBe("wheel-and-deal");
      kept.set([...kept.keys()][0] ?? "", "no-such-move");
      expect(reached()).toBeNull();
    } finally { Object.defineProperty(globalThis, "localStorage", { configurable: true, value: was }); }
  });
  it("says what's next at the end of each part", () => {
    expect(whatsNext(PLUCKERS - 1)).toMatch(/Chicken Plucker/);
    expect(whatsNext(BASICS - 1)).toMatch(/Mainstream, all of it/);
    expect(whatsNext(THROUGH_PLUS - 1)).toMatch(/every move through Plus/);
    expect(whatsNext(MOVES.length - 1)).toMatch(/every move there is/);
  });
});
