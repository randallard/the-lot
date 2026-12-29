import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { BARS, chimeOf, chordName, chordsIn, cleaned, idea, inChord, inMode, keyName, NEW_SONG, noteName, padsOf, PHRASE, phraseNotes, PROGRESSIONS, strumOf, TOP, WHOLE, wholeNotes, bassOf, type Song } from "./song";

const key = fc.integer({ min: 0, max: 11 });
const melody = fc.array(fc.record({ beat: fc.double({ min: 0, max: 15.99, noNaN: true }), long: fc.double({ min: 0.05, max: 6, noNaN: true }), step: fc.integer({ min: 0, max: TOP }) }), { maxLength: 24 });
const tidy = fc.record({ grid: fc.constantFrom<0 | 1 | 0.5 | 0.25>(0, 1, 0.5, 0.25), tight: fc.boolean(), fit: fc.boolean() });
const song: fc.Arbitrary<Song> = fc.record({ key, minor: fc.boolean(), melody, tidy, slots: fc.array(fc.constantFrom("tune", "home", "high", "band"), { minLength: 4, maxLength: 4 }) })
  .chain((s) => fc.array(fc.constantFrom(...chordsIn(s.minor)), { minLength: BARS, maxLength: BARS }).map((chords) => ({ ...NEW_SONG, ...s, chords })));

describe("keys and chords", () => {
  it("are spelled the way players know them", () => {
    const names = (k: number, minor: boolean) => chordsIn(minor).map((c) => chordName({ key: k, minor }, c));
    expect(names(7, false)).toEqual(["G", "Am", "Bm", "C", "D", "Em"]);
    expect(names(2, false)).toEqual(["D", "Em", "F♯m", "G", "A", "Bm"]);
    expect(names(9, true)).toEqual(["Am", "C", "Dm", "Em", "F", "G"]);
    expect(names(10, false)).toEqual(["B♭", "Cm", "Dm", "E♭", "F", "Gm"]);
  });
  it("use each letter once in every key, with no double sharps or flats", () => {
    for (const minor of [false, true]) for (let k = 0; k < 12; k++) {
      const names = [0, 1, 2, 3, 4, 5, 6].map((s) => noteName({ key: k, minor }, s));
      expect(new Set(names.map((n) => n[0])).size, keyName({ key: k, minor })).toBe(7);
      expect(names[0]).toBe(keyName({ key: k, minor }));
      for (const n of names) expect(n.length).toBeLessThanOrEqual(2);
    }
  });
  it("only offer progressions the key has the chords for, and swap one it hasn't when the mode changes", () => {
    for (const mode of ["major", "minor"] as const) for (const p of PROGRESSIONS[mode]) {
      expect(p.chords).toHaveLength(BARS);
      for (const c of p.chords) expect(chordsIn(mode === "minor")).toContain(c);
      for (const c of inMode({ ...NEW_SONG, chords: p.chords }, mode === "major").chords) expect(chordsIn(mode === "major")).toContain(c);
    }
  });
  it("are played where they can be heard, in any key", () => {
    for (const minor of [false, true]) for (let k = 0; k < 12; k++) for (const c of chordsIn(minor)) {
      const strum = strumOf({ key: k, minor }, c);
      expect(new Set(strum).size).toBe(3);
      for (const p of strum) expect(p >= 53 && p < 65).toBe(true);
      for (const p of bassOf({ key: k, minor }, c)) expect(p >= 36 && p < 52).toBe(true);
    }
  });
});

describe("a tap on a key", () => {
  it("is heard going up its home chord to home again, and then all at once", () => {
    for (const minor of [false, true]) for (let k = 0; k < 12; k++) {
      const notes = chimeOf({ key: k, minor });
      const up = notes.slice(0, 4).map((n) => n.pitch ?? 0);
      expect((up[3] ?? 0) - (up[0] ?? 0)).toBe(12);
      const home = new Set(up.map((n) => n % 12));
      expect(home.size).toBe(3);
      for (const n of notes) expect(home).toContain((n.pitch ?? 0) % 12);
    }
  });
});

describe("cleaning up", () => {
  it("puts every note on the grid, no further than half of it, one at a time, and there's nothing left to do after", async () => {
    await fc.assert(fc.property(song, (s) => {
      const { grid } = s.tidy;
      if (grid === 0) return;
      const tight = { ...s, tidy: { ...s.tidy, tight: true } };
      const out = cleaned(tight);
      expect(out.length).toBeLessThanOrEqual(s.melody.length);
      for (const [i, n] of out.entries()) {
        expect(n.beat % grid).toBe(0);
        expect(n.beat).toBeLessThan(PHRASE);
        expect(n.long).toBeGreaterThanOrEqual(grid);
        expect(n.beat + n.long).toBeLessThanOrEqual(out[i + 1]?.beat ?? PHRASE);
        expect(s.melody.some((m) => { const d = Math.abs(m.beat - n.beat); return Math.min(d, PHRASE - d) <= grid / 2 + 1e-9 && Math.abs(m.step - n.step) <= 1; })).toBe(true);
      }
      expect(cleaned({ ...tight, melody: out })).toEqual(out);
    }));
  });
  it("leaves it alone when asked to, and never loses what was played", () => {
    const played = [{ beat: 0.12, long: 0.8, step: 2 }, { beat: 15.9, long: 0.5, step: 4 }];
    expect(cleaned({ ...NEW_SONG, melody: played })[0]).toEqual(played[0]);
    // Just before the end is early for the start.
    expect(cleaned({ ...NEW_SONG, melody: played.slice(1), tidy: { grid: 0.5, tight: true, fit: false } })).toEqual([{ beat: 0, long: 0.5, step: 4 }]);
  });
  it("lands on the chord where it's strong, if asked", () => {
    const out = cleaned({ ...NEW_SONG, melody: [{ beat: 0.1, long: 1, step: 1 }, { beat: 1, long: 1, step: 1 }], tidy: { grid: 0.5, tight: true, fit: true } });
    expect(out.map((n) => n.step)).toEqual([0, 1]);
  });
});

describe("the whole thing", () => {
  it("is 64 beats, in the key, with nothing before the start or on past the end", async () => {
    await fc.assert(fc.property(song, (s) => {
      const scale = new Set((s.minor ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9, 11]).map((d) => (s.key + d) % 12));
      for (const n of wholeNotes(s)) {
        expect(n.beat >= 0 && n.beat < WHOLE).toBe(true);
        expect(n.long).toBeGreaterThanOrEqual(0);
        if (n.pitch !== undefined) expect(scale).toContain(n.pitch % 12);
      }
    }), { numRuns: 60 });
  });
  it("comes home at the end of a phrase that's meant to", async () => {
    await fc.assert(fc.property(song, (s) => {
      if (s.melody.length === 0) return;
      const last = phraseNotes(s, "home").filter((n) => n.part === "melody").at(-1);
      expect(((last?.pitch ?? -1) - s.key) % 12).toBe(0);
      expect(phraseNotes(s, "band").some((n) => n.part === "melody")).toBe(false);
    }), { numRuns: 60 });
  });
});

describe("an idea to start from", () => {
  it("fits the pads and the chords, on the half beats, and is the same for the same seed", async () => {
    await fc.assert(fc.property(song, fc.integer({ min: 0, max: 1e6 }), (s, seed) => {
      const out = idea(s, seed);
      expect(out).toEqual(idea(s, seed));
      expect(cleaned({ ...s, melody: out, tidy: { grid: 0.5, tight: true, fit: false } })).toEqual(out);
      for (const n of out) {
        expect(n.step >= 0 && n.step <= TOP).toBe(true);
        if (n.beat % 2 === 0) expect(inChord(s.chords[Math.floor(n.beat / 4)] ?? 0, n.step)).toBe(true);
        else expect(padsOf(s.minor, true)).toContain(n.step);
      }
    }));
  });
});
