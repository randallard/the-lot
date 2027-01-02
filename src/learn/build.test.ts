import { describe, expect, it } from "vitest";
import * as fc from "fast-check";
import { DANCERS, type Danced, type SquareSet } from "square-one";
import { samplePair } from "../dance/body-sample";
import { called } from "../dance/called";
import { squareOf } from "../dance/square-set";
import { acrossOf, build, building, choose, drawOwn, floorWay, goTo, marksIn, pathFor, piecesOf, putAt, saysBuilding, seenFrom, trodFrom, wrapped, type Build, type Finger } from "./build";
import { CLASS_LIST } from "./class-list";
import { blockOf, FLOOR_METRE, isTap, match, onFloorOf, ownOf, pathOf, pointsFor, readDrawn } from "./cue";
import { ME, type Role } from "./lesson";
import { A_COUPLE, asMine, backedUp, backupDue, before, howManyBuilt, hasAll, isBuilt, NONE_YET, NO_BACKUP, putOff, readMine, readSafe, withMove } from "./mine";
import { doIt, practicing, tick, type Thumb } from "./practice";
import type { Point } from "./thumbs";
import { judge, type Want } from "./wants";

const set = squareOf([0, 1, 2, 3].flatMap((n) => samplePair(9000 + n).shapes));
const spotIn = (role: Role) => (at: SquareSet, danced: Danced) => { const plan = called(set, at, danced); return (beat: number) => plan.spot(DANCERS.indexOf(ME[role]), beat); };
const FRAME = 1 / 30;
let ids = 0;
const finger = (more: Partial<Finger>): Finger => ({ id: ++ids, side: "right", points: [{ x: 0, y: 0, beat: 0 }], up: 1, right: 0, ahead: 0, round: 0, ...more });
const until = (b: Build, done: (b: Build) => boolean): Build => { for (let n = 0; n < 3000; n++) { if (done(b)) return b; b = build(b, null, true, FRAME); } throw new Error(`stuck in ${b.phase}`); };
/** Does what the marks on the floor and what he says ask for, and nothing else. */
function followHim(start: Build): { b: Build; said: readonly string[] } {
  let b = start;
  const said: string[] = [];
  for (let n = 0; n < 60 && b.phase !== "pick" && b.phase !== "built"; n++) {
    b = until(b, (x) => ["place", "turn", "hand", "pick", "built"].includes(x.phase) && (x.phase === "pick" || x.phase === "built" || x.since > 0.3));
    said.push(saysBuilding(b));
    const { to, face } = marksIn(b);
    const view = acrossOf(b)[0] ?? b.me;
    if (to !== null) b = build(b, finger(seenFrom({ ...b.me, yaw: view.yaw }, to)), true, FRAME);
    else if (face !== null) b = build(b, finger({ round: (-wrapped(face.yaw - b.me.yaw) * 180) / Math.PI }), true, FRAME);
    else if (b.phase === "hand") b = build(b, finger({ side: / left/.test(saysBuilding(b)) ? "left" : "right" }), true, FRAME);
  }
  return { b, said };
}

describe("building a move", () => {
  it("has the others go by, then they drag themselves there, watch it, and choose", () => {
    const { b, said } = followHim(building("pass-thru", "boy", spotIn("boy")));
    expect(said[0]).toBe("Drag yourself onto the gold ring, ahead and to your left.");
    expect(b.phase).toBe("pick");
    expect(saysBuilding(b)).toBe("That’s walking ahead. What should your thumb do for it?");
    const done = choose(b, "path");
    expect([done.phase, piecesOf(done)[0]?.pick?.kind]).toEqual(["built", "path"]);
  });
  it("turns them on the spot for a U Turn Back, with no path to trace", () => {
    const { b, said } = followHim(building("u-turn-back", "girl", spotIn("girl")));
    expect(said[0]).toMatch(/^Now turn yourself half round/);
    expect(b.blocks.map((x) => pathFor(x))).toEqual([null]);
  });
  it("asks for a hand where there's one to give, and says if it's the other", () => {
    let b = until(building("square-thru", "boy", spotIn("boy")), (x) => x.phase === "place" && x.since > 0.3);
    for (let n = 0; n < 9 && b.phase !== "hand"; n++) {
      const { to, face } = marksIn(b);
      const view = acrossOf(b)[0] ?? b.me;
      b = build(b, finger(to !== null ? seenFrom({ ...b.me, yaw: view.yaw }, to) : { round: (-wrapped((face ?? b.me).yaw - b.me.yaw) * 180) / Math.PI }), true, FRAME);
      if (b.phase !== "hand") b = until(b, (x) => x.since > 0.3);
    }
    b = until(b, (x) => x.since > 0.3);
    expect(saysBuilding(b)).toBe("Which hand? It’s your right. Tap it.");
    b = build(b, finger({ side: "left" }), true, FRAME);
    expect(saysBuilding(b)).toBe("That’s your left hand. Tap your right.");
    expect(build(b, finger({ side: "right" }), true, FRAME).k).toBe(1);
  });
  it("leaves them where they were dropped, if it isn't there", () => {
    const b = until(building("pass-thru", "boy", spotIn("boy")), (x) => x.phase === "place" && x.since > 0.3);
    const short = build(b, finger({ ahead: 0.6 }), true, FRAME);
    expect([short.phase, saysBuilding(short), seenFrom(b.me, short.me).ahead.toFixed(2)]).toEqual(["place", "Nearly. Right onto the gold ring.", "0.60"]);
  });
  it("can be done for every move on the class list, in both parts, by doing only what's asked", () => {
    for (const { id } of CLASS_LIST) for (const role of ["boy", "girl"] as const) {
      const { b: done, said } = followHim(building(id, role, spotIn(role)));
      let b = done;
      for (const s of said) expect(s, `${id} ${role}`).not.toMatch(/undefined|NaN/);
      expect(["pick", "built"], `${id} ${role}: ${b.phase}`).toContain(b.phase);
      for (let n = 0; n < 40 && b.phase === "pick"; n++) { expect(putAt(b)).toBeNull(); b = choose(b, n % 2 === 0 ? "path" : "his"); }
      expect(b.phase, `${id} ${role}`).toBe("built");
      expect(piecesOf(b)).toHaveLength(practicing(id, role).steps.length);
    }
  }, 240_000);
  it("takes one they draw, and uses it for each piece that's the same", () => {
    let { b } = followHim(building("left-square-thru", "boy", spotIn("boy")));
    const block = blockOf(b.blocks[b.k]?.want ?? { hands: [], act: "wait", way: "left", half: false });
    b = until(drawOwn(b), (x) => x.phase === "draw");
    b = build(b, finger({ side: "left", points: [{ x: 0, y: 0, beat: 0 }, { x: 60, y: -60, beat: 1 }, { x: 120, y: 0, beat: 2 }] }), true, FRAME);
    expect([b.phase, saysBuilding(b), b.drew?.side]).toEqual(["like", "Shall we use that?", "left"]);
    if (b.drew !== null) b = choose(b, b.drew);
    for (const p of piecesOf(b).filter((x) => x.block === block)) expect(p.pick?.kind).toBe("own");
  });
});

const line = (...to: readonly (readonly [number, number])[]): readonly Point[] => {
  const all: Point[] = [];
  to.forEach(([x, y], k) => { const [a, b] = to[k - 1] ?? [x, y]; for (let n = 1; n <= 12; n++) all.push({ x: a + ((x - a) * n) / 12, y: b + ((y - b) * n) / 12, beat: all.length / 20 }); });
  return all;
};
describe("a dancer dropped a long way off", () => {
  it("goes back, and is told which way it is", () => {
    const b = until(building("pass-thru", "boy", spotIn("boy")), (x) => x.phase === "place" && x.since > 0.3);
    const off = build(b, finger({ ahead: -2 }), true, FRAME);
    expect([off.me, saysBuilding(off)]).toEqual([b.me, "Not that way. The gold ring’s ahead and to your left."]);
  });
});
describe("a thumb's own shapes", () => {
  const VEE = [[0, 0], [60, 80], [120, 0]] as const;
  it("knows one again whatever size it is, and not its other ways round", () => {
    const vee = ownOf("right", line(...VEE));
    expect(match(vee, line([10, 10], [55, 70], [100, 10])).ok).toBe(true);
    expect(match(vee, line([0, 0], [100, 130], [200, 0])).ok).toBe(true);
    expect(match(vee, line([0, 0], [60, -80], [120, 0])).ok).toBe(false);
    expect(match(vee, line([0, 0], [-60, 80], [-120, 0])).ok).toBe(false);
    expect(match(vee, line([0, 0], [60, 80])).ok).toBe(false);
  });
  it("goes as far along it as the thumb has", () => {
    const up = pathOf([{ right: 0, ahead: 0 }, { right: 0, ahead: 2 }]);
    const [some, more, all] = [20, 45, 95].map((y) => match(up, line([0, 0], [0, -y])));
    expect([some?.ok, all?.ok]).toEqual([false, true]);
    expect((some?.u ?? 1) < (more?.u ?? 0) && (more?.u ?? 1) < (all?.u ?? 0)).toBe(true);
  });
  it("is itself, whatever's drawn", async () => {
    await fc.assert(fc.property(fc.array(fc.tuple(fc.integer({ min: -150, max: 150 }), fc.integer({ min: -150, max: 150 })), { minLength: 1, maxLength: 6 }), (dots) => {
      const drawn = ownOf("left", line(...dots));
      expect(readDrawn(JSON.parse(JSON.stringify(drawn)))).toEqual(drawn);
      expect(match(drawn, line(...dots)).ok).toBe(true);
    }));
  });
  it("takes a tap for a tap, and not a swipe", () => {
    const tap = ownOf("left", [{ x: 5, y: 5, beat: 0 }]);
    expect(isTap(tap)).toBe(true);
    expect([match(tap, line([0, 0], [4, 4])).ok, match(tap, line([0, 0], [0, -90])).ok]).toEqual([true, false]);
  });
  it("is what moves them with no music, and what earns the star with it", () => {
    const drawn = ownOf("right", line(...VEE));
    const pieces = [{ block: "ahead", pick: drawn }];
    let p = practicing("pass-thru", "boy", pieces);
    expect(p.steps.map((s) => doIt(s.want, s.drawn))).toEqual(["Draw yours with your right thumb"]);
    for (let n = 0; n < 20; n++) p = tick(p, null, true, FRAME);
    const swipe: Thumb = { id: 1, side: "right", points: line([0, 0], [0, -100]), up: 1 };
    const wrong = tick(p, swipe, true, FRAME);
    expect([wrong.sure, wrong.fix]).toEqual([false, "That walked you ahead. Draw yours with your right thumb."]);
    p = tick(p, { id: 2, side: "right", points: line(...VEE), up: 1 }, true, FRAME);
    expect(p.sure).toBe(true);
    const want: Want = { hands: [], act: "ahead", way: "right", half: false };
    expect(judge(want, [{ side: "right", points: line(...VEE), up: 3 }], -1, 0, 4, 4, drawn)).toMatchObject({ begun: expect.any(Number) as number, wrong: null });
    expect(judge(want, [{ side: "right", points: line(...VEE), up: 3 }], -1, 0, 4, 4, drawn).done).not.toBeNull();
    expect(judge(want, [swipe], -1, 0, 4, 4, drawn).done).toBeNull();
    expect(judge(want, [{ side: "left", points: line(...VEE), up: 3 }], -1, 0, 4, 4, drawn)).toMatchObject({ done: null, wrong: "hand" });
  });
});

describe("a path drawn on the floor", () => {
  const { b } = followHim(building("pass-thru", "boy", spotIn("boy")));
  const [block] = b.blocks;
  if (block === undefined) throw new Error("no piece of a Pass Thru");
  const [from] = block.path;
  if (from === undefined) throw new Error("no path");
  const pieces = piecesOf(choose(b, "floor"));
  const trod = block.path.map((q, n) => ({ x: q.x, z: q.z, beat: n / 10 }));
  const go = () => { let p = practicing("pass-thru", "boy", pieces); for (let n = 0; n < 20; n++) p = tick(p, null, true, FRAME); return p; };
  /** Not the same thing on the glass, so it's plain which is counted. */
  const glass = line([0, 0], [90, 0]);
  it("is kept, and is asked for", () => {
    expect(pieces[0]?.pick?.kind).toBe("floor");
    expect(readDrawn(JSON.parse(JSON.stringify(pieces[0]?.pick)))).toEqual(pieces[0]?.pick);
    expect(go().steps.map((s) => doIt(s.want, s.drawn))).toEqual(["Draw your path on the floor"]);
  });
  it("takes the dancer as far as the finger's got, and on when it's lifted", () => {
    let p = go();
    for (let n = 0; n < 90; n++) p = tick(p, { id: 1, side: "left", points: glass, floor: trodFrom(from, trod.slice(0, 13)), up: null }, true, FRAME);
    expect(p.u).toBeGreaterThan(0.35);
    expect(p.u).toBeLessThan(0.65);
    p = tick(p, { id: 1, side: "left", points: glass, floor: trodFrom(from, trod), up: 3 }, true, FRAME);
    expect(p.sure).toBe(true);
  });
  it("can be started partway along, or from the dancer's head, and drawn with a wobble", () => {
    const draws = [trod.slice(8), [{ x: from.x + Math.sin(from.yaw) * 0.5, z: from.z + Math.cos(from.yaw) * 0.5, beat: 0 }, ...trod.slice(5)], trod.map((q, n) => ({ ...q, x: q.x + 0.15 * Math.sin(n), z: q.z + 0.15 * Math.cos(n) }))];
    for (const t of draws) expect(tick(go(), { id: 1, side: "left", points: glass, floor: trodFrom(from, t), up: 3 }, true, FRAME).sure).toBe(true);
    // Not only the start of it, or the end.
    for (const t of [trod.slice(0, 14), trod.slice(18)]) expect(tick(go(), { id: 1, side: "left", points: glass, floor: trodFrom(from, t), up: 3 }, true, FRAME).sure).toBe(false);
  });
  it("isn't what's on the glass, or another way over the floor", () => {
    const wrong = tick(go(), { id: 1, side: "left", points: glass, floor: trodFrom(from, trod.map((q) => ({ ...q, x: 2 * from.x - q.x, z: 2 * from.z - q.z }))), up: 3 }, true, FRAME);
    expect([wrong.sure, wrong.fix]).toEqual([false, "That walked you off the wrong way. Draw your path on the floor."]);
    expect(tick(go(), { id: 1, side: "left", points: glass, up: 3 }, true, FRAME).sure).toBe(false);
  });
  it("is only called a Wheel Around, with nobody else there to leave out", () => {
    const b = building("wheel-around", "boy", spotIn("boy"));
    expect(saysBuilding(b)).toContain("Let’s build a Wheel Around.");
  });
  it("can be drawn smaller than it is, but not much of it left out, or the other way", () => {
    const [step] = practicing("california-twirl", "boy", piecesOf(choose(followHim(building("california-twirl", "boy", spotIn("boy"))).b, "floor"))).steps;
    if (step?.drawn === undefined) throw new Error("nothing to draw");
    const { points: dots, long } = step.drawn;
    const does = (size: number, flip = 1, part = 1) => { const p = dots.slice(0, Math.ceil(dots.length * part)).map(([x, y], k) => ({ x: flip * x * long * size, y: y * long * size, beat: k / 8 })); return judge(step.want, [{ side: "right", points: glass, floor: p, up: 3 }], -1, 0, 4, 4, step.drawn).done !== null; };
    expect([does(1), does(0.65), does(0.5)]).toEqual([true, true, true]);
    expect([does(0.65, -1), does(0.65, 1, 0.5), does(0.2)]).toEqual([false, false, false]);
  });
  it("can be lifted from and gone on with, to the music, and is never taken for a swipe", () => {
    const [step] = go().steps;
    if (step?.drawn === undefined) throw new Error("nothing to draw");
    const part = (t: typeof trod, up: number, beat: number) => ({ side: "left" as const, points: glass.map((p) => ({ ...p, beat })), floor: trodFrom(from, t.map((p) => ({ ...p, beat }))), up });
    const [one, two] = [part(trod.slice(0, 15), 1, 0.5), part(trod.slice(15), 2, 1.5)];
    expect(judge(step.want, [one], -1, 0, 4, 1.2, step.drawn)).toMatchObject({ done: null, did: null });
    expect(judge(step.want, [one, two], -1, 0, 4, 2.2, step.drawn).done).not.toBeNull();
    const { floor: _, ...swipe } = one;
    expect(judge(step.want, [swipe], -1, 0, 4, 2, step.drawn).did).toBeNull();
  });
  it("earns the star with music", () => {
    const [step] = go().steps;
    if (step?.drawn === undefined) throw new Error("nothing to draw");
    expect(judge(step.want, [{ side: "left", points: glass, floor: trodFrom(from, trod), up: 3 }], -1, 0, 4, 4, step.drawn).done).not.toBeNull();
    expect(judge(step.want, [{ side: "left", points: glass, up: 3 }], -1, 0, 4, 4, step.drawn).done).toBeNull();
  });
  it("is the way each piece goes, for every move on the class list, wherever they're facing", () => {
    for (const { id } of CLASS_LIST) for (const role of ["boy", "girl"] as const) for (const { path, stops } of building(id, role, spotIn(role)).blocks) {
      const [first] = path;
      if (first === undefined || stops.length === 0) continue;
      const drawn = onFloorOf(path.map((q) => seenFrom(first, q)));
      const floor = trodFrom(first, path.map((q, n) => ({ x: q.x, z: q.z, beat: n })));
      expect(match(drawn, pointsFor(drawn, { side: "left", points: [], floor, up: 1 })).ok, `${id} ${role}`).toBe(true);
      expect(drawn.long).toBeGreaterThan(0.3 * FLOOR_METRE);
    }
  }, 60000);
});
describe("a U Turn Back, as a couple and half sashayed", () => {
  const go = (role: Role, sashayed: boolean) => {
    const { b, said } = followHim(building("u-turn-back", role, spotIn(role), sashayed));
    const [block] = b.blocks;
    const way = block === undefined ? [] : floorWay(block);
    const [from] = way;
    if (block === undefined || from === undefined) throw new Error("nothing to draw");
    return { b, said, block, way, from, turns: block.want.way };
  };
  it("is in toward their partner both times, so it's the other way when they've traded places", () => {
    expect([go("boy", false).turns, go("boy", true).turns, go("girl", false).turns, go("girl", true).turns]).toEqual(["right", "left", "left", "right"]);
  });
  it("is a small curve close beside them, down the side their partner's on", () => {
    for (const role of ["boy", "girl"] as const) for (const sashayed of [false, true]) {
      const { block, way, turns } = go(role, sashayed);
      const [me] = block.path;
      if (me === undefined) throw new Error("no path");
      const seen = way.map((q) => seenFrom(me, q));
      for (const { right, ahead } of seen) { expect(Math.hypot(right, ahead)).toBeCloseTo(0.46); expect(right * (turns === "right" ? 1 : -1)).toBeGreaterThan(0.2); }
      expect((seen[0]?.ahead ?? 0) > 0.3 && (seen.at(-1)?.ahead ?? 0) < -0.3).toBe(true);
    }
  });
  it("turns them for a small stroke down that side, on them or beside them, and not down the other or through the middle", () => {
    for (const sashayed of [false, true]) {
      const { b, block } = go("boy", sashayed);
      const pieces = piecesOf(choose(b, "floor"));
      expect([pieces[0]?.pick?.kind, readDrawn(JSON.parse(JSON.stringify(pieces[0]?.pick)))]).toEqual(["round", pieces[0]?.pick]);
      const [me] = block.path;
      if (me === undefined) throw new Error("no path");
      const partner = sashayed ? -1 : 1;
      const draw = (...dots: readonly (readonly [number, number])[]) => {
        let p = practicing("u-turn-back", "boy", pieces, sashayed);
        for (let n = 0; n < 20; n++) p = tick(p, null, true, FRAME);
        expect(doIt(p.steps[0]?.want ?? block.want, p.steps[0]?.drawn)).toBe("Draw your turn on the floor");
        const trod = line(...dots).map(({ x, y, beat }) => ({ ...goTo(me, me.yaw, x, y), beat }));
        return tick(p, { id: 1, side: "left", points: [], floor: trodFrom(me, trod), up: 3 }, true, FRAME).sure;
      };
      const curve = (side: number, out: number, on = 0) => Array.from({ length: 9 }, (_, n) => { const a = ((30 + 15 * n) * Math.PI) / 180; return [side * out * Math.sin(a), out * Math.cos(a) + on] as const; });
      for (const out of [0.25, 0.46, 0.8]) for (const on of [0, 0.2]) expect([draw(...curve(partner, out, on)), draw(...curve(-partner, out, on)), draw(...[...curve(partner, out, on)].reverse())], `${String(out)} ${String(on)}`).toEqual([true, false, false]);
      expect([draw([partner * 0.3, 0.4], [partner * 0.3, -0.25]), draw([0, 0.5], [0, -0.5]), draw([partner * 0.4, 0], [partner * 0.4, 0.05])]).toEqual([true, false, false]);
    }
  });
  it("keeps what they chose for each, whichever they build again, and knows which they haven't", () => {
    const [one, two] = [false, true].map((s) => practicing("u-turn-back", "boy", undefined, s).steps);
    if (one === undefined || two === undefined) throw new Error("no steps");
    const first = withMove(NONE_YET, "boy", "u-turn-back", piecesOf(choose(go("boy", false).b, "floor")));
    expect([hasAll(first, "boy", "u-turn-back", one), hasAll(first, "boy", "u-turn-back", two)]).toEqual([true, false]);
    const both = withMove(first, "boy", "u-turn-back", piecesOf(choose(go("boy", true).b, "floor")));
    for (const [steps, s] of [[one, false], [two, true]] as const) {
      expect(hasAll(both, "boy", "u-turn-back", steps)).toBe(true);
      expect(practicing("u-turn-back", "boy", both.boy["u-turn-back"], s).steps[0]?.drawn).toEqual(go("boy", s).b.blocks.map((x) => pathFor(x, "floor"))[0]);
    }
    expect(withMove(both, "boy", "u-turn-back", piecesOf(choose(go("boy", false).b, "his"))).boy["u-turn-back"]).toHaveLength(2);
  });
});
describe("what they've built", () => {
  const own = ownOf("right", line([0, 0], [50, 50]));
  const one = withMove(NONE_YET, "boy", "pass-thru", [{ block: "ahead", pick: own }]);
  it("comes back as it was kept, and bad ones don't", () => {
    expect(readMine(JSON.parse(JSON.stringify(one)))).toEqual(one);
    expect(readMine({ boy: { "not-a-call": [], "pass-thru": [{ block: 3 }, { block: "ahead", pick: { kind: "own", points: ["x"] } }] }, girl: 7, changes: "no" })).toEqual({ boy: { "pass-thru": [{ block: "ahead", pick: null }] }, girl: {}, changes: 0 });
    expect([isBuilt(one, "boy", "pass-thru"), isBuilt(one, "girl", "pass-thru"), howManyBuilt(one)]).toEqual([true, false, 1]);
    expect([before(one, "ahead"), before(one, "back")]).toEqual([own, null]);
  });
  it("isn't used for a piece that's another kind", () => {
    const [step] = practicing("u-turn-back", "boy").steps;
    if (step !== undefined) expect(asMine([step], one.boy["pass-thru"])).toEqual([step]);
  });
  it("asks for a backup after a couple, when something's changed, and not again till it has", () => {
    const now = new Date(2026, 11, 31, 12).getTime();
    const day = 24 * 60 * 60 * 1000;
    const two = withMove(one, "boy", "u-turn-back", []);
    expect(A_COUPLE).toBe(2);
    expect([backupDue(NO_BACKUP, one, now), backupDue(NO_BACKUP, two, now)]).toEqual([false, true]);
    expect([backupDue(putOff(NO_BACKUP, now), two, now), backupDue(putOff(NO_BACKUP, now), two, now + day)]).toEqual([false, true]);
    const safe = backedUp(NO_BACKUP, two, now);
    expect(backupDue(safe, two, now + 30 * day)).toBe(false);
    const more = withMove(two, "girl", "star-thru", []);
    expect([backupDue(safe, more, now), backupDue(safe, more, now + day), backupDue({ ...safe, plan: "weekly" }, more, now + day), backupDue({ ...safe, plan: "weekly" }, more, now + 7 * day), backupDue({ ...safe, plan: "never" }, more, now + 70 * day)]).toEqual([false, true, false, true, false]);
    expect(readSafe(JSON.parse(JSON.stringify(safe)))).toEqual(safe);
  });
});
describe("places on the floor", () => {
  it("goes there and back", async () => {
    const n = fc.double({ min: -5, max: 5, noNaN: true });
    await fc.assert(fc.property(n, n, n, n, n, (x, z, yaw, right, ahead) => {
      const seen = seenFrom({ x, z, yaw }, goTo({ x, z, yaw }, yaw, right, ahead));
      expect(seen.right).toBeCloseTo(right, 6);
      expect(seen.ahead).toBeCloseTo(ahead, 6);
    }));
  });
});
