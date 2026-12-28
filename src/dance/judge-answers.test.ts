import { describe, expect, it } from "vitest";
import raw from "./judge/star-thru.json?raw";
import { findBake } from "./baked-tracks";
import { readAnswers, readCouples } from "./judge-answers";

describe("#judge", () => {
  it("has its couples, each with dances made for its own bodies", () => {
    const couples = readCouples(JSON.parse(raw));
    expect(couples).toHaveLength(6);
    // The floor falls back to its own pose for a dance that isn't theirs, and he'd be judging that.
    for (const c of couples) for (const { bake } of c.options) expect(findBake([bake], "star-thru", c.shapes)).toBe(bake);
  });

  it("reads back what was stored, and drops what isn't an answer", () => {
    const kept = { 1035: { look: "fine", note: "", option: "Slight" }, 2025: { look: null, note: "arm" } };
    expect(readAnswers({ ...kept, 7: "x", 8: { look: "fine" } })).toEqual(kept);
    expect(readAnswers({ 9: { look: "great", note: "" } })).toEqual({ 9: { look: null, note: "" } });
    expect(readAnswers(null)).toEqual({});
  });
});
