import { describe, expect, it } from "vitest";
import { CLASS_LIST } from "./class-list";
import { again, asksWhatNext, beatIn, doIt, heldStill, practiceList, practicing, read, saysIn, tick, wantNow, type Practice, type Thumb } from "./practice";
import type { Side } from "./thumbs";
import type { Want } from "./wants";

const FRAME = 1 / 30;
/** Where a thumb is, `u` of the way through doing this. */
function at(w: Want, u: number): { x: number; y: number } {
  const s = w.way === "right" ? 1 : -1;
  if (w.act === "ahead" || w.act === "back") return { x: 0, y: (w.act === "ahead" ? -100 : 100) * u };
  if (w.act === "give" || w.act === "wait") return { x: 0, y: 0 };
  const a = u * 3;
  return w.half ? { x: s * 50 * (1 - Math.cos(a)), y: -50 * Math.sin(a) } : { x: s * 80 * u, y: 0 };
}
let ids = 0;
/** Runs until `done`, with a thumb doing `does(want)` each time something's wanted; `far` is how much of it. */
function run(from: Practice, does: (w: Want) => { want: Want; side?: Side; far?: number } | null, done: (p: Practice) => boolean, most = 60): { p: Practice; all: readonly Practice[] } {
  let p = from;
  let thumb = null as Thumb | null;
  let pressed = 0;
  let doing: { want: Want; side?: Side; far?: number } | null = null;
  const all: Practice[] = [];
  for (let t = 0; t < most; t += FRAME) {
    const want = wantNow(p);
    if ((thumb === null || thumb.up !== null) && want !== null && want.act !== "wait" && p.u === 0 && !p.sure) {
      doing = does(want);
      if (doing !== null) { const { want: w, side } = doing; pressed = t; thumb = { id: ++ids, side: side ?? w.hands[0] ?? "right", points: [{ ...at(w, 0), beat: t }], up: null }; }
    } else if (thumb !== null && thumb.up === null && doing !== null) {
      const u = Math.min(1, (t - pressed) / 0.4);
      thumb = { ...thumb, points: thumb.points.concat({ ...at(doing.want, u * (doing.far ?? 1)), beat: t }), up: u === 1 && (doing.want.act !== "give" || wantNow(p) !== want || t - pressed > 12) ? t : null };
    }
    p = tick(p, thumb, true, FRAME);
    all.push(p);
    if (done(p)) return { p, all };
  }
  throw new Error(`never got there: ${p.id} ${p.phase} piece ${String(p.k)} at ${String(p.u)}: ${p.fix ?? "nothing said"}`);
}
const danced = (p: Practice): boolean => p.phase === "done";
const right = (want: Want) => ({ want });

describe("going through a move with no music", () => {
  it("starts with a Pass Thru and a U Turn Back, one thing each, and the second goes on from the first", () => {
    expect(practiceList(["dosado", "star-thru", "u-turn-back"])).toEqual(["pass-thru", "u-turn-back", "star-thru", "california-twirl", "wheel-around", "right-and-left-thru", "right-and-left-grand", "dosado"]);
    for (const role of ["boy", "girl"] as const) {
      const [pass, turn] = [practicing("pass-thru", role), practicing("u-turn-back", role)];
      expect(pass.steps.map((s) => doIt(s.want))).toEqual(["Swipe up with either thumb"]);
      expect(turn.steps.map((s) => doIt(s.want))).toEqual([`Curve either thumb round to the ${role === "boy" ? "right" : "left"}`]);
      expect(turn.at).toEqual(pass.danced.after);
    }
  });
  it("never goes until they do", () => {
    let p = practicing("pass-thru", "boy");
    for (let n = 0; n < 900; n++) p = tick(p, null, true, FRAME);
    expect([p.phase, beatIn(p), saysIn(p)]).toEqual(["go", null, "Walk ahead past the one you’re facing, right shoulder to right shoulder, and stay facing that way."]);
  });
  it("goes as far as the thumb has, waits there with it, and comes back if it comes back", () => {
    let p = practicing("pass-thru", "boy");
    for (let n = 0; n < 20; n++) p = tick(p, null, true, FRAME);
    const held = (y: number): Thumb => ({ id: 1, side: "right", points: [{ x: 0, y: 0, beat: 0 }, { x: 0, y, beat: 1 }], up: null });
    for (let n = 0; n < 200; n++) p = tick(p, held(-45), true, FRAME);
    expect(p.u).toBeCloseTo(0.5);
    expect(heldStill(p)).toBe(true);
    for (let n = 0; n < 200; n++) p = tick(p, held(0), true, FRAME);
    expect(p.u).toBe(0);
  });
  it("shows what something else does, a little, puts them back, and says so", () => {
    const flick: Want = { hands: [], act: "turn", way: "left", half: false };
    const { p, all } = run(practicing("pass-thru", "boy"), () => ({ want: flick }), (q) => q.fix !== null);
    expect(Math.min(...all.map((q) => q.stray.turn))).toBeLessThan(-60);
    expect(saysIn(p)).toBe("That turned you left. Swipe up with either thumb.");
    let q = p;
    for (let n = 0; n < 60; n++) q = tick(q, null, true, FRAME);
    expect([q.stray.turn, q.u, q.phase]).toEqual([0, 0, "go"]);
  });
  it.each(["boy", "girl"] as const)("asks a %s for one turn in each of the next three, by the hand that's theirs, and a California Twirl brings them back to the others", (role) => {
    const [star, twirl, wheel] = (["star-thru", "california-twirl", "wheel-around"] as const).map((id) => practicing(id, role));
    const [hand, way] = role === "boy" ? ["right", "right"] : ["left", "left"];
    expect(star?.steps.map((s) => s.want)).toEqual([{ hands: [hand], act: "turn", way, half: false }]);
    expect(twirl?.steps.map((s) => s.want)).toEqual([{ hands: [hand], act: "turn", way, half: true }]);
    // As a couple: the boy backs up and the girl goes forward, and it's to the left for both.
    expect(wheel?.steps.map((s) => s.want)).toEqual([{ hands: ["left", "right"], act: "turn", way: "left", half: true }]);
    expect(twirl?.at).toEqual(practicing("pass-thru", role).danced.after);
  });
  it.each(["boy", "girl"] as const)("asks a %s for one hand after another in a Right and Left Thru, and all round in a Right and Left Grand", (role) => {
    const asks = (id: "right-and-left-thru" | "right-and-left-grand") => { const p = practicing(id, role); return [p.eight, ...p.steps.map(({ want }) => (want.act === "give" ? want.hands.join() : `${want.act} ${want.way}${want.half ? " half" : ""}`))]; };
    expect(asks("right-and-left-thru")).toEqual([false, "right", "turn left half"]);
    expect(asks("right-and-left-grand")).toEqual([true, "right", "left", "right", "left"]);
  });
  it("says when it wasn't far enough round, or was the other hand", () => {
    expect(saysIn(run(practicing("u-turn-back", "boy"), (want) => ({ want, far: 0.45 }), (q) => q.fix !== null).p)).toContain("further round");
    expect(saysIn(run(practicing("star-thru", "boy"), (want) => ({ want, side: "left" }), (q) => q.fix !== null).p)).toContain("That was your left hand.");
  });
  it("never walks them off at the start of a curve", () => {
    const { all } = run(practicing("u-turn-back", "girl"), right, danced);
    expect(all.every((p) => p.stray.ahead === 0 && p.stray.turn === 0)).toBe(true);
  });
  it("doesn't take the swipe that finished one move for the start of the next", () => {
    const swipe: Thumb = { id: 7, side: "right", points: [{ x: 0, y: 0, beat: 0 }, { x: 0, y: -100, beat: 1 }], up: 1 };
    let p = practicing("u-turn-back", "boy");
    for (let n = 0; n < 90; n++) p = tick(p, swipe, true, FRAME);
    expect([p.phase, p.u, p.fix]).toEqual(["go", 0, null]);
  });
  it("goes back to the start to try it again, and then asks what's next", () => {
    const once = run(practicing("pass-thru", "girl"), right, asksWhatNext).p;
    expect(saysIn(once)).toBe("That’s a Pass Thru: swiping up walks you ahead.");
    const { p, all } = run(again(once), right, danced);
    expect(p.tries).toBe(2);
    const beats = all.filter((q) => q.phase === "back").map((q) => q.rewind);
    expect(beats.every((b, k) => k === 0 || b < (beats[k - 1] ?? 0))).toBe(true);
    expect(beats.at(-1)).toBe(0);
  });
  it("lets go of a hand and waits, till it's held again", () => {
    const give: Want = { hands: ["right"], act: "give", way: "right", half: false };
    expect(read(give, { side: "left", points: [{ x: 0, y: 0, beat: 0 }], up: null }).ok).toBe(false);
    const p = run(practicing("right-and-left-thru", "boy"), right, (q) => q.u > 0.3).p;
    const lifted = tick(p, { id: ids, side: "right", points: [{ x: 0, y: 0, beat: 0 }], up: 1 }, true, FRAME);
    expect(lifted.fix).toBe("Keep holding until you’re there.");
    expect(tick(lifted, null, true, 1).u).toBe(lifted.u);
  });
  it.each(["boy", "girl"] as const)("gets a %s through every move there is, by doing what it says", (role) => {
    for (const { id } of CLASS_LIST) {
      const { all } = run(practicing(id, role), right, danced);
      expect([id, all.find((p) => p.fix !== null)?.fix ?? null]).toEqual([id, null]);
    }
  });
});
