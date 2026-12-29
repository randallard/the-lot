import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { TEMPO } from "../music/beat-clock";
import { isSong } from "../music/saved-songs";
import { NEW_SONG } from "../music/song";
import { FIRST, picked, readChoice, shelf, startsAt, stepOn } from "./floor-music";

const tunes = shelf([{ name: "Mine", song: { ...NEW_SONG, melody: [{ beat: 0, long: 1, step: 0 }] } }]);

describe("the shelf", () => {
  it("has yours first, then the house's and a few more, all different", () => {
    expect(tunes.map((t) => t.name)).toEqual(["Mine", "House tune", "Front porch", "Singalong", "Mountain", "Old ballad"]);
    expect(new Set(tunes.map((t) => t.id)).size).toBe(tunes.length);
    expect(tunes.filter((t) => t.yours).map((t) => t.name)).toEqual(["Mine"]);
  });
  it("has 64 beats in each, a tempo they can dance to, a melody, and a bar for every four beats", () => {
    for (const t of tunes) {
      expect(t.beats, t.name).toBe(64);
      expect(t.bars, t.name).toHaveLength(16);
      expect(t.bpm >= TEMPO.least && t.bpm <= TEMPO.most, t.name).toBe(true);
      expect(t.notes.some((n) => n.part === "melody"), t.name).toBe(true);
      expect(t.notes.every((n) => n.beat >= 0 && n.beat < t.beats), t.name).toBe(true);
      expect(t.bars[0] === "home" && t.bars.at(-1) === "home", t.name).toBe(true);
    }
    expect(isSong(NEW_SONG)).toBe(true);
  });
  it("plays the house tune when the one that was picked has gone", () => {
    expect(picked(tunes, { tune: "yours Mine" }).name).toBe("Mine");
    expect(picked(shelf([]), { tune: "yours Mine" }).name).toBe("House tune");
  });
  it("reads back what it kept, and makes sense of anything else", async () => {
    const kept = { tune: "ready Mountain", bpm: 130, rhythm: 0, melody: 1, key: "yours" as const };
    expect(readChoice(JSON.parse(JSON.stringify(kept)))).toEqual(kept);
    expect(readChoice(null)).toEqual(FIRST);
    await fc.assert(fc.property(fc.record({ tune: fc.anything(), bpm: fc.anything(), rhythm: fc.anything(), melody: fc.anything() }), (x) => {
      const c = readChoice(x);
      expect(c.bpm >= TEMPO.least && c.bpm <= TEMPO.most && c.rhythm >= 0 && c.rhythm <= 1 && c.melody >= 0 && c.melody <= 1).toBe(true);
    }));
  });
});

describe("dancing to it", () => {
  it("goes by the clock with no band, and by the band with one", () => {
    expect(stepOn(null, null, 0.1, 120)).toEqual({ by: 0.2, past: 0 });
    expect(stepOn(7.5, 7.25, 9, 120)).toEqual({ by: 0.25, past: null });
    expect(stepOn(8.25, 7.75, 9, 120)).toEqual({ by: 0.5, past: 0.25 });
    expect(stepOn(3, null, 0.1, 120)).toEqual({ by: 0, past: null });
  });
  it("waits for the beat after a call that ends between two", () => {
    expect(startsAt(null, 0.3, 0)).toBe(0.3);
    expect(startsAt(16.2, 0.2, 0.2)).toBe(0.2);
    expect(startsAt(16.4, 0.9, null)).toBeNull();
    // It ended at 15.5, and 16 has been since.
    expect(startsAt(16.2, 0.7, 0.2)).toBe(0.2);
  });
  it("starts every call on the band's beat, and never more than one beat late, whatever the frames", async () => {
    // As `Caller` does it: calls one after another, some ending on a half.
    await fc.assert(fc.property(fc.array(fc.double({ min: 0.004, max: 0.3, noNaN: true }), { minLength: 50, maxLength: 300 }), fc.array(fc.constantFrom(2, 3, 4, 6.5, 7.5, 10), { minLength: 1, maxLength: 20 }), fc.double({ min: 0, max: 5, noNaN: true }), (frames, calls, begin) => {
      const was: { beat: number | null } = { beat: null };
      const now = { heard: begin, dancing: false, at: 0, k: 0, free: begin };
      const start = (over: number) => {
        const from = now.heard - over;
        expect(Math.abs(from - Math.round(from))).toBeLessThanOrEqual(0.061);
        expect(from - now.free).toBeLessThanOrEqual(1.001);
        Object.assign(now, { dancing: true, at: over });
      };
      for (const f of frames) {
        now.heard += f * 2;
        const { by, past } = stepOn(now.heard, was.beat, f, 120);
        // They're free from when the band's first heard: a beat before that is nobody's to start on.
        if (was.beat === null) now.free = now.heard;
        was.beat = now.heard;
        if (now.dancing) {
          now.at += by;
          const over: number = now.at - (calls[now.k % calls.length] ?? 4);
          if (over < 0) continue;
          Object.assign(now, { dancing: false, k: now.k + 1, free: now.heard - over });
          const from = startsAt(now.heard, over, past);
          if (from !== null) start(from);
        } else if (past !== null) start(past);
      }
    }));
  });
});
