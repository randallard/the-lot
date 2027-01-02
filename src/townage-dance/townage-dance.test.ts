import { beforeEach, describe, expect, it } from "vitest";
import { CLASS_LIST } from "../learn/class-list";
import { FRESH, loadCard, movesOn, nextFew, picked, readCard, saveCard, withMusic } from "./card";
import { allHere, ask, FOLK, invited, loadGather, NOBODY, notYet, readGather, saveGather, saysTo, walkOf, wantsToDance, wentHome, type Folk, type Spot } from "./gather";

const homes: Readonly<Record<Folk, Spot>> = { myco: [25, -20], ember: [-30, 15], sprout: [15, 25] };
beforeEach(() => { localStorage.clear(); });
describe("getting four together", () => {
  it("takes two asks, whoever's asked first, and that one fetches another", () => {
    for (const first of FOLK) {
      const one = ask(invited(NOBODY), first);
      expect(one.coming).toHaveLength(2);
      const [last] = notYet(one);
      if (last === undefined) throw new Error("nobody's left");
      const fetched = one.coming[1] ?? first;
      expect(saysTo(one, first, false).toLowerCase()).toContain(`get ${fetched}. can you ask ${last}?`);
      expect(allHere(one)).toBe(false);
      const both = ask(one, last);
      expect(allHere(both)).toBe(true);
      expect(saysTo(both, last, false)).toContain("dance floor");
      expect(ask(both, last)).toBe(both);
    }
  });
  it("starts with NPC Ryan", () => { expect(ask(NOBODY, "myco")).toBe(NOBODY); });
  it("has the one who's fetched set off once their friend's got to them", () => {
    const g = ask(invited(NOBODY), "myco");
    expect(walkOf(g, "sprout", homes)).toBeNull();
    expect(walkOf(g, "myco", homes)?.by).toHaveLength(2);
    expect(walkOf(g, "ember", homes)?.after).toBeGreaterThan(8);
  });
  it("wakes somebody up for it", () => { expect(saysTo(ask(invited(NOBODY), "ember"), "ember", true)).toMatch(/^\*ya+wn/); });
  it("knows when they've said they'd like to", () => {
    for (const t of ["I want to learn square dance", "can you teach me to dance?", "Square dancing!", "squaredance"]) expect(wantsToDance(t)).toBe(true);
    for (const t of ["let's play", "nice square", "I like abundance"]) expect(wantsToDance(t)).toBe(false);
  });
  it("is kept, and anything odd is nobody", () => {
    const g = ask(invited(NOBODY), "sprout");
    saveGather(g);
    expect(loadGather()).toEqual(g);
    expect(wentHome(g)).toEqual({ asked: true, coming: [], danced: true });
    for (const odd of [null, 7, "x", { coming: ["ryan", 3], asked: "yes" }]) expect(readGather(odd)).toEqual(NOBODY);
  });
});
describe("the dance card", () => {
  it("starts with the first two, and splits what's for four from what's for eight", () => {
    expect(movesOn(FRESH)).toEqual({ four: ["pass-thru", "u-turn-back"], eight: [] });
    expect(movesOn(picked(FRESH, "right-and-left-grand", true)).eight).toEqual(["right-and-left-grand"]);
  });
  it("keeps them in the order they're taught", () => {
    const c = picked(picked(picked(FRESH, "pass-thru", false), "dosado", true), "pass-thru", true);
    expect(c.wants).toEqual(["pass-thru", "u-turn-back", "dosado"]);
    expect(nextFew(c, 1)).toEqual(CLASS_LIST.filter((m) => !c.wants.includes(m.id)).slice(0, 1).map((m) => m.id));
  });
  it("has music only for what they've been through, or have a star for", () => {
    const c = { ...picked(picked(picked(FRESH, "star-thru", true), "swing-thru", true), "right-and-left-grand", true), known: { boy: { "swing-thru": 1 }, girl: {} } };
    expect(withMusic(c, "boy", ["pass-thru"])).toEqual({ four: ["pass-thru", "swing-thru"], eight: [] });
    expect(withMusic(c, "girl", [])).toEqual({ four: ["pass-thru", "u-turn-back"], eight: [] });
    expect(withMusic(c, "boy", ["pass-thru", "u-turn-back", "star-thru"]).eight).toEqual(["right-and-left-grand"]);
    // Been through, it needn't be on their card.
    expect(withMusic(FRESH, "boy", ["pass-thru", "right-and-left-grand"])).toEqual({ four: ["pass-thru"], eight: ["right-and-left-grand"] });
    expect(withMusic(FRESH, "boy", ["right-and-left-grand"])).toEqual({ four: [], eight: ["right-and-left-grand"] });
  });
  it("is kept, and drops what it doesn't know", () => {
    const c = { ...picked(FRESH, "zoom", true), known: { boy: { zoom: 3 }, girl: {} }, stars: 5 };
    saveCard(c);
    expect(loadCard()).toEqual(c);
    expect(readCard({ wants: ["zoom", "macarena", 4], known: { boy: { macarena: 2, zoom: "x" } }, stars: -3 })).toEqual({ wants: ["zoom"], known: { boy: {}, girl: {} }, stars: 0, covered: { boy: {}, girl: {} }, called: {} });
    expect(readCard("x")).toEqual(FRESH);
  });
});
