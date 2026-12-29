import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { keyToPlay, readChoice, shelf } from "../dance/floor-music";
import { keyName, NEW_SONG } from "../music/song";
import { noteIn } from "./pitch";
import { HIGH, keysFor, LOW, mostOn, settles, SILENT, sing, type Sung } from "./voice-key";

/** A voice, roughly: a note with nine more over it, the second louder than the first, as it is on a phone. */
const voice = (midi: number, rate: number, loud = 0.2): Float32Array => {
  const hz = 440 * 2 ** ((midi - 69) / 12);
  return Float32Array.from({ length: 4096 }, (_, i) => loud * [0.6, 1, 0.7, 0.5, 0.4, 0.3, 0.2, 0.15, 0.1, 0.05].reduce((sum, a, k) => sum + a * Math.sin((2 * Math.PI * hz * (k + 1) * i) / rate + k), 0));
};
const noise = (seed: number): Float32Array => { let r = seed; return Float32Array.from({ length: 4096 }, () => { r = (r * 1103515245 + 12345) % 2147483648; return 0.2 * (r / 1073741824 - 1); }); };
/** On each of these for this long, held. */
const on = (...notes: readonly (readonly [number, number])[]): Sung => notes.reduce((s, [note, seconds]) => { let t: Sung = { ...s, last: note }; for (let i = 0; i < seconds * 10; i++) t = sing(t, note, 0.1); return t; }, SILENT);

describe("noteIn", () => {
  it("finds the note a voice is on, in the right octave, whatever the phone's rate", async () => {
    await fc.assert(fc.property(fc.double({ min: 38, max: 70, noNaN: true }), fc.constantFrom(44_100, 48_000), (midi, rate) => {
      expect(Math.abs((noteIn(voice(midi, rate), rate) ?? 0) - midi)).toBeLessThan(0.2);
    }), { numRuns: 60 });
  });
  it("finds it with a bit of the room in it", () => {
    const room = noise(7);
    expect(noteIn(voice(50, 48_000).map((v, i) => v + 0.12 * (room[i] ?? 0)), 48_000)).toBeCloseTo(50, 0);
  });
  it("finds nothing in noise, or when it's quiet", () => {
    for (const seed of [1, 2, 3, 4, 5]) expect(noteIn(noise(seed), 48_000)).toBeNull();
    expect(noteIn(new Float32Array(4096), 48_000)).toBeNull();
    expect(noteIn(voice(50, 48_000, 0.001), 48_000)).toBeNull();
  });
});

describe("the key a voice sits in", () => {
  it("is the note it's nearly always on", () => {
    for (let note = LOW; note <= HIGH; note++) expect(keysFor(on([note, 5]))[0]?.key, keyName({ key: note % 12, minor: false })).toBe(note % 12);
  });
  it("is home, when it goes round home and the notes that go with it", () => {
    // D, with F sharp and A, and a touch of E.
    expect(keysFor(on([50, 5], [54, 2], [57, 2], [52, 1]))[0]?.key).toBe(2);
    // Nor does it offer B, where D would clash with the band's D sharp.
    expect(keysFor(on([50, 5], [54, 1], [57, 1])).slice(0, 3).map((k) => k.key)).not.toContain(11);
    // As much on the fifth as on home, with the third: still D, not A.
    expect(keysFor(on([50, 4], [54, 2], [57, 4]))[0]?.key).toBe(2);
  });
  it("moves up by as much as the voice does", async () => {
    await fc.assert(fc.property(fc.array(fc.tuple(fc.integer({ min: 40, max: 60 }), fc.integer({ min: 1, max: 9 })), { minLength: 1, maxLength: 6 }), fc.integer({ min: 0, max: 11 }), (notes, up) => {
      const [a, b] = [keysFor(on(...notes)), keysFor(on(...notes.map(([n, t]) => [n + up, t] as const)))];
      const fits = (all: typeof a, key: number) => all.find((k) => k.key === key)?.fits ?? -1;
      for (let key = 0; key < 12; key++) expect(fits(b, (key + up) % 12)).toBeCloseTo(fits(a, key), 6);
    }));
  });
  it("knows chanting from talking", () => {
    expect(settles(on([50, 6], [54, 2], [57, 1]))).toBe(true);
    expect(settles(on(...[43, 45, 47, 49, 51, 53, 55, 57].map((n) => [n, 1] as const)))).toBe(false);
    expect(mostOn(SILENT)).toBeNull();
  });
  it("counts a note that's held for more than one that's slid through, and only a voice's notes", async () => {
    const slid = [45, 47, 49, 51].reduce((s, n) => sing(s, n, 0.1), SILENT);
    expect(slid.on.reduce((a, b) => a + b, 0)).toBeLessThan(0.1);
    await fc.assert(fc.property(fc.array(fc.option(fc.double({ min: 0, max: 127, noNaN: true }))), (notes) => {
      const s = notes.reduce((t, n) => sing(t, n, 0.04), SILENT);
      expect(s.on).toHaveLength(HIGH - LOW + 1);
      expect(s.on.reduce((a, b) => a + b, 0)).toBeLessThanOrEqual(s.voiced + 1e-9);
      expect(s.voiced).toBeLessThanOrEqual(0.04 * notes.length + 1e-9);
      expect(keysFor(s)).toHaveLength(12);
    }));
  });
});

describe("playing in another key", () => {
  const saved = [{ name: "Mine", song: { ...NEW_SONG, melody: [{ beat: 0, long: 1, step: 0 }] } }];
  it("puts every tune in it, the same but for its notes, and leaves the drums", () => {
    const own = shelf(saved);
    for (let key = 0; key < 12; key++) for (const [i, t] of shelf(saved, key).entries()) {
      const was = own[i];
      expect(t.id).toBe(was?.id);
      expect(t.bars).toEqual(was?.bars);
      expect(t.key).toBe(`${keyName({ key, minor: t.key.endsWith("minor") })} ${t.key.endsWith("minor") ? "minor" : "major"}`);
      expect(t.notes.map((n) => [n.beat, n.part, n.pitch === undefined])).toEqual(was?.notes.map((n) => [n.beat, n.part, n.pitch === undefined]));
      // The last note of a tune that comes home is home.
      const bass = t.notes.find((n) => n.part === "bass" && n.beat === 0);
      expect((bass?.pitch ?? -1) % 12, `${t.name} in ${String(key)}`).toBe(key);
      for (const n of t.notes) if (n.pitch !== undefined) expect(n.pitch >= 31 && n.pitch <= 97, `${t.name} ${String(n.pitch)}`).toBe(true);
    }
    expect(shelf(saved, 7).find((t) => t.id === "house")?.notes).toEqual(own.find((t) => t.id === "house")?.notes);
  });
  it("remembers which, and makes sense of anything else", () => {
    for (const key of ["own", "yours", 0, 11] as const) expect(readChoice({ key }).key).toBe(key);
    for (const key of [12, -1, 2.5, "G", null]) expect(readChoice({ key }).key).toBe("own");
    expect([keyToPlay("own", 2), keyToPlay("yours", 2), keyToPlay("yours", null), keyToPlay(5, 2)]).toEqual([null, 2, null, 5]);
  });
});
