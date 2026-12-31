import { callsNow, dance, DANCERS, formationOf, isGrand, isHome, SQUARED_SET, type Danced, type SquareCall, type SquareSet as Placements } from "square-one";
import { describe, expect, it } from "vitest";
import { lateralClearance, rigidParts } from "../services/body-shapes";
import { armMetrics } from "./arm-pose";
import { samplePair } from "./body-sample";
import { beatsOf, called, drawn, saying, STAR, toss, type Called } from "./called";
import { joinedIn, standingHands } from "./joined";
import { armPoints, bodyOf, fromDials, wornBody } from "./whole-move";
import { fallenBack, fallsBack } from "./fall-back";
import { newParty } from "./party";
import { homeOf, squareOf, standing, type SquareSet } from "./square-set";

const need = <T>(x: T | null | undefined): T => { if (x === undefined || x === null) throw new Error("missing"); return x; };
const sets = Array.from({ length: 6 }, (_, i) => squareOf([0, 1, 2, 3].flatMap((c) => samplePair(9000 + 4 * i + c).shapes)));

interface Step { readonly s: SquareSet; readonly from: Placements; readonly d: Danced; readonly c: Called; readonly name: string }
const one = (s: SquareSet, from: Placements, d: Danced): Step => ({ s, from, d, c: called(s, from, d), name: `${saying(d.call)} from ${formationOf(from) ?? ""}` });
/** Calls picked out of whatever fits, one after another, a different way for each square. */
const evenings: readonly (readonly Step[])[] = sets.map((s, q) => {
  let from = SQUARED_SET;
  let r = 31 * q + 7;
  return Array.from({ length: 30 }, () => {
    const can = callsNow(from).filter((d) => drawn(d.call));
    r = (r * 1103515245 + 12345) % 2147483648;
    const step = one(s, from, need(can[Math.floor(r / 65536) % can.length]));
    from = step.d.after;
    return step;
  });
});
const run = (s: SquareSet, ...calls: readonly SquareCall[]): readonly Step[] => {
  let from = SQUARED_SET;
  return calls.map((call) => { const step = one(s, from, need(dance(from, call))); from = step.d.after; return step; });
};
const FULL: readonly SquareCall[] = [{ call: "square-thru", who: "heads" }, { call: "allemande-left", who: "all" }, { call: "right-and-left-grand", who: "all" }, { call: "promenade", who: "all" }];

describe("any call after any other", () => {
  it("starts each call where the last one left them, and ends where square-one says", () => {
    for (const steps of evenings) for (const { s, from, d, c, name } of steps) for (let i = 0; i < 8; i++) {
      expect(c.beats).toBeCloseTo(beatsOf(from, d), 9);
      for (const [beat, at, formation] of [[0, from, need(formationOf(from))], [c.beats, d.after, d.formation]] as const) {
        const there = standing(s, at, formation, i);
        // Facing lines wait three steps back, and go forward and back from there.
        const [p, q] = [c.spot(i, beat), d.call.call === "forward-and-back" ? fallenBack(there, fallsBack(at) ? 1 : 0) : there];
        expect(Math.hypot(p.x - q.x, p.z - q.z), `${name}, dancer ${String(i)} at ${String(beat)}`).toBeLessThan(1e-6);
        expect(Math.cos(p.yaw - q.yaw), `${name}, dancer ${String(i)} at ${String(beat)}`).toBeCloseTo(1, 6);
      }
    }
  });

  it("never walks anyone through anyone", () => {
    for (const steps of evenings) for (const { s, from, d, c, name } of steps) {
      const parts = s.shapes.map((b) => rigidParts(b));
      const away = (i: number, j: number, beat: number) => { const [p, q] = [c.spot(i, beat), c.spot(j, beat)]; return Math.hypot(p.x - q.x, p.z - q.z); };
      for (let i = 0; i < 8; i++) for (let j = i + 1; j < 8; j++) {
        // Two in a Star Thru go under their own arch, which is the solve's to keep clear.
        if (c.stars.some(({ pair }) => pair.includes(i) && pair.includes(j))) continue;
        const room = Math.min(lateralClearance(need(parts[i]), need(parts[j])), away(i, j, 0), away(i, j, c.beats)) - (d.call.call === "ladies-chain" ? 0.06 : 0.01);
        for (let beat = 0; beat < c.beats; beat += 0.2) expect(away(i, j, beat), `${name}, ${String(i)} and ${String(j)} at ${beat.toFixed(1)}`).toBeGreaterThan(room);
      }
      expect([from, d]).toBeDefined();
    }
  });

  it("never jumps: nobody moves more than 40 cm, or turns more than 30°, in a tenth of a beat", () => {
    for (const steps of evenings) for (const { c, d, name } of steps) for (let i = 0; i < 8; i++) for (let beat = 0; beat < c.beats; beat += 0.1) {
      const [a, b] = [c.spot(i, beat), c.spot(i, beat + 0.1)];
      expect(Math.hypot(a.x - b.x, a.z - b.z), name).toBeLessThan(d.call.call === "ladies-chain" ? 0.5 : 0.4);
      expect(Math.cos(a.yaw - b.yaw), name).toBeGreaterThan(Math.cos(Math.PI / 6));
    }
  });

  it("starts and ends every call with the hands they stand with, so none jump, and nobody's arm is stretched far", () => {
    for (const steps of evenings) for (const { s, from, d, c, name } of steps) {
      for (const { pull } of c.pulls) {
        expect(pull.stretch, name).toBeLessThan(1.5);
        expect(pull.join - 0.6, name).toBeGreaterThan(-0.01);
        expect(pull.release + 0.7, name).toBeLessThan(c.beats + 0.01);
      }
      for (const [beat, at] of [[0, from], [c.beats, d.after]] as const) c.uses.forEach((uses, i) => {
        const now = Object.assign({}, ...uses.filter((u) => beat > u.from && beat < u.to).map((u) => u.dials(beat, 0))) as Record<string, number>;
        const stand = need(standingHands(s, at)[i]);
        for (const key of new Set([...Object.keys(now), ...Object.keys(stand)])) {
          // Down is an arm that's hardly raised, whatever else its dials say.
          if (key in stand) expect(Math.abs(need(now[key]) - need(stand[key])), `${name}, dancer ${String(i)}, ${key} at ${String(beat)}`).toBeLessThan(0.5);
          else if (key.endsWith(".raise")) expect(Math.abs(need(now[key])), `${name}, dancer ${String(i)} at ${String(beat)}`).toBeLessThan(3);
        }
      });
      for (const { from } of c.stars) expect(from + STAR).toBeLessThan(c.beats);
    }
  });

  it("dances Heads Square Thru 4, Allemande Left, Grand, Promenade, and that's everybody home", () => {
    for (const s of sets) {
      const steps = run(s, ...FULL);
      const last = need(steps.at(-1));
      expect(isHome(last.d.after)).toBe(true);
      for (let i = 0; i < 8; i++) { const [p, q] = [last.c.spot(i, last.c.beats), homeOf(s, i)]; expect(Math.hypot(p.x - q.x, p.z - q.z)).toBeLessThan(1e-6); }
      // Near CALLERLAB's 10, 8 and 10; and 8 round to home, with two more to get together.
      expect(steps.map(({ c }) => c.beats)).toEqual([10, 8, 10, 10]);
    }
  });

  it("turns an allemande with the corner on the left", () => {
    for (const s of sets) {
      const c = need(run(s, ...FULL.slice(0, 2))[1]).c;
      for (const [beau, corner] of [[0, 7], [2, 1], [4, 3], [6, 5]] as const) for (let beat = 1.5; beat < 6.3; beat += 0.25) for (const [me, you] of [[beau, corner], [corner, beau]] as const) {
        const [p, q] = [c.spot(me, beat), c.spot(you, beat)];
        expect(((q.x - p.x) * Math.cos(p.yaw) - (q.z - p.z) * Math.sin(p.yaw)) / Math.hypot(q.x - p.x, q.z - p.z)).toBeGreaterThan(0.99);
      }
    }
  });

  it("promenades him on the inside, side by side", () => {
    for (const s of sets) {
      const c = need(run(s, ...FULL)[3]).c;
      for (const b of [0, 2, 4, 6]) for (let beat = 2; beat < c.beats - 2.6; beat += 0.25) {
        const [p, q] = [c.spot(b, beat), c.spot(b + 1, beat)];
        expect(Math.hypot(p.x, p.z)).toBeLessThan(Math.hypot(q.x, q.z));
        expect(Math.cos(p.yaw - q.yaw)).toBeCloseTo(1, 6);
      }
    }
  });

  const WAVES: readonly SquareCall[] = [{ call: "square-thru", who: "heads" }, { call: "swing-thru", who: "all" }, { call: "run", who: "boys" }, { call: "bend-the-line", who: "all" }, { call: "touch-a-quarter", who: "all" }, { call: "run", who: "girls" }];
  const lots = Array.from({ length: 16 }, (_, i) => squareOf([0, 1, 2, 3].flatMap((c) => samplePair(9500 + 4 * i + c).shapes)));
  const turnedBy = (c: Called, d: number) => { let by = 0; for (let b = 0; b < c.beats; b += 0.05) { const t = c.spot(d, b + 0.05).yaw - c.spot(d, b).yaw; by += Math.atan2(Math.sin(t), Math.cos(t)); } return Math.round((by * 180) / Math.PI) + 0; };

  it("has room for whoever they are in every way in and out of a wave", () => {
    for (const s of lots) for (const steps of [run(s, ...WAVES), run(s, ...WAVES.slice(0, 3), { call: "wheel-and-deal", who: "all" }), run(s, ...WAVES.slice(0, 1), { call: "touch-a-quarter", who: "all" }, { call: "swing-thru", who: "all" }, { call: "trade", who: "centers" })])
      for (const { c, name } of steps) {
        expect(c.short, name).toBeLessThan(0.01);
        // Near enough where they'd be anyway: nobody's sent running to make room.
        expect(c.open, name).toBeLessThan(0.8);
      }
  });

  it("swings by the right to the right, then the centers by the left to the left", () => {
    for (const s of lots) {
      const { c } = need(run(s, ...WAVES)[1]);
      // Half and half again for the two in the middle after the first turn; the ends turn once.
      const turns = [0, 1, 2, 3, 4, 5, 6, 7].map((d) => turnedBy(c, d)).sort((a, b) => a - b);
      expect(turns).toEqual([-180, -180, -180, -180, 0, 0, 0, 0]);
      expect(c.beats).toBe(8);
      // Right hands first, from the step to the wave, and left only for the centers.
      expect(c.uses.map((u) => u[0]?.side)).toEqual([1, 1, 1, 1, 1, 1, 1, 1]);
      // They take left hands to turn, and keep them for the wave; the right they gave first is given again to a new end.
      expect(c.uses.filter((u) => u.some((x) => x.side === 0 && x.from > 3 && x.from < 6 && x.to === Infinity))).toHaveLength(4);
      expect(c.uses.every((u) => u.some((x) => x.side === 1 && x.to === Infinity))).toBe(true);
    }
  });

  it("runs him round in front of himself while she steps across, facing the way she was", () => {
    for (const s of lots) {
      const { c } = need(run(s, ...WAVES)[2]);
      for (const b of [0, 2, 4, 6]) {
        expect(Math.abs(turnedBy(c, b))).toBe(180);
        const [p, m] = [c.spot(b, 0), c.spot(b, c.beats / 2)];
        expect((m.x - p.x) * Math.sin(p.yaw) + (m.z - p.z) * Math.cos(p.yaw)).toBeGreaterThan(0.2);
        expect(turnedBy(c, b + 1)).toBe(0);
      }
    }
  });

  it("keeps couples side by side, inside hands joined, as they bend a line and wheel out of one", () => {
    for (const s of lots) for (const [steps, turn] of [[run(s, ...WAVES.slice(0, 4)), 90], [run(s, ...WAVES.slice(0, 3), { call: "wheel-and-deal", who: "all" }), 180]] as const) {
      const { c, d } = need(steps[3]);
      for (const [a, b] of need(d.steps[0]).pairs.map((p) => p.map((k) => ["1b", "1g", "2b", "2g", "3b", "3g", "4b", "4g"].indexOf(k)))) {
        const [i, j] = [need(a), need(b)];
        expect(Math.abs(turnedBy(c, i))).toBe(turn);
        for (let beat = 0; beat <= c.beats; beat += 0.25) {
          const [p, q] = [c.spot(i, beat), c.spot(j, beat)];
          expect(Math.cos(p.yaw - q.yaw)).toBeCloseTo(1, 6);
          expect(Math.abs((q.x - p.x) * Math.sin(p.yaw) + (q.z - p.z) * Math.cos(p.yaw))).toBeLessThan(0.01);
        }
        expect([c.uses[i]?.[0]?.side, c.uses[j]?.[0]?.side].sort()).toEqual([0, 1]);
      }
    }
  });

  it("never lets go of a hand it still wants, and doesn't snap one from place to place", () => {
    // Gathered, and expected once: one at a time is slow enough to time out in CI.
    const snaps: string[] = [];
    for (const s of lots) for (const steps of [run(s, ...WAVES.slice(0, 2), { call: "swing-thru", who: "all" }, { call: "trade", who: "centers" }, { call: "run", who: "boys" }, { call: "bend-the-line", who: "all" }), run(s, ...WAVES)]) for (const { c, d, name } of steps) {
      if (!d.steps.every((x) => ["step-to-wave", "touch", "wave-turn", "run", "bend", "wheel"].includes(x.figure))) continue;
      c.uses.forEach((uses, i) => { for (const side of [0, 1] as const) {
        const body = bodyOf(need(s.shapes[i]));
        const arm = (b: number) => armPoints(body, side, fromDials(Object.assign({}, ...uses.filter((u) => b > u.from && b < u.to).map((u) => u.dials(b, 0))) as Record<string, number>, 0, body).arms[side]);
        let p = arm(0);
        for (let beat = 0; beat < c.beats; beat += 0.05) {
          const q = arm(beat + 0.05);
          for (const part of ["e", "h"] as const) {
            const by = Math.hypot(p[part][0] - q[part][0], p[part][1] - q[part][1], p[part][2] - q[part][2]);
            if (!(by < 0.16)) snaps.push(`${name}, dancer ${String(i)}'s ${side === 0 ? "left" : "right"} ${part} at ${beat.toFixed(2)}: ${by.toFixed(2)}`);
          }
          p = q;
        }
      } });
    }
    expect(snaps).toEqual([]);
    // Trading in the middle, they never let go of each other.
    const { c, d } = need(run(need(lots[0]), ...WAVES.slice(0, 2), { call: "trade", who: "centers" })[2]);
    const middle = need(d.steps[0]).pairs.flat().map((k) => ["1b", "1g", "2b", "2g", "3b", "3g", "4b", "4g"].indexOf(k));
    for (const i of middle) expect(need(c.uses[i]).some((u) => u.side === 0 && u.from === -Infinity && u.to === Infinity)).toBe(true);
  });

  const A = (call: SquareCall["call"]): SquareCall => ({ call, who: "all" });
  const C = (call: SquareCall["call"]): SquareCall => ({ call, who: "centers" });
  const STAR_IN: SquareCall = { call: "star-thru", who: "heads" };
  /** Every way in, through and out of a tag. */
  const TAGGED: readonly (readonly SquareCall[])[] = [
    [STAR_IN, C("ocean-wave"), A("extend"), A("extend"), A("extend")],
    [STAR_IN, A("extend"), C("swing-thru"), C("trade"), A("double-pass-thru")],
    [STAR_IN, C("swing-thru"), A("extend")],
    [STAR_IN, A("double-pass-thru")],
    [STAR_IN, { ...C("square-thru"), count: 4 }],
    [{ call: "square-thru", who: "heads", count: 4 }, A("pass-thru"), C("swing-thru"), A("extend")],
  ];
  it("goes forward through a tag from end to end, with room for everybody and no jumps", () => {
    const wrong: string[] = [];
    for (const s of lots) for (const calls of TAGGED) for (const { c, d, from, name } of run(s, ...calls).slice(1)) {
      if (c.short > 0.01 || c.open > 0.8) wrong.push(`${name}: ${c.short.toFixed(2)} short, ${c.open.toFixed(2)} open`);
      const forward = d.call.call === "extend" || d.call.call === "double-pass-thru";
      for (let i = 0; i < 8; i++) for (let beat = 0; beat < c.beats; beat += 0.1) {
        const [p, q] = [c.spot(i, beat), c.spot(i, beat + 0.1)];
        if (Math.hypot(p.x - q.x, p.z - q.z) > 0.22) wrong.push(`${name}: dancer ${String(i)} runs at ${beat.toFixed(1)}`);
        if (forward && (q.x - p.x) * Math.sin(p.yaw) + (q.z - p.z) * Math.cos(p.yaw) < -0.03) wrong.push(`${name}: dancer ${String(i)} backs up at ${beat.toFixed(1)}`);
      }
      expect(formationOf(from)).not.toBeNull();
    }
    expect(wrong).toEqual([]);
    expect(run(need(lots[0]), ...need(TAGGED[0])).map(({ d }) => d.formation)).toEqual(["double-pass-thru", "rh-quarter-tag", "rh-parallel-waves", "rh-three-quarter-tag", "completed-double-pass-thru"]);
  });

  it("holds hands along the wave in a tag, and nowhere else, and takes them without a jump", () => {
    const wrong: string[] = [];
    for (const s of lots) for (const calls of TAGGED.slice(0, 3)) for (const { c, d, name } of run(s, ...calls).slice(1)) {
      if (d.formation.endsWith("quarter-tag")) {
        const hands = joinedIn(s, d.after);
        expect(hands, name).toHaveLength(3);
        expect(hands.every(({ up }) => up), name).toBe(true);
      }
      c.uses.forEach((uses, i) => { for (const side of [0, 1] as const) {
        const body = bodyOf(need(s.shapes[i]));
        const arm = (b: number) => armPoints(body, side, fromDials(Object.assign({}, ...uses.filter((u) => b > u.from && b < u.to).map((u) => u.dials(b, 0))) as Record<string, number>, 0, body).arms[side]);
        let p = arm(0);
        for (let beat = 0; beat < c.beats; beat += 0.05) {
          const q = arm(beat + 0.05);
          for (const part of ["e", "h"] as const) { const by = Math.hypot(p[part][0] - q[part][0], p[part][1] - q[part][1], p[part][2] - q[part][2]); if (!(by < 0.16)) wrong.push(`${name}, dancer ${String(i)}'s ${side === 0 ? "left" : "right"} ${part} at ${beat.toFixed(2)}: ${by.toFixed(2)}`); }
          p = q;
        }
      } });
    }
    expect(wrong).toEqual([]);
  });

  const W = (who: SquareCall["who"], call: SquareCall["call"], count?: 1 | 2 | 3 | 4): SquareCall => ({ call, who, ...(count === undefined ? {} : { count }) });
  const EIGHT_CHAIN = W("heads", "square-thru", 4);
  /** Each of the calls from couples, last in its line. */
  const COUPLES: readonly (readonly SquareCall[])[] = [
    [STAR_IN, A("zoom")], [EIGHT_CHAIN, A("veer-left"), A("couples-trade")], [EIGHT_CHAIN, A("veer-left"), A("ferris-wheel")], [EIGHT_CHAIN, A("veer-left"), A("veer-right")],
    [EIGHT_CHAIN, A("veer-right"), A("couples-trade")], [EIGHT_CHAIN, A("pass-thru"), A("trade-by")], [EIGHT_CHAIN, A("pass-to-the-center")], [EIGHT_CHAIN, A("slide-thru"), A("pass-the-ocean")],
    [EIGHT_CHAIN, A("left-swing-thru"), A("u-turn-back")], [EIGHT_CHAIN, W("all", "left-square-thru", 3)], [W("heads", "lead-right")], [W("heads", "lead-left")], [W("sides", "lead-right")],
    [W("heads", "slide-thru")], [W("heads", "pass-the-ocean"), A("extend")], [A("half-sashay")], [EIGHT_CHAIN, A("rollaway")], [W("heads", "u-turn-back")],
  ];
  const AROUND = (count: 1 | 2, into?: "middle"): SquareCall => ({ call: "separate", who: "heads", count, ...(into === undefined ? {} : { into }) });
  /** And the ones that turn as a couple, or go round the outside. */
  const TURNING: readonly (readonly SquareCall[])[] = [
    [W("heads", "ladies-chain")], [W("girls", "ladies-chain")], [EIGHT_CHAIN, A("ladies-chain")], [W("heads", "flutterwheel"), { call: "sweep-a-quarter", who: "heads", way: "left" }], [W("sides", "reverse-flutterwheel")],
    [W("heads", "lead-right"), A("circle-to-a-line"), A("flutterwheel")], [W("heads", "pass-thru"), AROUND(1)], [W("heads", "pass-thru"), AROUND(2)], [W("heads", "pass-thru"), AROUND(1, "middle")], [W("heads", "pass-thru"), AROUND(2, "middle")],
    [W("heads", "pass-thru"), W("heads", "cloverleaf")], [W("heads", "pass-thru"), W("heads", "courtesy-turn")], [W("heads", "pass-thru"), W("heads", "reverse-wheel-around")], [STAR_IN, A("double-pass-thru"), A("cloverleaf")],
    [STAR_IN, A("double-pass-thru"), { call: "first-couple-go-left", who: "all", way: "left" }], [EIGHT_CHAIN, C("split-two"), W("outsides", "separate", 1)], [EIGHT_CHAIN, A("swing-thru"), W("boys", "run"), A("chain-down-the-line")],
  ];
  const WAVE = [EIGHT_CHAIN, A("ocean-wave")] as const;
  /** From waves, lines and columns: in and out of one line of eight, and round to face back. */
  const LINED: readonly (readonly SquareCall[])[] = [
    [...WAVE, A("single-hinge"), A("scoot-back")], [EIGHT_CHAIN, A("star-thru"), A("touch-a-quarter"), A("single-hinge"), A("single-hinge")], [...WAVE, A("spin-the-top"), A("pass-thru"), A("cast-off-three-quarters")],
    [...WAVE, A("swing-thru"), A("spin-the-top"), A("right-and-left-thru")], [...WAVE, A("swing-thru"), A("swing-thru"), A("recycle")], [EIGHT_CHAIN, A("veer-left"), A("couples-hinge"), A("couples-hinge")], [...WAVE, A("cast-off-three-quarters")],
    [...WAVE, W("outsides", "fold")], [...WAVE, C("fold")], [...WAVE, C("cross-fold")], [...WAVE, W("outsides", "cross-fold")], [...WAVE, C("cross-run")], [EIGHT_CHAIN, A("left-swing-thru"), C("scoot-back")], [STAR_IN, A("double-pass-thru"), A("centers-in"), W("outsides", "cross-fold")],
    ...(["quarter-tag", "half-tag", "three-quarter-tag", "tag-the-line"] as const).map((call) => [EIGHT_CHAIN, A("veer-left"), A(call)]),
    ...(["in", "out", "left", "right"] as const).map((face): readonly SquareCall[] => [EIGHT_CHAIN, A("veer-left"), { call: "tag-the-line", who: "all", face }]),
    ...(["half-tag", "tag-the-line"] as const).map((call) => [EIGHT_CHAIN, A("veer-left"), { call: "tag-the-line" as const, who: "all" as const, face: "out" as const }, A(call)]),
    [EIGHT_CHAIN, A("left-swing-thru"), A("quarter-tag")],
    [A("alamo-style"), A("balance"), A("swing-thru"), A("left-swing-thru"), A("allemande-left")], [A("alamo-style"), A("allemande-right")],
    [A("allemande-left"), A("touch-a-quarter"), A("swing-thru"), A("allemande-left")], [A("allemande-left"), A("touch-a-quarter"), A("allemande-right"), A("alamo-style")],
    [EIGHT_CHAIN, A("alamo-style")], [EIGHT_CHAIN, A("ocean-wave"), A("balance")], [EIGHT_CHAIN, A("slide-thru"), A("ocean-wave"), A("balance")],
    [W("heads", "square-thru", 2), A("ocean-wave"), C("cross-run"), A("alamo-style")], [W("all", "circle-left", 2), A("alamo-style")],
    [W("heads", "square-thru", 2), A("square-thru"), A("alamo-style")], [W("heads", "pass-thru"), W("sides", "star-thru"), A("alamo-style")],
    ...([1, 2, 3, 4] as const).flatMap((n) => [[W("heads", "wrong-way-promenade", n)], [W("sides", "wrong-way-promenade", n)]]), [A("wrong-way-promenade")], [A("single-file-promenade")], [W("all", "circle-left", 1), A("single-file-promenade")], [W("boys", "single-file-promenade")], [W("girls", "single-file-promenade")],
    ...([2, 3, 4] as const).flatMap((n) => [[W("boys", "left-hand-star", n), W("boys", "star-promenade")], [W("girls", "right-hand-star", n), W("girls", "star-promenade")]]), [W("heads", "lead-right"), A("veer-right"), A("promenade")],
    [W("sides", "grand-square"), W("heads", "grand-square")], [A("swing")], [{ call: "swing", who: "all", with: "corner" }, A("promenade")], [W("all", "circle-left", 1), { call: "swing", who: "all", with: "corner" }], [A("allemande-left"), A("swing")], [A("allemande-left"), A("allemande-right"), A("swing")], [W("all", "circle-left", 2), A("swing")],
    [A("allemande-left"), A("weave-the-ring"), A("promenade")], [A("allemande-left"), A("allemande-right"), A("wrong-way-grand")], [EIGHT_CHAIN, A("allemande-left"), A("weave-the-ring")],
    ...([2, 3, 4] as const).map((count) => [EIGHT_CHAIN, A("ocean-wave"), { call: "arm-turn" as const, who: "all" as const, way: "right" as const, count }]), [EIGHT_CHAIN, A("ocean-wave"), { call: "arm-turn", who: "centers", way: "left", count: 4 }], [EIGHT_CHAIN, A("left-swing-thru"), { call: "arm-turn", who: "all", way: "left", count: 4 }],
    ...(["left", "right"] as const).map((way) => [A("alamo-style"), { call: "arm-turn" as const, who: "all" as const, way, count: 2 as const }]), [W("all", "circle-left", 2), W("girls", "ladies-in-men-sashay"), W("boys", "ladies-in-men-sashay")], [W("all", "circle-right", 2), { call: "ladies-in-men-sashay", who: "girls", way: "right" }],
    [EIGHT_CHAIN, A("ocean-wave"), W("outsides", "trade")], [EIGHT_CHAIN, A("ocean-wave"), W("girls", "trade")], [EIGHT_CHAIN, A("slide-thru"), W("boys", "trade")], [EIGHT_CHAIN, A("slide-thru"), W("girls", "trade")], [EIGHT_CHAIN, A("slide-thru"), A("cast-off-three-quarters")],
    [EIGHT_CHAIN, A("slide-thru"), A("ocean-wave"), W("outsides", "trade")], [EIGHT_CHAIN, A("slide-thru"), A("ocean-wave"), W("centers", "run")], [W("heads", "square-thru", 2), A("swing-thru"), W("boys", "run"), W("outsides", "cross-run")],
    ...(["heads", "sides"] as const).map((who) => [W(who, "touch-a-quarter"), W("boys", "run")]), [W("heads", "touch-a-quarter"), W("girls", "run")], [W("heads", "touch-a-quarter"), C("circulate"), C("circulate")], [W("heads", "touch-a-quarter"), C("scoot-back"), C("trade")],
    [EIGHT_CHAIN, A("centers-in"), A("cast-off-three-quarters"), A("cast-off-three-quarters")], [EIGHT_CHAIN, A("centers-in"), C("run")], [EIGHT_CHAIN, A("centers-in"), W("outsides", "run"), C("cross-run")], [W("heads", "pass-the-ocean"), A("scoot-back")], [EIGHT_CHAIN, A("touch-a-quarter"), A("scoot-back")],
    ...(["heads", "sides"] as const).map((who) => [W(who, "pass-the-ocean"), C("recycle")]), [W("heads", "pass-the-ocean"), C("left-swing-thru"), W("girls", "trade"), W("boys", "trade")], [EIGHT_CHAIN, A("slide-thru"), A("touch-a-quarter"), C("trade"), W("outsides", "trade"), { call: "arm-turn", who: "all", way: "right", count: 2 }],
    ...(["ocean-wave", "touch-a-quarter", "dosado"] as const).map((call) => [EIGHT_CHAIN, { call, who: "all" as const, way: "left" as const }]), [EIGHT_CHAIN, A("slide-thru"), { call: "ocean-wave", who: "all", way: "left" }], [EIGHT_CHAIN, A("slide-thru"), { call: "touch-a-quarter", who: "all", way: "left" }],
    [{ call: "touch-a-quarter", who: "heads", way: "left" }, C("scoot-back"), W("boys", "run")], [EIGHT_CHAIN, A("dosado-to-a-wave"), A("dosado-to-a-wave")], [EIGHT_CHAIN, A("slide-thru"), A("dosado-to-a-wave")],
    ...([2, 3, 4] as const).flatMap((n) => [[EIGHT_CHAIN, W("all", "circle-left", n)], [W("heads", "circle-right", n)]]), [EIGHT_CHAIN, A("swing")], [EIGHT_CHAIN, A("courtesy-turn")], [A("allemande-left"), A("courtesy-turn")],
    ...([["right", "partner"], ["left", "corner"], ["right", "corner"]] as const).map(([way, whom]) => [{ call: "arm-turn" as const, who: "all" as const, way, with: whom }]),
    [W("all", "circle-left", 2), A("rollaway")], [W("all", "circle-left", 2), A("half-sashay"), A("rollaway")], [W("heads", "pass-the-ocean"), { call: "arm-turn", who: "centers", way: "right", count: 4 }],
    [W("heads", "separate", 1)], [W("sides", "separate", 2)], [EIGHT_CHAIN, A("ocean-wave"), A("dosado")], [EIGHT_CHAIN, A("ocean-wave"), A("box-the-gnat")], [EIGHT_CHAIN, A("ocean-wave"), W("all", "square-thru", 3)], [EIGHT_CHAIN, A("ocean-wave"), A("slide-thru")],
    [EIGHT_CHAIN, A("slide-thru"), A("swing-thru")], [EIGHT_CHAIN, A("slide-thru"), A("spin-the-top")], [EIGHT_CHAIN, A("left-swing-thru"), A("swing-thru")], [EIGHT_CHAIN, A("left-swing-thru"), A("spin-the-top")], [EIGHT_CHAIN, A("ocean-wave"), C("run")], [EIGHT_CHAIN, A("ocean-wave"), W("outsides", "run")],
    [EIGHT_CHAIN, A("slide-thru"), A("half-sashay"), W("all", "square-thru", 4)], [EIGHT_CHAIN, A("slide-thru"), A("bend-the-line")], [EIGHT_CHAIN, A("slide-thru"), A("tag-the-line")],
    ...([1, 2, 3, 4] as const).flatMap((n) => [[W("heads", "promenade", n)], [W("sides", "promenade", n)], [W("all", "circle-left", 1), W("heads", "promenade", n)]]), [A("promenade")],
    [A("forward-and-back"), W("heads", "forward-and-back"), W("sides", "forward-and-back")], [W("all", "circle-left", 1), A("forward-and-back")], [W("all", "circle-left", 1), W("heads", "forward-and-back")], [EIGHT_CHAIN, A("slide-thru"), A("forward-and-back")],
    ...(["right-hand-star", "left-hand-star"] as const).flatMap((star) => ([2, 3] as const).flatMap((n) => [
      [W("heads", star, n)], [W("boys", star, n)], [EIGHT_CHAIN, W("all", star, n)], [EIGHT_CHAIN, A("slide-thru"), W("all", star, n)], [STAR_IN, W("centers", star, n)],
    ])),
    [W("sides", "left-hand-star", 4)], [W("girls", "right-hand-star", 4)], [W("all", "circle-left", 1), W("heads", "right-hand-star", 4)], [W("all", "circle-left", 1), W("boys", "left-hand-star", 3)], [EIGHT_CHAIN, A("pass-thru"), W("centers", "left-hand-star", 3)],
    ...([1, 2, 3, 4] as const).map((n) => [W("all", "circle-left", n), W("all", "circle-right", n), A("allemande-left")]),
    [EIGHT_CHAIN, A("slide-thru"), W("all", "circle-left", 1)], [EIGHT_CHAIN, A("slide-thru"), W("all", "circle-right", 2)],
    ...(["pass-thru", "square-thru", "lead-right", "star-thru", "u-turn-back", "ladies-chain"] as const).map((call) => [W("all", "circle-left", 1), W("heads", call)]),
    [A("allemande-left"), A("allemande-right"), A("allemande-left"), A("right-and-left-grand")],
    [EIGHT_CHAIN, A("swing-thru"), C("trade"), C("circulate"), A("allemande-right"), A("allemande-left")],
    [W("heads", "square-thru", 2), A("box-the-gnat"), A("allemande-right"), A("allemande-left")], [W("heads", "square-thru", 2), A("ocean-wave"), C("cross-run"), A("allemande-left")],
    [EIGHT_CHAIN, A("single-circle-to-a-wave")], [EIGHT_CHAIN, A("pass-thru"), C("single-circle-to-a-wave")], [STAR_IN, C("single-circle-to-a-wave")],
    [EIGHT_CHAIN, A("slide-thru"), A("ocean-wave")], [EIGHT_CHAIN, A("slide-thru"), A("single-circle-to-a-wave")],
  ];
  it("has room for everybody in every call from couples, with nobody running and no hand jumping", { timeout: 120000 }, () => {
    const wrong: string[] = [];
    for (const s of lots.slice(0, 8)) for (const calls of [...COUPLES, ...TURNING, ...LINED]) for (const { c, d, name } of run(s, ...calls)) {
      // Room is counted with three centimeters to spare.
      if (c.short > (d.call.call === "ladies-chain" ? 0.06 : 0.02)) wrong.push(`${name}: ${c.short.toFixed(2)} short`);
      expect(c.beats % 1 === 0 || d.steps.some(({ figure }) => figure === "star-thru"), name).toBe(true);
      for (let i = 0; i < 8; i++) for (let beat = 0; beat < c.beats; beat += 0.1) { const [p, q] = [c.spot(i, beat), c.spot(i, beat + 0.1)]; if (Math.hypot(p.x - q.x, p.z - q.z) > (d.call.call === "ladies-chain" || d.call.call === "flutterwheel" || d.call.call === "circle-to-a-line" ? 0.5 : 0.35)) wrong.push(`${name}: dancer ${String(i)} runs at ${beat.toFixed(1)}`); }
      c.uses.forEach((uses, i) => { for (const side of [0, 1] as const) {
        const body = bodyOf(need(s.shapes[i]));
        const arm = (b: number) => armPoints(body, side, fromDials(Object.assign({}, ...uses.filter((u) => b > u.from && b < u.to).map((u) => u.dials(b, 0))) as Record<string, number>, 0, body).arms[side]).h;
        let p = arm(0);
        for (let beat = 0; beat < c.beats; beat += 0.05) { const q = arm(beat + 0.05); const by = Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); if (!(by < 0.2)) wrong.push(`${name}, dancer ${String(i)}'s hand at ${beat.toFixed(2)}: ${by.toFixed(2)}`); p = q; }
      } });
    }
    expect(wrong).toEqual([]);
  });

  it("brings each girl to the other boy in a Ladies Chain, and back to her own place in a Flutterwheel with the other boy", () => {
    for (const s of lots) {
      const chain = need(run(s, W("heads", "ladies-chain"))[0]);
      const at = (c: Called, d: number, beat: number) => c.spot(d, beat);
      const far = (p: { x: number; z: number }, q: { x: number; z: number }) => Math.hypot(p.x - q.x, p.z - q.z);
      for (const [boy, girl, other] of [[0, 1, 4], [4, 5, 0]] as const) {
        expect(far(at(chain.c, girl, chain.c.beats), at(chain.c, other, chain.c.beats))).toBeLessThan(1.4);
        expect(far(at(chain.c, boy, 0), at(chain.c, boy, chain.c.beats))).toBeLessThan(0.3);
      }
      const wheel = need(run(s, W("heads", "flutterwheel"))[0]);
      for (const [girl, other] of [[1, 4], [5, 0]] as const) {
        expect(turnedBy(wheel.c, girl)).toBe(-360);
        expect(far(at(wheel.c, girl, wheel.c.beats), at(wheel.c, other, wheel.c.beats))).toBeLessThan(1.4);
      }
    }
  });

  it("walks forward all the way round in a Cloverleaf or a Separate", () => {
    const wrong: string[] = [];
    for (const s of lots) for (const calls of TURNING) for (const { c, d, name } of run(s, ...calls)) {
      if (d.call.call !== "separate" && d.call.call !== "cloverleaf") continue;
      for (const key of need(d.steps[0]?.alone)) { const i = DANCERS.indexOf(key); for (let beat = 0; beat < c.beats; beat += 0.1) { const [p, q] = [c.spot(i, beat), c.spot(i, beat + 0.1)]; if ((q.x - p.x) * Math.sin(p.yaw) + (q.z - p.z) * Math.cos(p.yaw) < -0.02) wrong.push(`${name}: ${key} at ${beat.toFixed(1)}`); } }
    }
    expect(wrong).toEqual([]);
  });

  /** The last of these calls, with everybody who can't make the arch keeping hold (1) or letting go (0). */
  const drawnAs = (way: 0 | 1, s: SquareSet, ...calls: readonly SquareCall[]): Step => {
    const from = calls.slice(0, -1).reduce<Placements>((at, call) => need(dance(at, call)).after, SQUARED_SET);
    const d = need(dance(from, need(calls.at(-1))));
    toss(d, way);
    return one(s, from, d);
  };
  const UNDER: readonly (readonly SquareCall[])[] = [
    [W("heads", "box-the-gnat")], [EIGHT_CHAIN, A("box-the-gnat")], [EIGHT_CHAIN, A("dive-thru")], [A("california-twirl")], [STAR_IN, C("california-twirl")], [EIGHT_CHAIN, A("veer-left"), A("california-twirl")],
    [EIGHT_CHAIN, A("star-thru"), A("california-twirl")],
  ];
  const armOf = ({ s, c }: Step, i: number, side: 0 | 1, b: number) => {
    const body = wornBody(bodyOf(need(s.shapes[i])), c.grow(i, b));
    return { body, ...armPoints(body, side, fromDials(Object.assign({}, ...need(c.uses[i]).filter((u) => b > u.from && b < u.to).map((u) => u.dials(b, 0))) as Record<string, number>, 0, body).arms[side]) };
  };
  it("goes under an arm with room for everybody and no hand or elbow jumping, whether they keep hold or let go", { timeout: 60000 }, () => {
    const wrong: string[] = [];
    for (const way of [0, 1] as const) for (const s of lots.slice(0, 8)) for (const calls of UNDER) {
      const step = drawnAs(way, s, ...calls);
      const { c, name } = step;
      if (c.short > 0.02) wrong.push(`${name}: ${c.short.toFixed(2)} short`);
      for (let i = 0; i < 8; i++) {
        // Nobody's another height when it starts or when it's done.
        expect([c.grow(i, 0), c.grow(i, c.beats)].map((x) => Math.round(1000 * x) + 0)).toEqual([0, 0]);
        for (const side of [0, 1] as const) {
          let p = armOf(step, i, side, 0);
          for (let b = 0; b < c.beats; b += 0.05) {
            const q = armOf(step, i, side, b + 0.05);
            for (const part of ["e", "h"] as const) if (Math.hypot(p[part][0] - q[part][0], p[part][1] - q[part][1], p[part][2] - q[part][2]) > 0.27) wrong.push(`${name}, ${String(way)}, dancer ${String(i)}'s ${part} at ${b.toFixed(2)}`);
            p = q;
          }
        }
      }
    }
    expect(wrong).toEqual([]);
  });

  it("keeps hands together over her head when they keep hold, however far that is, and changes nobody when they let go", () => {
    let grown = 0;
    for (const s of lots) for (const [calls, his, hers] of [[need(UNDER[1]), 1, 1], [need(UNDER[3]), 1, 0]] as const) {
      const kept = drawnAs(1, s, ...calls);
      const { c, d } = kept;
      for (const pair of need(d.steps[0]).pairs) {
        const [him, her] = pair.map((k) => DANCERS.indexOf(k)).sort((x, y) => (x % 2) - (y % 2)) as [number, number];
        const beat = calls.length === 1 ? 2 : 2.65;
        const [m, w] = [armOf(kept, him, his, beat), armOf(kept, her, hers, beat)];
        const floor = (i: number, h: readonly number[]) => { const at = c.spot(i, beat); return [at.x + need(h[0]) * Math.cos(at.yaw) + need(h[2]) * Math.sin(at.yaw), need(h[1]) + armMetrics(need(s.shapes[i])).rigOriginY, at.z + need(h[2]) * Math.cos(at.yaw) - need(h[0]) * Math.sin(at.yaw)]; };
        const [p, q] = [floor(him, m.h), floor(her, w.h)];
        expect(Math.hypot(...[0, 1, 2].map((k) => need(p[k]) - need(q[k])))).toBeLessThan(0.02);
        expect(w.h[1]).toBeGreaterThan(w.body.head.c[1] + w.body.head.r);
        // He's only ever taller for it, and she shorter.
        expect(c.grow(him, beat)).toBeGreaterThanOrEqual(0);
        expect(c.grow(her, beat)).toBeLessThanOrEqual(0);
        if (c.grow(him, beat) > 0) grown++;
        expect([turnedBy(c, him), turnedBy(c, her)]).toEqual([-180, 180]);
      }
      const { c: let8 } = drawnAs(0, s, ...calls);
      for (let i = 0; i < 8; i++) expect(let8.grow(i, 2)).toBe(0);
    }
    expect(grown).toBeGreaterThan(20);
  });

  it("draws for each pair afresh, at about even odds", () => {
    let [kept, went] = [0, 0];
    for (let k = 0; k < 40; k++) { const d = need(dance(SQUARED_SET, A("california-twirl"))); toss(d, 0.013 + k / 41); const c = called(need(lots[0]), SQUARED_SET, d); if ([0, 1, 2, 3, 4, 5, 6, 7].some((i) => c.grow(i, 2) !== 0)) kept++; else went++; }
    expect(kept).toBeGreaterThan(5);
    expect(went).toBeGreaterThan(0);
  });

  it("stands eight shoulder to shoulder in a tidal wave, hands up all along it, and squares 3.8 m apart don't touch in one", () => {
    const tidal = [...WAVE, A("spin-the-top")].reduce<Placements>((at, call) => need(dance(at, call)).after, SQUARED_SET);
    for (const s of lots) {
      const spots = [0, 1, 2, 3, 4, 5, 6, 7].map((d) => standing(s, tidal, "rh-tidal-wave", d)).sort((a, b) => a.x + a.z - b.x - b.z);
      for (let i = 1; i < 8; i++) expect(Math.hypot(need(spots[i]).x - need(spots[i - 1]).x, need(spots[i]).z - need(spots[i - 1]).z)).toBeLessThan(2 * s.near + 1e-6);
      expect(joinedIn(s, tidal)).toHaveLength(7);
    }
    for (let k = 0; k < 6; k++) {
      const { floor } = newParty(2, 9000 + 40 * k, 3.8);
      const all = floor.sets.map((s, q) => s.shapes.map((shape, d) => { const p = standing(s, tidal, "rh-tidal-wave", d); return { x: p.x + need(floor.places[q]).x, z: p.z + need(floor.places[q]).z, shape }; }));
      for (const a of need(all[0])) for (const b of need(all[1])) expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(lateralClearance(rigidParts(a.shape), rigidParts(b.shape)));
    }
  });

  it("meets by the right in the middle of a Scoot Back, and everybody's back in a wave", () => {
    for (const s of lots) {
      const { c, d } = need(run(s, ...WAVE, A("single-hinge"), A("scoot-back")).at(-1));
      const ins = need(d.steps[0]).pairs.flat().map((k) => DANCERS.indexOf(k));
      for (let i = 0; i < 8; i++) expect(turnedBy(c, i)).toBe(-180);
      for (const i of ins) expect(need(c.uses[i]).some((u) => u.side === 1 && u.from < 3 && u.to > 3 && u.from > 0.5)).toBe(true);
    }
  });

  it("does two things at once: in a Trade By the ones facing out turn round while the others go straight by", () => {
    for (const s of lots) {
      const { c, d } = need(run(s, EIGHT_CHAIN, A("pass-thru"), A("trade-by"))[2]);
      expect(d.formation).toBe("eight-chain-thru");
      const out = need(d.steps[0]?.also).flatMap(({ pairs }) => pairs.flat()).map((k) => DANCERS.indexOf(k));
      for (let i = 0; i < 8; i++) expect(Math.abs(turnedBy(c, i)), String(i)).toBe(out.includes(i) ? 180 : 0);
    }
  });

  it("zooms whoever's in front all the way round to the back, by the outside, and rolls her across and not him", () => {
    for (const s of lots) {
      const zoom = need(run(s, STAR_IN, A("zoom"))[1]);
      for (const pair of need(zoom.d.steps[0]).pairs) {
        const [front, behind] = pair.map((k) => DANCERS.indexOf(k)) as [number, number];
        expect(Math.abs(turnedBy(zoom.c, front))).toBe(360);
        expect(turnedBy(zoom.c, behind)).toBe(0);
        const [p, m] = [zoom.c.spot(front, 0), zoom.c.spot(front, 2)];
        // Couples stand across x: further from the middle of the set is outside.
        const across = (v: typeof p) => Math.abs(v.x * Math.cos(p.yaw) - v.z * Math.sin(p.yaw));
        expect(across(m)).toBeGreaterThan(across(p) + 0.4);
      }
      for (const [call, her] of [["rollaway", 360], ["half-sashay", 0]] as const) {
        const { c } = need(run(s, A(call))[0]);
        for (const b of [0, 2, 4, 6]) {
          expect([Math.abs(turnedBy(c, b)), Math.abs(turnedBy(c, b + 1))]).toEqual([0, her]);
          const [p, him, girl] = [c.spot(b, 0), c.spot(b, 2), c.spot(b + 1, 2)];
          expect((girl.x - him.x) * Math.sin(p.yaw) + (girl.z - him.z) * Math.cos(p.yaw)).toBeGreaterThan(0.4);
        }
      }
    }
  });

  it("takes couples as one wherever they go, side by side with inside hands joined", () => {
    for (const s of lots) for (const calls of [[EIGHT_CHAIN, A("veer-left")], [EIGHT_CHAIN, A("veer-left"), A("couples-trade")], [EIGHT_CHAIN, A("veer-left"), A("ferris-wheel")], [W("heads", "lead-right")]]) {
      const { c, d, name } = need(run(s, ...calls).at(-1));
      const step = need(d.steps[0]);
      for (const pair of [...step.pairs, ...(step.also ?? []).flatMap(({ pairs }) => pairs)]) {
        const [a, b] = pair.map((k) => DANCERS.indexOf(k)) as [number, number];
        for (let beat = 0; beat <= c.beats; beat += 0.25) {
          const [p, q] = [c.spot(a, beat), c.spot(b, beat)];
          expect(Math.cos(p.yaw - q.yaw), name).toBeCloseTo(1, 6);
          expect(Math.abs((q.x - p.x) * Math.sin(p.yaw) + (q.z - p.z) * Math.cos(p.yaw)), `${name} at ${String(beat)}`).toBeLessThan(0.01);
        }
        for (const [who, side] of [[a, 1], [b, 0]] as const) expect(need(c.uses[who]).some((u) => u.side === side && u.from < c.beats / 2 && u.to > c.beats / 2), name).toBe(true);
      }
    }
  });

  it("promenades side by side round the outside, him on the inside, with the others in out of the way", () => {
    for (const s of lots) for (const n of [1, 2, 3, 4] as const) {
      const { c } = need(run(s, W("heads", "promenade", n))[0]);
      expect(c.beats).toBe(4 * n);
      for (let beat = 1.5; beat < c.beats - 1.5; beat += 0.25) for (const [him, her] of [[0, 1], [4, 5]] as const) {
        const [p, q, on] = [c.spot(him, beat), c.spot(her, beat), c.spot(him, beat + 0.25)];
        expect(Math.hypot(p.x, p.z)).toBeLessThan(Math.hypot(q.x, q.z));
        expect((on.x - p.x) * Math.sin(p.yaw) + (on.z - p.z) * Math.cos(p.yaw)).toBeGreaterThan(0.1);
        for (const k of [2, 3, 6, 7]) { const o = c.spot(k, beat); expect(Math.hypot(o.x, o.z)).toBeLessThan(Math.hypot(p.x, p.z)); }
      }
    }
  });

  it("walks forward round a star with that hand in the middle of it", () => {
    const wrong: string[] = [];
    for (const s of lots) for (const call of ["right-hand-star", "left-hand-star"] as const) for (const who of ["heads", "boys"] as const) {
      const { c, name } = need(run(s, W(who, call, 4))[0]);
      const four = who === "heads" ? [0, 1, 4, 5] : [0, 2, 4, 6];
      for (const i of four) for (let beat = 2; beat < 7; beat += 0.25) {
        const [p, q] = [c.spot(i, beat), c.spot(i, beat + 0.25)];
        const right = (p.x * Math.cos(p.yaw) - p.z * Math.sin(p.yaw)) / Math.hypot(p.x, p.z);
        if (right * (call === "right-hand-star" ? 1 : -1) < 0.9) wrong.push(`${name}: ${String(i)} at ${beat.toFixed(2)} hasn't the middle on that side`);
        if ((q.x - p.x) * Math.sin(p.yaw) + (q.z - p.z) * Math.cos(p.yaw) < 0.05) wrong.push(`${name}: ${String(i)} at ${beat.toFixed(2)} isn't walking on`);
      }
    }
    expect(wrong).toEqual([]);
  });

  it("circles hand in hand all the way round, facing the middle, at one steady walk", () => {
    for (const s of lots) for (const call of ["circle-left", "circle-right"] as const) {
      const [first, on] = run(s, W("all", call, 2), W("all", call, 4)).map(({ c }) => c);
      if (first === undefined || on === undefined) throw new Error("missing");
      expect([first.beats, on.beats]).toEqual([8, 16]);
      for (let i = 0; i < 8; i++) for (let beat = 2; beat < 14; beat += 0.5) {
        const [p, q] = [on.spot(i, beat), on.spot(i, beat + 0.5)];
        expect(Math.hypot(p.x, p.z)).toBeCloseTo(s.ring, 1);
        expect((-p.x * Math.sin(p.yaw) - p.z * Math.cos(p.yaw)) / Math.hypot(p.x, p.z)).toBeGreaterThan(0.999);
        // To the left, facing in, is to their own left.
        expect(((q.x - p.x) * Math.cos(p.yaw) - (q.z - p.z) * Math.sin(p.yaw)) * (call === "circle-left" ? 1 : -1)).toBeGreaterThan(0.1);
      }
      // Both hands, and going on round they never let go.
      on.uses.forEach((uses) => { for (const side of [0, 1] as const) expect(uses.some((u) => u.side === side && u.from === -Infinity && u.to === Infinity)).toBe(true); });
    }
  });

  it("tags a line in one walk, never backing up or stopping on the way, and passes right shoulders", () => {
    const wrong: string[] = [];
    for (const s of lots) for (const call of ["half-tag", "three-quarter-tag", "tag-the-line"] as const) {
      const { c, name } = need(run(s, EIGHT_CHAIN, A("veer-left"), A(call)).at(-1));
      for (let i = 0; i < 8; i++) for (let beat = 2; beat < c.beats - 0.6; beat += 0.1) {
        const [p, q] = [c.spot(i, beat), c.spot(i, beat + 0.1)];
        if ((q.x - p.x) * Math.sin(p.yaw) + (q.z - p.z) * Math.cos(p.yaw) < 0.005) wrong.push(`${name}: dancer ${String(i)} at ${beat.toFixed(1)}`);
      }
      for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) for (let beat = 2; beat < c.beats - 0.1; beat += 0.05) {
        if (Math.sign(c.spot(i, 0).x) !== Math.sign(c.spot(j, 0).x)) continue;
        const see = (b: number) => { const [p, q] = [c.spot(i, b), c.spot(j, b)]; return { ahead: (q.x - p.x) * Math.sin(p.yaw) + (q.z - p.z) * Math.cos(p.yaw), left: (q.x - p.x) * Math.cos(p.yaw) - (q.z - p.z) * Math.sin(p.yaw), facing: Math.cos(p.yaw - q.yaw) }; };
        const [now, then] = [see(beat), see(beat + 0.05)];
        // Level with somebody of their own line coming the other way. The other line's beside them, on the left.
        if (now.facing < -0.9 && now.ahead > 0 && then.ahead <= 0 && now.left > 0) wrong.push(`${name}: ${String(i)} and ${String(j)} left shoulders at ${beat.toFixed(1)}`);
      }
    }
    expect(wrong).toEqual([]);
  });

  it("passes everybody by the right shoulder in a Double Pass Thru, once each and nobody else", () => {
    for (const s of lots) {
      const { c } = need(run(s, STAR_IN, A("double-pass-thru"))[1]);
      const met = Array.from({ length: 8 }, () => 0);
      for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) {
        const [a, b] = [c.spot(i, 0), c.spot(j, 0)];
        const across = (p: typeof a, q: typeof a) => (q.x - p.x) * Math.cos(p.yaw) - (q.z - p.z) * Math.sin(p.yaw);
        const ahead = (beat: number) => { const [p, q] = [c.spot(i, beat), c.spot(j, beat)]; return (q.x - p.x) * Math.sin(p.yaw) + (q.z - p.z) * Math.cos(p.yaw); };
        if (Math.cos(a.yaw - b.yaw) > 0 || Math.abs(across(a, b)) > 0.4) continue;
        let beat = 0;
        while (beat < c.beats && ahead(beat) > 0) beat += 0.05;
        if (beat >= c.beats) continue;
        // Right shoulders is with them on the right.
        expect(across(c.spot(i, beat), c.spot(j, beat))).toBeLessThan(-0.3);
        met[i] = need(met[i]) + 1;
      }
      expect(met).toEqual([2, 2, 2, 2, 2, 2, 2, 2]);
    }
  });

  it("circulates: straight ahead or round the end, and couples hand in hand all the way", () => {
    for (const s of lots) {
      const steps = run(s, { call: "square-thru", who: "heads" }, { call: "swing-thru", who: "all" }, { call: "circulate", who: "all" }, { call: "run", who: "boys" }, { call: "circulate", who: "couples" }, { call: "circulate", who: "outsides" }, { call: "bend-the-line", who: "all" }, { call: "touch-a-quarter", who: "all" }, { call: "circulate", who: "all" });
      for (const { c, d, from, name } of steps.filter((x) => x.d.call.call === "circulate")) {
        expect(c.beats).toBe(4);
        expect(c.short, name).toBeLessThan(0.01);
        for (let i = 0; i < 8; i++) for (let beat = 0; beat < c.beats; beat += 0.1) {
          const [p, q] = [c.spot(i, beat), c.spot(i, beat + 0.1)];
          expect(Math.hypot(p.x - q.x, p.z - q.z), `${name}, dancer ${String(i)} at ${beat.toFixed(1)}`).toBeLessThan(0.4);
          // Forward all the way, never backing up or going sideways far.
          expect((q.x - p.x) * Math.sin(p.yaw) + (q.z - p.z) * Math.cos(p.yaw), `${name}, dancer ${String(i)} at ${beat.toFixed(1)}`).toBeGreaterThan(-0.02);
        }
        if (d.call.who === "couples") for (const j of joinedIn(s, from).filter((x) => !x.up)) expect(need(c.uses[j.pair[0]]).some((u) => u.from === -Infinity && u.to === Infinity), name).toBe(true);
      }
    }
    expect(saying({ call: "circulate", who: "outsides" })).toBe("Ends Circulate");
    expect(saying({ call: "circulate", who: "couples" })).toBe("Couples Circulate");
  });

  it("slides from the hand to the forearm for an Allemande out of a left-hand wave, without letting go", () => {
    const at = [W("heads", "square-thru", 2), A("ocean-wave"), C("cross-run")].reduce<Placements>((from, call) => need(dance(from, call)).after, SQUARED_SET);
    expect(formationOf(at)).toBe("lh-parallel-waves");
    for (const s of lots) {
      const { c, d } = one(s, at, need(dance(at, { call: "allemande-left", who: "all" })));
      expect(d.steps[0]?.figure).toBe("arm-turn");
      for (let i = 0; i < 8; i++) {
        const body = bodyOf(need(s.shapes[i]));
        const mine = need(c.uses[i]).filter((u) => u.side === 0);
        expect(mine).toHaveLength(1);
        const arm = (dials: Record<string, number>) => armPoints(body, 0, fromDials(dials, 0, body).arms[0]);
        const far = (p: readonly number[], q: readonly number[]) => Math.hypot(...[0, 1, 2].map((k) => need(p[k]) - need(q[k])));
        expect(far(arm(need(mine[0]).dials(0, 0)).h, arm({ ...need(standingHands(s, at)[i]) }).h)).toBeLessThan(0.001);
        for (let beat = 0; beat < 6; beat += 0.05) for (const part of ["e", "h"] as const) expect(far(arm(need(mine[0]).dials(beat, 0))[part], arm(need(mine[0]).dials(beat + 0.05, 0))[part]), `dancer ${String(i)}'s ${part} at ${beat.toFixed(2)}`).toBeLessThan(0.1);
      }
    }
  });

  it("turns a couple with their left hands together, or side by side when their arms won't go round him", () => {
    const starts: readonly (readonly SquareCall[])[] = [[], [{ call: "square-thru", who: "heads" }], [{ call: "square-thru", who: "heads" }, { call: "ocean-wave", who: "all" }]];
    let left = 0;
    for (const before of starts) for (const s of lots) {
      const { c, d } = need(run(s, ...before, { call: "right-and-left-thru", who: before.length === 0 ? "heads" : "all" }).at(-1));
      const turn = need(d.steps.find(({ figure }) => figure === "courtesy-turn"));
      const beat = c.beats - (d.steps.at(-1)?.figure === "back-out" ? 2 : 0) - 2;
      expect(c.short).toBeLessThan(0.01);
      for (const pair of turn.pairs) {
        const [him, her] = pair.map((k) => DANCERS.indexOf(k)).sort((x, y) => (x % 2) - (y % 2)) as [number, number];
        /** Where this hand is, on the floor's own measure. */
        const hand = (i: number, side: 0 | 1) => {
          const [shape, at] = [need(s.shapes[i]), c.spot(i, beat)];
          const use = need(need(c.uses[i]).find((u) => u.side === side && u.from < beat && u.to > beat));
          const { h } = armPoints(bodyOf(shape), side, fromDials(use.dials(beat, 0), 0, bodyOf(shape)).arms[side]);
          return [at.x + h[0] * Math.cos(at.yaw) + h[2] * Math.sin(at.yaw), h[1] + armMetrics(shape).rigOriginY, at.z + h[2] * Math.cos(at.yaw) - h[0] * Math.sin(at.yaw)] as const;
        };
        const lefts = need(c.uses[him]).some((u) => u.side === 0 && u.from < beat && u.to > beat);
        if (lefts) left++;
        const [p, q] = [hand(him, lefts ? 0 : 1), hand(her, 0)];
        expect(Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]), `${String(him)} and ${String(her)}`).toBeLessThan(0.15);
      }
    }
    expect(left).toBeGreaterThan(0);
  });

  it("stands a wave with every neighbour's hand, and nobody holding on anywhere else", () => {
    const s = need(lots[0]);
    const steps = run(s, ...WAVES);
    // Six hands in two waves of four, and six in two-faced lines, two of them Hands Up; none in facing lines; none facing couples.
    expect(steps.map(({ d }) => joinedIn(s, d.after).length)).toEqual([0, 6, 6, 0, 4, 0]);
    expect(steps.map(({ d }) => joinedIn(s, d.after).filter((j) => j.up).length)).toEqual([0, 6, 2, 0, 4, 0]);
    expect(joinedIn(s, SQUARED_SET)).toEqual([]);
  });

  it("says a call the way a caller does", () => {
    expect(FULL.map(saying)).toEqual(["Heads Square Thru 4", "Allemande Left", "Right and Left Grand", "Promenade Home"]);
    expect(saying({ call: "pass-thru", who: "centers" })).toBe("Centers Pass Thru");
    expect(WAVES.map(saying).slice(1)).toEqual(["Swing Thru", "Boys Run", "Bend the Line", "Touch a Quarter", "Girls Run"]);
  });

  it("dances a Grand from wherever there's no need of an Allemande, and keeps the right hands a wave has", () => {
    const G: SquareCall = { call: "right-and-left-grand", who: "all" };
    const A = (call: SquareCall["call"]): SquareCall => ({ call, who: "all" });
    const four: SquareCall = { call: "square-thru", who: "heads", count: 4 };
    const girls: SquareCall = { call: "run", who: "girls" };
    const starts: Readonly<Record<string, readonly SquareCall[]>> = {
      "rh-parallel-waves": [four, A("swing-thru"), { call: "trade", who: "centers" }, { call: "circulate", who: "centers" }],
      "trade-by": [four, A("star-thru"), A("touch-a-quarter"), girls, A("pass-thru")],
      "eight-chain-thru": [four, A("touch-a-quarter"), girls, A("touch-a-quarter"), A("circulate"), girls],
      "lines-facing-out": [{ ...four, count: 2 }, A("ocean-wave"), girls, { call: "circulate", who: "outsides" }, A("bend-the-line"), A("pass-thru")],
    };
    for (const [formation, calls] of Object.entries(starts)) for (const s of sets) {
      const { from, d, c, name } = need(run(s, ...calls, G).at(-1));
      expect(formationOf(from), name).toBe(formation);
      expect(isGrand(from), name).toBe(true);
      expect(c.short, name).toBeLessThan(0.001);
      expect(isHome(need(dance(d.after, { call: "promenade", who: "all" })).after), name).toBe(true);
      for (let i = 0; i < 8; i++) for (let beat = 0; beat < c.beats; beat += 0.1) {
        const [a, b] = [c.spot(i, beat), c.spot(i, beat + 0.1)];
        expect(Math.hypot(a.x - b.x, a.z - b.z), name).toBeLessThan(0.25);
        expect(Math.cos(a.yaw - b.yaw), name).toBeGreaterThan(Math.cos(Math.PI / 6));
      }
      const wave = formation === "rh-parallel-waves";
      // Four hands each, and the first of a wave's is the one they're standing with.
      expect(c.pulls, name).toHaveLength(wave ? 12 : 16);
      if (wave) for (const uses of c.uses) expect(uses.some(({ side, from: a, to }) => side === 1 && a === -Infinity && to > 1), name).toBe(true);
    }
  });

  it("dances the older calls with room for everybody, nobody jumping, and who's named said", { timeout: 60000 }, () => {
    const four: SquareCall = { call: "square-thru", who: "heads", count: 4 };
    const A = (call: SquareCall["call"], more: Partial<SquareCall> = {}): SquareCall => ({ call, who: "all", ...more });
    const wave = A("ocean-wave");
    const starts: readonly (readonly SquareCall[])[] = [
      [four, A("turn-thru")], [four, A("left-turn-thru")], [four, wave, A("turn-thru")], [{ call: "turn-thru", who: "heads" }], [four, A("eight-chain-thru")], [four, A("eight-chain-thru", { count: 4 })], [four, wave, A("spin-chain-thru")],
      [four, wave, A("walk-and-dodge")], [four, A("slide-thru"), { call: "walk-and-dodge", who: "boys" }], [four, A("dixie-style")], [four, A("slide-thru"), A("dixie-style")], [{ call: "dixie-style", who: "heads" }],
      [A("do-paso")], [A("walk-around-the-corner")], [A("walk-around-the-corner"), A("see-saw")], [A("walk-around-the-corner"), A("do-paso")],
      ...(["allemande-thar", "wrong-way-thar"] as const).flatMap((thar) => [[A(thar)], [A("walk-around-the-corner"), A(thar)], [four, A(thar)], ...(["slip-the-clutch", "shoot-the-star", "shoot-the-star-full-around"] as const).map((next) => [A(thar), A(next)])]), [A("allemande-thar"), A("allemande-left")], ...(["relay-the-deucey", "spin-chain-the-gears", "spin-chain-and-exchange-the-gears"] as const).flatMap((plus) => [[four, wave, A(plus)], [four, A(plus)]]), ...(["heads", "sides"] as const).map((who) => [{ call: "teacup-chain", who } as const]), ...(["allemande-thar", "wrong-way-thar"] as const).flatMap((thar) => [[A(thar), A("all-8-spin-the-top")], [A(thar), A("all-8-spin-the-top"), A("shoot-the-star")], [A(thar), A("all-8-spin-the-top"), A("slip-the-clutch")]]), [{ call: "pass-the-ocean", who: "heads" } as const, A("ping-pong-circulate")],
      ...(["acey-deucey", "explode-the-wave", "trade-the-wave", "fan-the-top"] as const).map((plus) => [four, wave, A(plus)]), [four, wave, A("explode-the-wave"), A("chase-right")], [four, wave, A("explode-and"), A("load-the-boat")], [four, A("veer-left"), A("crossfire")], ...(["diamond-circulate", "flip-the-diamond", "cut-the-diamond"] as const).map((plus) => [four, A("veer-left"), { call: "single-hinge", who: "girls" } as const, A(plus)]), [four, A("veer-left"), { call: "single-hinge", who: "girls" }], [four, A("slide-thru"), A("touch-a-quarter"), A("coordinate")],
      ...(["follow-your-neighbor", "linear-cycle", "peel-off", "peel-the-top"] as const).map((plus) => [four, wave, A(plus)]), [four, A("slide-thru"), A("grand-swing-thru"), A("linear-cycle")], [four, A("slide-thru"), A("touch-a-quarter"), A("triple-scoot")],
      ...(["track-2", "peel-off"] as const).map((plus) => [{ call: "star-thru", who: "heads" } as const, A("double-pass-thru"), A(plus)]), [{ call: "star-thru", who: "heads" }, A("peel-off")], [{ call: "star-thru", who: "heads" }, A("dixie-grand")], [four, wave, A("follow-your-neighbor"), A("and-spread")], [four, A("slide-thru"), A("pass-thru"), A("and-spread")], [four, A("veer-left"), A("ferris-wheel"), A("and-spread")],
    ];
    for (const calls of starts) for (const s of sets.slice(0, 3)) {
      const { c, name } = need(run(s, ...calls).at(-1));
      expect(c.short, name).toBeLessThan(0.06);
      for (let i = 0; i < 8; i++) for (let beat = 0; beat < c.beats; beat += 0.1) {
        const [a, b] = [c.spot(i, beat), c.spot(i, beat + 0.1)];
        expect(Math.hypot(a.x - b.x, a.z - b.z), name).toBeLessThan(0.33);
        expect(Math.cos(a.yaw - b.yaw), name).toBeGreaterThan(Math.cos(Math.PI / 6));
      }
    }
    expect(saying({ call: "walk-and-dodge", who: "girls" })).toBe("Girls Walk, Boys Dodge");
    expect(([8, 4] as const).map((count) => saying(A("eight-chain-thru", { count })))).toEqual(["Eight Chain Thru", "Eight Chain Four"]);
  });
});
