import { dance, fasr, isAllemande, isGrand, isHome, SQUARED_SET, type Danced, type SquareCall, type SquareSet } from "square-one";
import { expect, it } from "vitest";
import { offersFrom } from "../dance/offers";
import { BEATING, howWas, nextRound, STARS } from "./beat";
import { forTheirs, LOOKS, lookOver, marked, verdict } from "./look";
import { missedSince } from "./misses";
import type { Said } from "../voice/calling-session";
import { gotHome, PLUCKER } from "./plucker";
import { work } from "../dance/ways";
import { FIRST, HOMES, homeWith, HOMEWARD, inMove, MOVES, PLUCKERS } from "./moves";
import { answered, nextLook, reads, roundOf, SPOTTED, SPOTTING, stopOf } from "./picture";

const to = (at: SquareSet, ...calls: readonly SquareCall[]): SquareSet => calls.reduce((s, c) => { const d = dance(s, c); if (d === null) throw new Error(c.call); return d.after; }, at);
const GRAND: readonly SquareCall[] = [{ call: "allemande-left", who: "all" }, { call: "right-and-left-grand", who: "all" }, { call: "promenade", who: "all" }];

it("shows them every kind of look in turn, and going by corners and sequence is always right", () => {
  let at: SquareSet = SQUARED_SET;
  let s = SPOTTING;
  const looks: string[] = [];
  while (s.right < SPOTTED) {
    const calls = nextLook(at, s.asked, offersFrom);
    expect(calls.length).toBeGreaterThan(0);
    at = calls.at(-1)?.after ?? at;
    const stop = stopOf(at);
    looks.push(`${stop?.corners === true ? "corners" : "others"} ${stop?.inOrder === true ? "in" : "out"}`);
    expect(isAllemande(at)).toBe(stop?.corners === true && stop.inOrder);
    expect(answered(s, at, !isAllemande(at)).right).toBe(s.right);
    expect(answered(s, at, !isAllemande(at)).said?.text).toMatch(/^Look again/);
    s = answered(s, at, isAllemande(at));
    expect(s.said?.text).toMatch(/^That’s right/);
    if (isAllemande(at)) { at = to(at, ...GRAND); expect(isHome(at)).toBe(true); }
  }
  expect(looks).toEqual(["corners out", "corners in", "others in", "others out", "corners in"]);
});

it("goes round the boys and the girls the way square-one reads the sequence", () => {
  const four = { call: "square-thru", who: "heads", count: 4 } as const;
  const thru = { call: "right-and-left-thru", who: "all" } as const;
  for (const at of [SQUARED_SET, to(SQUARED_SET, four), to(SQUARED_SET, four, thru), to(SQUARED_SET, { ...four, count: 2 }), to(SQUARED_SET, { ...four, count: 2 }, thru), to(SQUARED_SET, four, thru, { call: "dive-thru", who: "all" })]) {
    const now = fasr(at);
    for (const who of ["boys", "girls"] as const) expect(roundOf(at, who).map((k) => k.charAt(0)).join() === "1,2,3,4").toBe(now?.sequence[who]);
  }
  // The one Ryan asked about: it doesn't look it with everybody read together.
  const asked = to(SQUARED_SET, { ...four, count: 2 }, thru);
  expect(reads(asked, "boys")).toBe("Just the boys, counterclockwise from 1: 1, 2, 3, 4. In sequence.");
  expect(reads(to(SQUARED_SET, four, thru), "girls")).toMatch(/Out of sequence\.$/);
});

const facts = (at: SquareSet) => { const f = fasr(at); return { formation: f?.formation, corners: f?.relationship.every(({ is }) => is === "corner"), partners: f?.relationship.every(({ is }) => is === "partner"), rightHand: f?.relationship.every(({ is }) => is === "right-hand"), inOrder: f?.sequence.boys === true && f.sequence.girls, with: JSON.stringify(f?.relationship.map(({ is }) => is).sort()) }; };
const way = (id: string, n: number) => { const w = MOVES.find((m) => m.id === id)?.ways[n]; if (w === undefined) throw new Error(id); const before = to(SQUARED_SET, ...w.setup); return { before: facts(before), after: facts(to(before, w.call)), at: to(before, w.call) }; };
it("does what he says it does: Square Thru", () => {
  expect(way("square-thru", 0).after).toMatchObject({ corners: true, inOrder: true });
  expect(isAllemande(way("square-thru", 0).at)).toBe(true);
  expect(way("square-thru", 1).after).toMatchObject({ corners: false, partners: false, inOrder: false });
  expect(facts(to(way("square-thru", 1).at, { call: "right-and-left-thru", who: "all" })).inOrder).toBe(true);
  expect(way("square-thru", 2).after).toMatchObject({ partners: true, inOrder: true });
  expect(isHome(to(way("square-thru", 2).at, { call: "california-twirl", who: "heads" }))).toBe(true);
  expect(isAllemande(way("square-thru", 3).at)).toBe(true);
});
it("does what he says it does: Right and Left Thru", () => {
  for (const n of [0, 1, 2]) { const { before, after } = way("right-and-left-thru", n); expect(after.with).toBe(before.with); expect(after.inOrder).toBe(!before.inOrder); }
  expect(way("right-and-left-thru", 0).after).toMatchObject({ corners: true, inOrder: false });
  expect(isAllemande(to(way("right-and-left-thru", 0).at, { call: "right-and-left-thru", who: "all" }))).toBe(true);
  expect(isHome(to(way("right-and-left-thru", 2).at, { call: "right-and-left-thru", who: "heads" }))).toBe(true);
});
it("does what he says it does: Pass Thru and Trade By", () => {
  expect(way("pass-thru", 0).after.formation).toBe("trade-by");
  expect(way("pass-thru", 1).after).toMatchObject({ formation: "eight-chain-thru", corners: false });
  expect(way("pass-thru", 2).after.formation).toBe("lines-facing-out");
  expect(dance(way("pass-thru", 2).at, { call: "wheel-and-deal", who: "all" })?.formation).toBe("double-pass-thru");
  // Together they change who they're with and not the sequence.
  expect(facts(to(SQUARED_SET, { call: "square-thru", who: "heads", count: 4 }))).toMatchObject({ corners: true, inOrder: true });
  expect(way("trade-by", 0).after).toMatchObject({ formation: "eight-chain-thru", rightHand: true, inOrder: true });
  expect(facts(to(SQUARED_SET, { call: "square-thru", who: "heads", count: 2 }, { call: "right-and-left-thru", who: "all" }))).toMatchObject({ rightHand: true, inOrder: true });
  expect(way("trade-by", 1).after).toMatchObject({ corners: true, inOrder: true });
  expect(isAllemande(way("trade-by", 1).at)).toBe(true);
});
it("does what he says it does: Star Thru and Slide Thru", () => {
  expect(way("star-thru", 0).after.formation).toBe("double-pass-thru");
  expect(isAllemande(to(way("star-thru", 0).at, { call: "square-thru", who: "centers", count: 3 }))).toBe(true);
  for (const id of ["star-thru", "slide-thru"]) {
    expect(way(id, 1).after).toMatchObject({ formation: "facing-lines", corners: true });
    expect(isAllemande(to(way(id, 1).at, { call: "square-thru", who: "all", count: 3 }))).toBe(true);
  }
  expect(way("slide-thru", 0).after).toEqual(way("star-thru", 0).after);
  // The girls' left hands, for a Star Thru after a Square Thru 4, and nobody's for a Slide Thru.
  const four = { call: "square-thru", who: "heads", count: 4 } as const;
  const joins = (call: SquareCall["call"]) => lookOver([four, { call, who: "all" }])?.all[1];
  expect(joins("star-thru")?.why[0]).toMatch(/girls’ left hand/);
  expect(joins("slide-thru")?.join).toBe("smooth");
});
it("does what he says it does: California Twirl, Dive Thru, and Wheel and Deal", () => {
  const twirl = way("california-twirl", 0);
  expect(twirl.before.formation).toBe("lines-facing-out");
  expect(twirl.after).toMatchObject({ formation: "facing-lines", with: twirl.before.with, inOrder: twirl.before.inOrder });
  expect(way("california-twirl", 1).after.formation).toBe("double-pass-thru");
  // "A Pass Thru with an arch, and then the ones facing out California Twirl."
  expect(way("dive-thru", 0).after).toEqual(way("california-twirl", 1).after);
  expect(way("wheel-and-deal", 0).before.formation).toBe("lines-facing-out");
  expect(way("wheel-and-deal", 0).after.formation).toBe("double-pass-thru");
});
/** The first ones; the rest are in `taught.test.ts`. */
const NINE = MOVES.slice(0, 9);
it.each(NINE.map((move) => [move.name, move] as const))("%s has each way to press for once it's set up, and a way home from it", (_, move) => {
  for (const w of move.ways) {
    const at = to(SQUARED_SET, ...w.setup);
    const mine = (from: SquareSet): readonly Danced[] => inMove(move, offersFrom(from), isHome(from), isGrand(from));
    expect(mine(at).map((d) => d.call)).toContainEqual(expect.objectContaining(w.call));
    const from = to(at, w.call);
    if (!isAllemande(from)) {
      const way = work({ what: "lesson", at: from, taught: HOMEWARD }) as readonly Danced[];
      expect(way.length, `${move.name}: ${w.before}`).toBeGreaterThan(0);
      expect(way.length).toBeLessThanOrEqual(5);
      // Never by an Allemande that's wrong: it's ready for one, or home, and not before.
      expect(way.some(({ call }) => call.call === "allemande-left" || call.call === "right-and-left-grand")).toBe(false);
      const end = way.at(-1)?.after ?? from;
      expect(isAllemande(end) || isHome(end)).toBe(true);
    }
    expect(mine(SQUARED_SET).length).toBeGreaterThan(0);
  }
});
it("goes on a way at a time, and then wants two different ways home with it", () => {
  const four: readonly SquareCall[] = [{ call: "square-thru", who: "heads", count: 4 }, ...GRAND];
  let l = homeWith(FIRST, [{ call: "right-and-left-thru", who: "heads" }]);
  expect(l).toEqual(FIRST);
  for (const w of MOVES[0]?.ways ?? []) l = homeWith(l, [...w.setup, w.call, ...GRAND]);
  expect(l).toEqual({ ...FIRST, way: 4 });
  l = homeWith(l, four);
  expect(l.homes).toHaveLength(1);
  l = homeWith(l, four);
  expect(l).toMatchObject({ again: true });
  expect(l.homes).toHaveLength(1);
  expect(homeWith(l, [{ call: "star-thru", who: "heads" }, ...GRAND]).homes).toHaveLength(1);
  l = homeWith(l, [{ call: "square-thru", who: "heads", count: 2 }, ...GRAND]);
  expect(l).toMatchObject({ again: false });
  expect(l.homes).toHaveLength(HOMES);
});
it("goes the long way round for the music, and knows when they've gone another way", () => {
  const all = PLUCKER.map((s) => s.call);
  for (const [n, call] of all.entries()) expect(nextRound(all.slice(0, n))).toEqual(call);
  expect(nextRound([{ call: "square-thru", who: "sides", count: 4 }])).toEqual(all[1]);
  expect(nextRound(all)).toBeNull();
  expect(nextRound([{ call: "dive-thru", who: "all" }])).toBeNull();
});
it("wants four on the beat, then four by ear, and doesn't count a dance he had to rescue", () => {
  const l = { part: "beat", homes: 0, beat: BEATING } as const;
  const calls = PLUCKER.map((s) => s.call);
  const few = gotHome(l, calls, 2);
  expect(few).toMatchObject({ part: "beaten", beat: { gold: true, stars: 2 } });
  expect(howWas(few.beat ?? BEATING)).toMatch(/^Home, with 2 stars\. You want 4: tap just as/);
  expect(howWas({ gold: false, stars: 1 })).toMatch(/one star\. You want 4: tap as the bar/);
  expect(howWas({ gold: true, stars: STARS })).toMatch(/without the gold/);
  expect(howWas({ gold: false, stars: 5 })).toMatch(/^5 stars, all by ear/);
  expect(gotHome({ ...l, helped: true }, calls, 6)).toEqual({ ...l, helped: false });
});
it("has every call he names there to press, once they've danced the one before it", () => {
  const NAMED: readonly (readonly [string, SquareCall["call"]])[] = [["Trade By", "trade-by"], ["Wheel and Deal", "wheel-and-deal"], ["California Twirl", "california-twirl"], ["Right and Left Thru", "right-and-left-thru"], ["same call again", "right-and-left-thru"], ["your Allemande Left", "allemande-left"], ["A Square Thru 3", "square-thru"], ["Centers Square Thru 3", "square-thru"], [". Square Thru 3", "square-thru"]];
  let named = 0;
  for (const move of NINE) for (const w of move.ways) {
    const at = to(SQUARED_SET, ...w.setup, w.call);
    const there = inMove(move, offersFrom(at), isHome(at), isGrand(at)).map((d) => d.call.call);
    for (const [name, call] of NAMED) if (w.after.includes(name)) { named += 1; expect(there, `${move.name}: ${w.after}`).toContain(call); }
  }
  expect(named).toBeGreaterThan(9);
});
it("has the centers arch and the outsides dive", () => {
  // Whoever arches ends up outside, and twirls to face back in.
  const outside = (at: SquareSet) => Object.entries(at).filter(([, p]) => Math.max(Math.abs(p.x), Math.abs(p.y)) > 2).map(([k]) => k).sort();
  const from = to(SQUARED_SET, { call: "square-thru", who: "heads", count: 4 });
  const was = outside(from);
  expect(was).toHaveLength(4);
  expect(outside(to(from, { call: "dive-thru", who: "all" })).some((k) => was.includes(k))).toBe(false);
  expect(MOVES.find((m) => m.id === "dive-thru")?.ways[0]?.before).toBe("The centers make the arch, and the outsides dive in.");
});
it("starts with the Chicken Plucker's own moves", () => {
  expect(new Set(MOVES.slice(0, PLUCKERS).map((m) => m.id))).toEqual(new Set(PLUCKER.map((s) => s.call.call).filter((c) => c !== "allemande-left" && c !== "right-and-left-grand")));
});
it("wants a dance read out loud, then one with nothing to read, and doesn't count one he had to rescue", () => {
  const calls = PLUCKER.map((s) => s.call);
  const read = gotHome({ part: "aloud", homes: 0 }, calls);
  expect(read.part).toBe("heard");
  expect(gotHome({ ...read, part: "byvoice" }, calls).part).toBe("voiced");
  expect(gotHome({ part: "byvoice", homes: 0, helped: true }, calls)).toEqual({ part: "byvoice", homes: 0, helped: false });
});
it("counts what was missed since the last call that was taken, or since they said to keep trying", () => {
  const talk = (n: number): Said => ({ n, words: "swan drew", at: 0, how: null, became: { kind: "talk" } });
  const danced = dance(SQUARED_SET, { call: "square-thru", who: "heads", count: 4 });
  if (danced === null) throw new Error("no Square Thru");
  const taken: Said = { ...talk(1), became: { kind: "taken", danced, lead: null, back: false } };
  expect(missedSince([], 0)).toHaveLength(0);
  expect(missedSince([talk(0), taken, talk(2), talk(3)], 0).map((s) => s.n)).toEqual([2, 3]);
  expect(missedSince([talk(0), taken, talk(2), talk(3)], 3)).toHaveLength(1);
  expect(missedSince([talk(0), taken], 0)).toHaveLength(0);
});
it("says of the two dances he looks back at what the review says", () => {
  const back = lookOver(LOOKS.back);
  const again = lookOver(LOOKS.again);
  expect(LOOKS.back.map((c) => c.call)).toEqual(["square-thru", "allemande-left", "right-and-left-grand", "promenade"]);
  expect(marked(back?.all ?? [], (r) => r.join === "rough")).toEqual([1]);
  expect(back?.all[1]?.why[0]).toMatch(/left hand/);
  // "5 to 7 are 2 to 4 over again. And by 7 the side girls have gone twice around to the left."
  expect(again?.all[4]?.why).toEqual(["Calls 2 to 4 over again."]);
  expect(marked(again?.all ?? [], (r) => r.tone === "change")).toEqual([4, 5, 6]);
  expect(marked(again?.all ?? [], (r) => r.join === "rough")).toEqual([6]);
  expect(again?.all[6]?.why).toEqual(["The side girls make it 2 turns to the left without a rest."]);
});
it("knows when one of theirs has nothing to change, and otherwise where to look", () => {
  const good: readonly SquareCall[] = [{ call: "slide-thru", who: "heads" }, { call: "star-thru", who: "centers" }, { call: "pass-thru", who: "sides" }, { call: "square-thru", who: "heads", count: 4 }, { call: "california-twirl", who: "outsides" }, ...GRAND];
  expect(verdict(good)).toMatchObject({ good: true, text: expect.stringMatching(/^7 calls and nothing to change!/) as string });
  expect(verdict(LOOKS.back)).toMatchObject({ good: false, text: expect.stringMatching(/only 3 calls/) as string });
  const long = verdict(LOOKS.again);
  expect(long).toMatchObject({ good: false, at: [4, 5, 6] });
  expect(long.text).toMatch(/^Look at call 5, Right and Left Thru\. Calls 2 to 4 over again\./);
  expect(gotHome({ part: "better", homes: 0 }, good)).toMatchObject({ part: "looked", theirs: good });
  // Every call of the good one is there to press, when it's wanted.
  let at: SquareSet = SQUARED_SET;
  for (const c of good.slice(0, -1)) { expect(forTheirs({ home: isHome(at), grand: isGrand(at) }, offersFrom(at)).map((d) => d.call)).toContainEqual(expect.objectContaining(c)); at = to(at, c); }
});
