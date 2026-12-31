import { describe, expect, it } from "vitest";
import { formationOf, SQUARED_SET, type SquareCallId, type SquareSet } from "square-one";
import { goingOf, type Point, type Side, type Stroke } from "./thumbs";
import { danceBeat, ENOUGH, hintNow, newLesson, onBeat, switched, WALK_IN, type Lesson, type Role } from "./lesson";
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
  it("goes on without them when they do nothing, and says what to do", () => {
    const { seen } = danced(dancingFour("girl"), 12, 0, () => null);
    expect(seen.every((s) => s.last?.how === "missed")).toBe(true);
    expect(FOUR.every((id) => seen.some((s) => s.last?.call === id))).toBe(true);
    expect(seen[0]?.last?.says).toBe("They pulled you through! Swipe up.");
  });
  it("knows the other hand, the other way, and not far enough", () => {
    const other = (s: Side): Side => (s === "left" ? "right" : "left");
    const says = (change: (w: Want) => Want) => danced(dancingFour("boy"), 14, 0, (w, b) => does(w.act === "turn" ? change(w) : w, b)).seen.filter((s) => s.last?.call === "swing-thru" || s.last?.call === "star-thru").map((s) => s.last);
    for (const change of [(w: Want) => ({ ...w, hands: w.hands.length === 1 ? w.hands.map(other) : w.hands }), (w: Want) => ({ ...w, way: other(w.way) })]) expect(says(change).every((l) => l?.how === "missed")).toBe(true);
    expect(says((w) => ({ ...w, half: false })).some((l) => l?.says.includes("further round") === true)).toBe(true);
  });
  it("tells a girl in Swing Thru to wait, if she doesn't", () => {
    const busy = (w: Want, b: number) => does(w.act === "wait" ? { ...w, act: "turn", way: "left", hands: ["left"], half: true } : w, w.act === "wait" ? b + 0.8 : b);
    expect(danced(dancingFour("girl"), 14, 0, busy).seen.some((s) => s.last?.says === "At the end, you stay where you are and wait.")).toBe(true);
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
  });
  it("teaches every move there is, for four and for eight", () => {
    for (const people of [4, 8] as const) {
      const ids = CLASS_LIST.filter((m) => m.people === people).map((m) => m.id);
      for (const id of ids) {
        let s = newLesson("boy", people === 4 ? { four: [id], eight: [] } : { four: [], eight: [id] });
        for (let now = 0; s.last?.call !== id; now += 0.5) { if (now > 1500) throw new Error(`never got to ${id}`); s = onBeat(s, now, [], false); }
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
