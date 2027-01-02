import { describe, expect, it } from "vitest";
import { formationOf, SQUARED_SET, type SquareCallId, type SquareSet } from "square-one";
import { goingOf, type Point, type Side, type Stroke } from "./thumbs";
import { aimOf, danceBeat, ENOUGH, hintNow, myBeat, newLesson, onBeat, strayIn, switched, TURNS, WALK_IN, type Lesson, type Role } from "./lesson";
import { START, US } from "./start";
import { callsFor, toward } from "./way";
import { CLASS_LIST } from "./class-list";
import { howTo, type Want } from "./wants";

/** Four that between them ask for most of what a thumb can do. */
const FOUR = ["pass-thru", "star-thru", "right-and-left-thru", "swing-thru"] as const satisfies readonly SquareCallId[];
const dancingFour = (role: Role): Lesson => newLesson(role, { four: FOUR, eight: [] });

/** A thumb's path from `beat`: up, sideways, or round part of a circle, over `long` beats. */
function drawn(way: Side | "ahead" | "still", degrees: number, beat: number, long = 0.6): readonly Point[] {
  return Array.from({ length: 25 }, (_, k) => {
    const u = k / 24;
    const at = beat + u * long;
    if (way === "still") return { x: 100, y: 300, beat: at };
    if (way === "ahead") return { x: 100, y: 300 - 80 * u, beat: at };
    const s = way === "right" ? 1 : -1;
    if (degrees === 0) return { x: 100 + s * 70 * u, y: 300, beat: at };
    const a = (u * degrees * Math.PI) / 180;
    return { x: 100 + s * 50 * (1 - Math.cos(a)), y: 300 - 50 * Math.sin(a), beat: at };
  });
}
/** What somebody who knows it does for this. */
const does = (w: Want, beat: number): Stroke | null => {
  if (w.act === "wait") return null;
  const side = w.hands[0] ?? "right";
  const points = drawn(w.act === "give" ? "still" : w.act === "ahead" ? "ahead" : w.way, w.half ? 170 : 0, beat);
  return { side, points, up: beat + 0.8 };
};
/** Dances `rounds` calls, with `late` beats' delay, or not at all if there's no `thumb`. */
function danced(from: Lesson, rounds: number, late = 0, thumb: (w: Want, beat: number) => Stroke | null = does): { lesson: Lesson; seen: readonly Lesson[] } {
  let s = from;
  const seen: Lesson[] = [];
  for (let now = 0; seen.length < rounds; now += 0.05) {
    if (now > 40 * rounds) throw new Error("it's stuck");
    const { round } = s;
    const strokes = round === null ? [] : round.steps.flatMap((p) => { const t = thumb(p.want, round.start + p.from + late); return t === null ? [] : [{ ...t, up: t.up !== null && t.up <= now ? t.up : null, points: t.points.filter((q) => q.beat <= now) }].filter((x) => x.points.length > 0); });
    const next = onBeat(s, now, strokes, false);
    if (round !== null && next.round === null) seen.push(next);
    s = next;
  }
  return { lesson: s, seen };
}

describe("reading a thumb", () => {
  it("knows ahead, a flick and a curve, both ways", () => {
    expect(goingOf(drawn("ahead", 0, 0))).toEqual({ way: "ahead", half: false });
    for (const way of ["left", "right"] as const) {
      expect(goingOf(drawn(way, 0, 0))).toEqual({ way, half: false });
      expect(goingOf(drawn(way, 90, 0))).toEqual({ way, half: false });
      for (const round of [150, 180, 270]) expect(goingOf(drawn(way, round, 0))).toEqual({ way, half: true });
    }
  });
  it("makes nothing of a thumb that's only resting, or shaking", () => {
    expect(goingOf(drawn("still", 0, 0))).toBeNull();
    expect(goingOf(Array.from({ length: 30 }, (_, k) => ({ x: 100 + 5 * Math.sin(k * 7), y: 300 + 5 * Math.cos(k * 11), beat: k / 30 })))).toBeNull();
  });
  it("isn't bent by a shaky hand going straight up", () => {
    expect(goingOf(Array.from({ length: 30 }, (_, k) => ({ x: 100 + 2 * Math.sin(k * 5), y: 300 - 4 * k, beat: k / 30 })))?.way).toBe("ahead");
  });
});

describe("the way to a call", () => {
  const all = (at: SquareSet, id: SquareCallId, eight: boolean) => { for (let n = 0; n < 2000; n++) { const d = toward(at, id, eight, "1b"); if (d !== null) return d; } return "none" as const; };
  it("gets four to each of these, and never needs anybody else", () => {
    for (const id of ["pass-thru", "zoom", "recycle", "scoot-back", "couples-hinge"] as const) {
      let at = START;
      for (let n = 0; ; n++) {
        const d = all(at, id, false);
        if (d === "none" || n > 5) throw new Error(`no way to ${id}`);
        for (const { after } of d.steps) expect(Math.hypot(US.reduce((x, k) => x + after[k].x, 0), US.reduce((y, k) => y + after[k].y, 0)) / 4).toBeGreaterThan(0.9);
        if (d.call.call === id) break;
        at = d.after;
      }
    }
  });
  it("says so when there isn't one", () => {
    expect(callsFor(START, false).some((d) => d.call.who === "heads")).toBe(false);
    expect(callsFor(START, true).some((d) => d.call.call === "square-thru" && d.call.count === 1)).toBe(false);
    expect(all(START, "allemande-thar", false)).toBe("none");
  });
});

describe("dancing it yourself", () => {
  const wants = (role: Role, call: (typeof FOUR)[number]) => firstRound(role, call);
  function firstRound(role: Role, call: (typeof FOUR)[number]): readonly string[] {
    let s = dancingFour(role);
    for (let now = 0; now < 600; now += 0.05) { if (s.round?.danced.call.call === call) return s.round.steps.map((p) => howTo(p.want)); s = onBeat(s, now, [], false); }
    return [];
  }
  it("asks for what each of them does in Swing Thru and Star Thru", () => {
    expect(wants("boy", "star-thru")).toEqual(["hold the right side and flick right"]);
    expect(wants("girl", "star-thru")).toEqual(["hold the left side and flick left"]);
    const [boy, girl] = [wants("boy", "swing-thru"), wants("girl", "swing-thru")];
    expect(boy.slice(-2)).toEqual(["hold the right side and curve right, well round", "hold the left side and curve left, well round"]);
    expect(girl.slice(-2)).toEqual(["hold the right side and curve right, well round", "wait"]);
  });
  it("gives a star for every call that's danced on the beat, in either part, and they never run out of calls", () => {
    for (const role of ["boy", "girl"] as const) {
      const { seen } = danced(dancingFour(role), 40);
      expect(seen.map((s) => s.last?.how)).toEqual(Array(40).fill("star"));
      expect(FOUR.every((id) => seen.some((s) => s.last?.call === id))).toBe(true);
      for (const { at } of seen) { expect(formationOf(at)).not.toBeNull(); expect(US.some((k) => Math.abs(at[k].x) < 0.5)).toBe(false); }
    }
  });
  it("still counts one that's late, but without the star", () => {
    expect(danced(dancingFour("boy"), 1, 1.3).seen[0]?.last?.how).toBe("late");
    expect(danced(dancingFour("boy"), 1, 1.3).seen[0]?.stars).toBe(0);
  });
  it("goes on without them when they do nothing, says what to do, and calls it again from the same place, up to a point", () => {
    const { seen } = danced(dancingFour("girl"), 12, 0, () => null);
    expect(seen.every((s) => s.last?.how === "missed" && s.at === START)).toBe(true);
    expect(TURNS).toBe(3);
    expect(seen.slice(0, TURNS + 1).map((s) => s.last?.call === seen[0]?.last?.call)).toEqual([true, true, true, false]);
    expect(seen[0]?.last?.says).toBe("They went without you. Swipe up. Let’s try that again.");
  });
  /** Every frame of `rounds` calls, with whatever's done for each part. */
  function frames(from: Lesson, rounds: number, thumb: (w: Want, start: number, now: number) => Stroke | null, see: (s: Lesson, now: number) => void) {
    let s = from;
    for (let [now, n] = [0, 0]; n < rounds; now += 0.05) {
      const { round } = s;
      const strokes = round === null ? [] : round.steps.flatMap((p) => { const t = thumb(p.want, round.start + p.from, now); return t === null ? [] : [{ ...t, up: t.up !== null && t.up <= now ? t.up : null, points: t.points.filter((q) => q.beat <= now) }].filter((x) => x.points.length > 0); });
      s = onBeat(s, now, strokes, false);
      if (round !== null && s.round === null) n += 1;
      see(s, now);
    }
  }
  it("never moves the player's dancer till they've done something, in any move there is", { timeout: 60_000 }, () => {
    for (const role of ["boy", "girl"] as const) for (const { id, people } of CLASS_LIST) {
      frames(newLesson(role, people === 4 ? { four: [id], eight: [] } : { four: [], eight: [id] }), 1, () => null, ({ round }, now) => {
        if (round === null) return;
        const first = round.steps.find((p) => p.want.act !== "wait");
        expect(myBeat(round, now)).toBeLessThanOrEqual(first?.from ?? round.beats);
        expect(strayIn(round)).toMatchObject({ turn: 0, ahead: 0, right: 0 });
      });
    }
  });
  it("sets off when they're told to, and not before, and gets there with the others", () => {
    let [mine, moved] = [0, Infinity];
    frames(dancingFour("boy"), 1, (w, b) => does(w, b + 1.5), ({ round }, now) => {
      if (round === null) return;
      const beat = myBeat(round, now);
      expect(beat).toBeGreaterThanOrEqual(mine);
      if (beat > 0) moved = Math.min(moved, now - round.start);
      mine = beat;
      if (now > round.start + round.beats - 0.06) expect(beat).toBeGreaterThan(danceBeat(round, now) - 0.2);
    });
    expect(moved).toBeGreaterThan(1.5);
  });
  it("does what the thumb says, whatever's been called, and then it's done", () => {
    const wrong = (way: Side | "ahead", degrees: number) => {
      let did = strayIn({ steps: [] } as unknown as Parameters<typeof strayIn>[0] /* cast: only its steps are read */);
      let [far, says] = [0, ""];
      // Then the right thing, too late.
      frames(dancingFour("boy"), 1, (w, b, now) => (now < b + 1.2 ? { side: "right", points: drawn(way, degrees, b), up: b + 0.7 } : does(w, b + 1.2)), (s, now) => { if (s.round !== null) { did = strayIn(s.round); far = Math.max(far, myBeat(s.round, now)); } else says = s.last?.says ?? ""; });
      return { did, far, says };
    };
    // It's a Pass Thru.
    expect(wrong("left", 0)).toMatchObject({ did: { turn: -90, ahead: 0 }, far: 0, says: "That turned you left. Swipe up. Let’s try that again." });
    expect(wrong("right", 170)).toMatchObject({ did: { turn: 180, ahead: 0 }, far: 0 });
  });
  it("isn't done by the rest of the swipe that did the part before", () => {
    const { seen } = danced(dancingFour("boy"), 20, 0, (w, b) => { const it = does(w, b); return it === null ? null : { ...it, up: b + 1.4 }; });
    expect(seen.every((s) => s.last?.how === "star")).toBe(true);
  });
  it("knows the other hand, the other way, and not far enough", () => {
    const other = (s: Side): Side => (s === "left" ? "right" : "left");
    const says = (change: (w: Want) => Want, id: SquareCallId = "swing-thru") => danced(newLesson("boy", { four: [id], eight: [] }), 8, 0, (w, b) => does(w.act === "turn" ? change(w) : w, b)).seen.filter((s) => s.last?.call === "swing-thru" || s.last?.call === "star-thru").map((s) => s.last);
    for (const change of [(w: Want) => ({ ...w, hands: w.hands.length === 1 ? w.hands.map(other) : w.hands }), (w: Want) => ({ ...w, way: other(w.way) })]) for (const id of ["swing-thru", "star-thru"] as const) { const all = says(change, id); expect(all.length).toBeGreaterThan(2); expect(all.filter((l) => l?.how !== "missed")).toEqual([]); }
    expect(says((w) => ({ ...w, half: false })).some((l) => l?.says.includes("further round") === true)).toBe(true);
  });
  it("tells a girl in Swing Thru to wait, if she doesn't", () => {
    const busy = (w: Want, b: number) => does(w.act === "wait" ? { ...w, act: "turn", way: "left", hands: ["left"], half: true } : w, w.act === "wait" ? b + 0.8 : b);
    expect(danced(dancingFour("girl"), 30, 0, busy).seen.some((s) => s.last?.says.includes("At the end, you stay where you are and wait.") === true)).toBe(true);
  });
  it("never goes backwards, and gets there, however late they are", () => {
    for (const late of [-1, 0, 0.5, 1, 1.8, 99]) {
      let s = dancingFour("boy");
      let was = 0;
      for (let now = 0; now < 200; now += 0.05) {
        const { round } = s;
        const strokes = round === null ? [] : round.steps.flatMap((p) => { const t = does(p.want, round.start + p.from + late); return t === null ? [] : [{ ...t, up: null, points: t.points.filter((q) => q.beat <= now) }].filter((x) => x.points.length > 0); });
        s = onBeat(s, now, strokes, false);
        if (s.round === null || s.round.start !== round?.start) { was = 0; continue; }
        const b = danceBeat(s.round, now);
        expect(b).toBeGreaterThanOrEqual(was - 1e-9);
        was = b;
        expect(b).toBeLessThanOrEqual(s.round.beats);
      }
    }
  });
  it("asks about the other part once they've enough stars, and only starts another call when it's let", () => {
    const { lesson } = danced(dancingFour("boy"), ENOUGH);
    expect(lesson.offer).toBe("now");
    expect(onBeat({ ...lesson, round: null }, 999, [], true).round).toBeNull();
    expect(switched(lesson)).toMatchObject({ role: "girl", offer: "asked", stars: ENOUGH, known: {} });
  });
  it("has the others in once four have learned theirs, and teaches what takes eight", () => {
    const moves = { four: ["pass-thru"], eight: ["spin-chain-thru", "right-and-left-grand"] } as const;
    const { seen, lesson } = danced(newLesson("boy", moves), 30);
    const n = seen.findIndex((s) => s.eight);
    expect(n).toBeGreaterThan(0);
    expect(seen[n]).toMatchObject({ eight: true, round: null });
    expect(onBeat(seen[n] ?? lesson, (seen[n]?.coming ?? 0) + WALK_IN - 1, [], false).round).toBeNull();
    expect(moves.eight.filter((id) => !seen.some((s) => s.last?.call === id))).toEqual([]);
    expect(newLesson("girl", { four: [], eight: moves.eight })).toMatchObject({ eight: true, at: SQUARED_SET });
    const full = newLesson("girl", moves, undefined, undefined, true);
    expect(full).toMatchObject({ eight: true, at: SQUARED_SET });
    expect(moves.eight).toContain(aimOf(full));
  });
  it("teaches every move there is, for four and for eight", () => {
    for (const people of [4, 8] as const) {
      const ids = CLASS_LIST.filter((m) => m.people === people).map((m) => m.id);
      for (const id of ids) {
        let s = newLesson("boy", people === 4 ? { four: [id], eight: [] } : { four: [], eight: [id] });
        for (let now = 0; s.last?.call !== id; now += 0.25) {
          if (now > 1500) throw new Error(`never got to ${id}`);
          const { round } = s;
          s = onBeat(s, now, round === null ? [] : round.steps.flatMap((p) => { const t = does(p.want, round.start + p.from); return t === null || now < (t.up ?? 0) ? [] : [t]; }), false);
        }
      }
    }
  }, 120_000);
  it("shows less the better it's known", () => {
    const s = onBeat(dancingFour("boy"), 0, [], false);
    const start = s.round?.start ?? 0;
    expect(hintNow(s, start - 1)?.act).toBe("ahead");
    expect(hintNow({ ...s, known: { "pass-thru": 2 } }, start - 1)).toBeNull();
    expect(hintNow({ ...s, known: { "pass-thru": 2 } }, start + 0.6)?.act).toBe("ahead");
    expect(hintNow({ ...s, known: { "pass-thru": 4 } }, start + 0.6)).toBeNull();
  });
});
