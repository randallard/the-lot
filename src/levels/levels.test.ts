import { dance, isHome, OLDER, PLUS, SQUARED_SET, type SquareCall, type SquareSet } from "square-one";
import { beforeEach, expect, it } from "vitest";
import { saying } from "../dance/called";
import { offersFrom } from "../dance/offers";
import { work } from "../dance/ways";
import { allowed, changed, inClass, loadLessons, MOVES, NO_LESSONS, readLessons, saveLessons, ticked, withClass, without, type Lessons } from "../lessons/classes";
import { hasAny, knownTo, levelOf, whyNot } from "./levels";

beforeEach(() => { localStorage.clear(); });
const need = <T>(x: T | null | undefined): T => { if (x === undefined || x === null) throw new Error("missing"); return x; };
const at = (...calls: readonly SquareCall[]): SquareSet => calls.reduce((set, call) => need(dance(set, call)).after, SQUARED_SET);
const MAINSTREAM: Lessons = { ...NO_LESSONS, crowd: "mainstream" };
const waves = at({ call: "square-thru", who: "heads", count: 4 }, { call: "ocean-wave", who: "all" });

it("has every call at one level, the 2026 program's apart from the ones it left out", () => {
  for (const id of ["swing-thru", "single-circle-to-a-wave", "backtrack", "allemande-right"]) expect(levelOf(id)).toBe("mainstream");
  for (const id of [...OLDER, "cloverleaf", "circle-to-a-line", "pass-to-the-center"]) if (id !== "backtrack") expect(levelOf(id), id).toBe("older");
  expect(["acey-deucey", "explode-the-wave"].map(levelOf)).toEqual(["plus", "plus"]);
  expect(["mainstream", "plus", "older"].map((l) => hasAny(l as "mainstream" | "plus" | "older" /* cast: from a list of them (ADR-0071) */))).toEqual([true, true, true]);
  // square-one has the same ones as Plus, of those it dances.
  for (const id of PLUS) expect(levelOf(id), id).toBe("plus");
});
it("leaves everything as it was until somebody says who's dancing", () => {
  expect(knownTo(NO_LESSONS)).toBeNull();
  expect(knownTo(loadLessons())).toBeNull();
});
it("has Mainstream dancers offered only that, wherever they are, and still able to get home", () => {
  const taught = knownTo(MAINSTREAM);
  const now = offersFrom(waves).filter(allowed(taught));
  expect(offersFrom(waves).some(({ call }) => call.call === "spin-chain-thru")).toBe(true);
  expect(now.length).toBeGreaterThan(20);
  expect(now.every(({ call }) => levelOf(call.call) === "mainstream")).toBe(true);
  // Kept by the list itself, what's been worked out for them is only worked out once.
  expect(knownTo({ ...MAINSTREAM })).toBe(taught);
  for (const from of [waves, at({ call: "square-thru", who: "heads", count: 4 }), at({ call: "allemande-thar", who: "all" })]) {
    const home = work({ what: "home", at: from, taught }) as readonly { call: SquareCall; after: SquareSet }[] /* cast: what "home" answers (ADR-0071) */;
    expect(isHome(need(home.at(-1)).after)).toBe(true);
    expect(home.map(({ call }) => saying(call)).filter((_, i) => levelOf(need(home[i]).call.call) !== "mainstream")).toEqual([]);
  }
});
it("goes by a class while there's one dancing, and by the level again after it", () => {
  let l = withClass(MAINSTREAM, "Tuesday", 5);
  l = changed(l, ticked(need(l.classes[0]), ["dosado", "spin-chain-thru"], "2026-12-30"));
  expect(knownTo(l)).toEqual(["dosado", "spin-chain-thru"]);
  expect(inClass({ ...l, on: false })).toBeNull();
  expect(knownTo({ ...l, on: false })).toBe(knownTo(MAINSTREAM));
  expect(knownTo(without(l, 5))).toBe(knownTo(MAINSTREAM));
});
it("is kept on this device, and is anyone when it isn't a level", () => {
  expect(saveLessons(MAINSTREAM)).toBe(true);
  expect(loadLessons()).toEqual(MAINSTREAM);
  expect(readLessons({ ...MAINSTREAM, crowd: "challenge" })).toEqual(NO_LESSONS);
});
it("has Plus dancers know the older calls too", () => {
  const plus = knownTo({ ...NO_LESSONS, crowd: "plus" });
  expect(plus).toEqual(expect.arrayContaining(["swing-thru", "spin-chain-thru"]));
});
it("says why a call isn't theirs", () => {
  const taught = knownTo(MAINSTREAM);
  expect(["swing-thru", "spin-chain-thru", "acey-deucey"].map((id) => whyNot(taught, false, id))).toEqual([null, "is an older call", "is a Plus call"]);
  // A Hinge into diamonds is no use to anybody who doesn't know what to do in one.
  const hinge = need(dance(at({ call: "square-thru", who: "heads", count: 4 }, { call: "veer-left", who: "all" }), { call: "single-hinge", who: "girls" }));
  const plus = knownTo({ ...NO_LESSONS, crowd: "plus" });
  expect([taught, plus, null].map((who) => allowed(who)(hinge))).toEqual([false, true, true]);
  expect([taught, plus, null].map((who) => whyNot(who, false, "single-hinge", [hinge]))).toEqual(["makes diamonds here, and those are Plus", null, null]);
  expect(whyNot(["dosado"], true, "spin-chain-thru")).toBe("hasn't been taught yet");
  expect(whyNot(null, false, "spin-chain-thru")).toBeNull();
  expect(MOVES.length).toBeGreaterThan(knownTo(MAINSTREAM)?.length ?? 0);
});
