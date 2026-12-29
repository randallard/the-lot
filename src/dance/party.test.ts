import { SQUARED_SET } from "square-one";
import { describe, expect, it } from "vitest";
import { lateralClearance, rigidParts } from "../services/body-shapes";
import { DOOR } from "./floor-plan";
import { changing, gathered, hurried, joined, newParty, readyFor, squared, whereIs, type Clock, type Party, type Who } from "./party";
import { STEP } from "./walking";

const clock = (more: Partial<Clock> = {}): Clock => ({ clock: 100, arriving: null, since: null, beat: 0, stand: SQUARED_SET, call: null, ease: 1, joined: new Set(), ...more });
const people = (p: Party): Who[] => [...Array.from({ length: 8 * p.sets.length }, (_, dancer) => ({ dancer })), ...p.watchers.map((_, watcher) => ({ watcher }))];
const at = (p: Party, now: Clock, who: Who) => {
  const here = whereIs(p, now, who);
  if (here === undefined) throw new Error("not here");
  return here.p;
};
const apart = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);
const shapes = (p: Party) => [...p.sets.flatMap((s) => s.shapes), ...p.watchers];
const chatting = newParty(2, 9000, 3.8);
const settledBy = (p: Party) => p.up?.settled ?? 0;

describe("changing the number of squares while they chat", () => {
  it("brings more in by the door, and leaves everyone else where they are", () => {
    for (const [from, to] of [[1, 2], [2, 3], [2, 5], [1, 5]] as const) {
      const was = newParty(from, 9000, 3.8);
      const now = gathered(was, clock(), to);
      expect(now.change?.why).toBe("more");
      expect(now.change?.moves.stuck).toBe(0);
      const old = people(was).filter((who) => apart(at(was, clock(), who), at(now, clock(), who)) > 0.01);
      // A watcher the bigger floor would run into moves over, and so does whoever they're with.
      expect(old.length / people(was).length).toBeLessThan(0.35);
      people(now).forEach((who) => {
        const isNew = "dancer" in who ? who.dancer >= 8 * from : who.watcher >= was.watchers.length;
        const start = whereIs(now, clock({ arriving: 0 }), who);
        if (isNew) expect(start).toBeUndefined();
        else expect(apart(start?.p ?? { x: 99, z: 99 }, at(was, clock(), who))).toBeLessThan(1e-6);
      });
    }
  });

  it("sends some home by the door, and leaves everyone else where they are", () => {
    for (const [from, to] of [[2, 1], [3, 2], [5, 4], [5, 1]] as const) {
      const was = newParty(from, 9500, 3.8);
      const now = gathered(was, clock(), to);
      expect(now.sets).toHaveLength(to);
      expect(now.change?.why).toBe("fewer");
      expect(now.change?.moves.stuck).toBe(0);
      expect(now.change?.leaving).toHaveLength(9 * (from - to));
      now.change?.leaving.forEach(({ who }, k) => {
        if (now.change === undefined) return;
        const body = people(now).length + k;
        const start = changing(now.change, body, 0);
        expect(apart(start?.p ?? { x: 99, z: 99 }, at(was, clock(), who))).toBeLessThan(1e-6);
        const out = now.change.moves.walks[body]?.at.at(-1);
        // The last of them is behind the back wall, in the doorway.
        expect((out?.[1] ?? 0) - now.corner.z).toBeLessThan(-0.6);
        expect(Math.abs((out?.[0] ?? 0) - now.corner.x + DOOR.along)).toBeLessThan(DOOR.wide / 2);
        expect(changing(now.change, body, 100)).toBeUndefined();
      });
    }
  });

  it("is the same person all along", () => {
    const more = gathered(chatting, clock(), 4);
    expect(gathered(more, clock(), 2).sets).toEqual(chatting.sets);
    people(chatting).forEach((who, i) => { expect(shapes(gathered(more, clock(), 2))[i]).toBe(shapes(chatting)[i]); expect(who).toBeDefined(); });
  });

  it("changes its mind halfway: people who are in the hall go on from where they are", () => {
    const halfway = clock({ arriving: 9 });
    const now = gathered(newParty(3, 9000, 3.8), halfway, 2);
    const before = newParty(3, 9000, 3.8);
    for (const who of people(now)) {
      const [a, b] = [whereIs(before, halfway, who), whereIs(now, clock({ arriving: 0 }), who)];
      if (a === undefined) expect(b).toBeUndefined();
      else expect(apart(a.p, b?.p ?? { x: 99, z: 99 })).toBeLessThan(1e-6);
    }
    expect(now.change?.moves.stuck).toBe(0);
  });
});

describe("a square coming in while there's calling", () => {
  const calling = squared(newParty(2, 9000, 3.8));
  for (const [name, since, ease] of [["squaring up", 12, 1], ["dancing", settledBy(calling) + 20, 0]] as const) {
    const now = clock({ since, ease, beat: ease === 0 ? 5 : 0 });
    const more = joined(calling, now, 3);

    it(`disturbs nobody who's ${name}`, () => {
      for (let t = 0; t < 60; t += 3) {
        const later = { ...now, clock: now.clock + t, since: since + t };
        for (const who of people(calling)) {
          const [a, b] = [at(calling, later, who), at(more, later, who)];
          expect(apart(a, b)).toBeLessThan(1e-6);
          expect(b.yaw).toBeCloseTo(a.yaw, 9);
        }
      }
    });

    it(`walks round them to stand ready, while they're ${name}`, () => {
      expect(more.late[0]?.moves.stuck).toBe(0);
      expect(whereIs(more, now, { dancer: 16 })).toBeUndefined();
      const parts = shapes(more).map((s) => rigidParts(s));
      let least = Infinity;
      for (let t = 0; t < 60; t += STEP) {
        const later = { ...now, clock: now.clock + t, since: since + t };
        const here = people(more).map((who) => whereIs(more, later, who)?.p);
        for (let i = 0; i < here.length; i++) for (let j = 0; j < i; j++) {
          if ((i < 16 || i >= 24) && (j < 16 || j >= 24) && i !== here.length - 1) continue;
          const [p, q, a, b] = [here[i], here[j], parts[i], parts[j]];
          if (p !== undefined && q !== undefined && a !== undefined && b !== undefined && apart(p, q) < 1.5) least = Math.min(least, apart(p, q) - lateralClearance(a, b));
        }
      }
      expect(least).toBeGreaterThan(-0.02);
      const ready = -readyFor(more, 2, now.clock);
      expect(ready).toBeLessThan(60);
      // Then they dance, from where they're standing.
      const later = clock({ clock: now.clock + ready + 1, since: since + ready + 1, ease: 0, beat: 0 });
      for (let d = 16; d < 24; d++) expect(apart(at(more, later, { dancer: d }), at(more, { ...later, joined: new Set([2]) }, { dancer: d }))).toBeLessThan(0.01);
    });
  }

  it("goes on to five, one after another, and nobody can be sent home", () => {
    let now = clock({ since: 60, ease: 0 });
    let party = calling;
    for (let n = 3; n <= 5; n++) { party = joined(party, now, n); now = { ...now, clock: now.clock + 4, since: (now.since ?? 0) + 4 }; }
    expect(party.sets).toHaveLength(5);
    expect(party.late.map((l) => l.moves.stuck)).toEqual([0, 0, 0]);
    expect(joined(party, now, 2)).toBe(party);
  });

  it("goes back to chatting from wherever everyone is, the late ones too", () => {
    const now = clock({ since: 80, ease: 0, beat: 6 });
    const more = joined(calling, now, 3);
    const later = { ...now, clock: 110, since: 90 };
    const back = gathered(more, later, 3);
    expect(back.change?.moves.stuck).toBe(0);
    for (const who of people(back)) {
      const [a, b] = [whereIs(more, later, who), whereIs(back, clock({ arriving: 0 }), who)];
      if (a === undefined) expect(b).toBeUndefined();
      else expect(apart(a.p, b?.p ?? { x: 99, z: 99 })).toBeLessThan(1e-6);
      expect(whereIs(back, clock(), who)).toBeDefined();
    }
  });
});

describe("a call while they're squaring up", () => {
  const up = squared(chatting);
  const dancers = Array.from({ length: 16 }, (_, dancer) => ({ dancer }));

  it("brings everyone home in a hurry, from where they are and without a bump", () => {
    for (const share of [0, 0.1, 0.4, 0.8]) {
      const since = share * settledBy(up);
      const now = hurried(up, clock({ since }));
      expect(now.up?.walks.stuck).toBe(0);
      expect(settledBy(now) - since).toBeLessThan(10);
      expect(settledBy(now)).toBeLessThan(settledBy(up) - 1);
      const wrong: string[] = [];
      let was = dancers.map((who) => at(up, clock({ since }), who));
      for (let t = since; t < settledBy(now) + 0.2; t += 0.05) {
        const here = dancers.map((who) => at(now, clock({ since: t }), who));
        here.forEach((p, i) => {
          if (apart(p, was[i] ?? p) > 0.2) wrong.push(`${String(i)} jumped at ${t.toFixed(2)}`);
          here.slice(i + 1).forEach((q, k) => { if (apart(p, q) < (now.up?.walks.room[i]?.[i + 1 + k] ?? 0) - 0.07) wrong.push(`${String(i)} and ${String(i + 1 + k)} at ${t.toFixed(2)}`); });
        });
        was = here;
      }
      expect(wrong).toEqual([]);
      // Home is where they dance from.
      dancers.forEach((who, i) => { expect(apart(was[i] ?? { x: 99, z: 99 }, at(now, clock({ since: 200, ease: 0 }), who))).toBeLessThan(1e-6); });
    }
  });

  it("lets go of whoever they're greeting, and starts nothing new", () => {
    const g = up.up?.walks.greetings[0];
    if (g === undefined) throw new Error("nobody greets anybody");
    const since = g.from + g.lasts / 2;
    const now = hurried(up, clock({ since })).up;
    expect(now?.walks.greetings).toContain(g);
    expect(now?.walks.greetings.every((x) => x.from < since)).toBe(true);
    expect(now?.walks.talks.every((x) => x.from + x.lasts <= since + 0.41)).toBe(true);
    expect(now?.waves.every((x) => x === undefined || x < since)).toBe(true);
  });

  it("only happens once, and not when they're all home", () => {
    const now = hurried(up, clock({ since: 1 }));
    expect(hurried(now, clock({ since: 1.5 }))).toBe(now);
    expect(hurried(up, clock({ since: settledBy(up) }))).toBe(up);
    expect(hurried(chatting, clock())).toBe(chatting);
  });
});
