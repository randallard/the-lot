import { dance, isHome, SQUARED_SET, type SquareCall } from "square-one";
import { beforeEach, expect, it } from "vitest";
import { offersFrom } from "../dance/offers";
import { work } from "../dance/ways";
import { asCall, hearForFloor, nameOf } from "../voice/floor-calls";
import { noteSays } from "../voice/calling-words";
import { saying } from "../dance/called";
import { whyNot } from "../levels/levels";
import { allowed, changed, dayOf, howMany, inClass, loadLessons, MOVES, NO_LESSONS, readLessons, saveLessons, taughtTo, ticked, withClass, without } from "./classes";

const need = <T>(x: T | null | undefined): T => { if (x === undefined || x === null) throw new Error("missing"); return x; };
const at = (...calls: readonly SquareCall[]) => calls.reduce((set, call) => need(dance(set, call)).after, SQUARED_SET);
const FEW = ["circle-left", "dosado", "ladies-chain", "lead-right", "pass-thru", "promenade", "right-and-left-thru"];

beforeEach(() => { localStorage.clear(); });

it("lists every move once, under a name of its own", () => {
  expect(new Set(MOVES.map((m) => m.id)).size).toBe(MOVES.length);
  expect(new Set(MOVES.map((m) => m.name)).size).toBe(MOVES.length);
  for (const m of MOVES) expect(m.name).toMatch(/^[A-Z]/);
  expect(MOVES.find((m) => m.id === "run")?.name).toBe("Run");
  expect(MOVES.filter((m) => m.danced).length).toBeGreaterThan(60);
});
it("keeps several classes apart, and goes by the one that's chosen while lessons mode is on", () => {
  let l = withClass(withClass(NO_LESSONS, "Tuesday", 5), "Thursday", 5);
  expect(l.classes.map((c) => c.name)).toEqual(["Tuesday", "Thursday"]);
  expect(new Set(l.classes.map((c) => c.id)).size).toBe(2);
  l = changed(l, ticked(need(l.classes[0]), ["dosado"], "2026-12-01"));
  expect(taughtTo(inClass(l))).toEqual([]);
  l = { ...l, using: need(l.classes[0]).id };
  expect(taughtTo(inClass(l))).toEqual(["dosado"]);
  expect(taughtTo(inClass({ ...l, on: false }))).toBeNull();
  const none = without(without(l, need(l.classes[0]).id), need(l.classes[1]).id);
  expect(none).toEqual(NO_LESSONS);
});
it("remembers the day each was taught, and ticking the rest leaves those alone", () => {
  const c = need(withClass(NO_LESSONS, "Tuesday").classes[0]);
  const all = ticked(ticked(c, ["dosado"], "2026-12-01"), ["dosado", "pass-thru"], "2026-12-08");
  expect(all.taught).toEqual({ dosado: "2026-12-01", "pass-thru": "2026-12-08" });
  expect(howMany(all)).toBe(2);
  expect(ticked(all, ["dosado"], null).taught).toEqual({ "pass-thru": "2026-12-08" });
  expect(dayOf(new Date(2026, 0, 5, 23, 59))).toBe("2026-01-05");
});
it("comes back from this device as it was, and drops whatever isn't a class", () => {
  let l = withClass(NO_LESSONS, "Tuesday", 5);
  l = changed(l, ticked(need(l.classes[0]), ["dosado"], "2026-12-01"));
  expect(saveLessons(l)).toBe(true);
  expect(loadLessons()).toEqual(l);
  expect(readLessons("nonsense")).toEqual(NO_LESSONS);
  expect(readLessons({ on: true, using: 9, classes: [{ id: 1, name: "Tuesday", taught: { dosado: "2026-12-01", run: 4 } }, { id: 2 }] })).toEqual({ on: false, using: null, classes: [{ id: 1, name: "Tuesday", taught: { dosado: "2026-12-01" } }] });
});
it("leaves only what's been taught: to call, and on the way home", () => {
  const may = allowed(FEW);
  const now = offersFrom(SQUARED_SET).filter(may);
  expect(now.length).toBeGreaterThan(5);
  expect(now.every((d) => FEW.includes(d.call.call))).toBe(true);
  expect(allowed(null)(need(offersFrom(SQUARED_SET).find((d) => d.call.call === "star-thru")))).toBe(true);
  const from = at({ call: "lead-right", who: "heads" }, { call: "pass-thru", who: "all" });
  const home = work({ what: "home", at: from, taught: FEW }) as readonly { call: SquareCall; after: typeof SQUARED_SET }[] /* cast: what "home" answers (ADR-0071) */;
  if (home.length > 0) { expect(isHome(need(home.at(-1)).after)).toBe(true); expect(home.every((d) => FEW.includes(d.call.call))).toBe(true); }
  // With nothing else taught there's no way, and it says so.
  expect(work({ what: "home", at: from, taught: ["lead-right"] })).toEqual([]);
});
it("counts to an Allemande Left, and hints at a finish, only once they've been taught", () => {
  const lines = at({ call: "lead-right", who: "heads" }, { call: "circle-to-a-line", who: "all" });
  expect(work({ what: "away", at: lines, taught: FEW })).toBeNull();
  expect(work({ what: "targets", at: lines, taught: [...FEW, "allemande-left"] })).toEqual([]);
  const enough = [...FEW, "allemande-left", "right-and-left-grand", "star-thru", "square-thru"];
  expect(work({ what: "away", at: lines, taught: enough })).toBeGreaterThan(0);
  const targets = work({ what: "targets", at: lines, taught: enough });
  expect(Array.isArray(targets) && targets.length).toBeGreaterThan(0);
});
it("says by voice that a move hasn't been taught, not that it doesn't fit", () => {
  const heard = need(hearForFloor("heads star thru", SQUARED_SET, (set) => offersFrom(set).filter(allowed(FEW)))[0]);
  const say = (h: typeof heard) => { const call = asCall(h); return call === null ? nameOf(h.id) : saying(call); };
  expect(noteSays({ kind: "not-here", heard }, say, saying, (id) => whyNot(FEW, true, id))).toBe("Heads Star Thru hasn't been taught yet. These fit here:");
  expect(noteSays({ kind: "not-here", heard }, say, saying)).toContain("doesn't fit here");
});
