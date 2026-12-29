import * as fc from "fast-check";
import { beforeEach, describe, expect, it } from "vitest";
import { NEW_BENCH, reduceBench, STEPS, type Bench, type BenchAction } from "./bench";
import { coach } from "./bench-words";
import { asText, deleteSong, isSong, savedSongs, saveSong } from "./saved-songs";
import { chordsIn, NEW_SONG, TOP } from "./song";

const run = (from: Bench, ...all: readonly BenchAction[]): Bench => all.reduce(reduceBench, from);
const int = (max: number) => fc.integer({ min: 0, max });
const action: fc.Arbitrary<BenchAction> = fc.oneof(
  fc.constantFrom(...STEPS).map((step) => ({ type: "go", step }) as const),
  int(11).map((key) => ({ type: "key", key }) as const),
  fc.boolean().map((minor) => ({ type: "mode", minor }) as const),
  int(7).map((at) => ({ type: "stress", at }) as const),
  fc.boolean().map((fresh) => ({ type: "record", fresh }) as const),
  fc.record({ beat: fc.double({ min: -4, max: 20, noNaN: true }), long: fc.double({ min: 0, max: 20, noNaN: true }), step: int(TOP) }).map((note) => ({ type: "played", note }) as const),
  fc.constantFrom<BenchAction>({ type: "recorded" }, { type: "idea" }, { type: "remove" }, { type: "undo" }, { type: "pick", at: null }),
  int(20).map((at) => ({ type: "pick", at }) as const),
  fc.record({ up: fc.constantFrom(-1, 0, 1), later: fc.constantFrom(-0.5, 0, 0.5) }).map((n) => ({ type: "nudge", ...n }) as const),
  fc.record({ grid: fc.constantFrom<0 | 1 | 0.5 | 0.25>(0, 1, 0.5, 0.25), tight: fc.boolean(), fit: fc.boolean() }).map((to) => ({ type: "tidy", to }) as const),
  fc.double({ min: 0, max: 500, noNaN: true }).map((bpm) => ({ type: "bpm", bpm }) as const),
  fc.record({ at: int(3), slot: fc.constantFrom("tune", "home", "high", "band") }).map((s) => ({ type: "slot", ...s }) as const),
);

describe("the bench", () => {
  it("always has a tune that can be kept and opened again, with something to say about it, whatever's done", async () => {
    await fc.assert(fc.property(fc.array(action, { maxLength: 40 }), (all) => {
      const b = run(NEW_BENCH, ...all);
      expect(isSong(JSON.parse(JSON.stringify(b.song)))).toBe(true);
      for (const c of b.song.chords) expect(chordsIn(b.song.minor)).toContain(c);
      expect(b.song.beat.steps[0]).not.toBe("off");
      expect(coach(b)).not.toMatch(/undefined|NaN/);
    }));
  });
  it("undoes a change, and a whole recording at once", () => {
    const b = run(NEW_BENCH, { type: "idea" }, { type: "record", fresh: true }, { type: "played", note: { beat: 1, long: 1, step: 2 } }, { type: "played", note: { beat: 2, long: 1, step: 3 } }, { type: "recorded" });
    expect(b.song.melody).toHaveLength(2);
    expect(run(b, { type: "undo" }).song.melody).toEqual(run(NEW_BENCH, { type: "idea" }).song.melody);
  });
  it("takes a note just before the start as early, and leaves out the count and what's past the end", () => {
    const at = (beat: number) => run(NEW_BENCH, { type: "record", fresh: true }, { type: "played", note: { beat, long: 1, step: 0 } }).song.melody.map((n) => n.beat);
    expect([-2, -0.3, 0, 15.9, 16].map(at)).toEqual([[], [0], [0], [15.9], []]);
  });
  it("only listens while it's recording", () => {
    expect(run(NEW_BENCH, { type: "played", note: { beat: 1, long: 1, step: 0 } }).song.melody).toEqual([]);
  });
});

describe("a tune to send", () => {
  it("is all there to open again, with where it was and what's heard in each quarter", () => {
    const { song } = run(NEW_BENCH, { type: "idea" });
    const text: unknown = JSON.parse(asText("Second", song, 14.2));
    expect(text).toMatchObject({ tune: "Second", beat: 14.2, song });
    expect(text).toHaveProperty("heard.length", 4);
    expect(text).toHaveProperty("heard.1.slot", song.slots[1]);
    expect(JSON.parse(asText("", song, null))).toMatchObject({ tune: "no name", beat: null });
  });
});

describe("tunes kept on the device", () => {
  beforeEach(() => { localStorage.clear(); });
  it("come back as they were, one to a name, without anything that isn't one", () => {
    expect(saveSong("Porch", NEW_SONG)).toBe(true);
    saveSong("Porch", { ...NEW_SONG, key: 2 });
    saveSong("Other", NEW_SONG);
    expect(savedSongs().map((s) => [s.name, s.song.key])).toEqual([["Other", 7], ["Porch", 2]]);
    localStorage.setItem("square-dance-tunes", JSON.stringify([...savedSongs(), { name: "Bad", song: { ...NEW_SONG, chords: [6, 0, 0, 0] } }, 3]));
    expect(savedSongs()).toHaveLength(2);
    deleteSong("Porch");
    expect(savedSongs().map((s) => s.name)).toEqual(["Other"]);
  });
});
