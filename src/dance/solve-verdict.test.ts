import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { filing, readVerdict, VERDICT_FORMAT, type SolveVerdict } from "./solve-verdict";

const bake = { format: "townage-baked-track", call: "star-thru", pairing: "sprout-ember", bodies: ["a", "b"], keyframes: [{ t: 0, values: { x: 1 } }, { t: 1, values: { x: 2 } }] };
const good = { format: VERDICT_FORMAT, version: 1, verdict: "kept", torso: 0.75, steers: [], measured: {}, bake };
const read = (raw: unknown): SolveVerdict => {
  const v = readVerdict(raw);
  if (typeof v === "string") throw new Error(v);
  return v;
};

describe("filing a verdict", () => {
  it("replaces the couple's bake with a kept solve, and keeps the whole of it as an example", () => {
    const files = filing(read(good), bake, "S");
    expect(files).toMatchObject({ bake: { name: "star-thru.sprout-ember.json", body: bake }, example: { name: "star-thru.sprout-ember.S.kept.json", body: { torso: 0.75, bake } } });
  });

  it("leaves the bake alone for a tossed one, and leaves its poses out of the example", () => {
    const files = filing(read({ ...good, verdict: "tossed" }), bake, "S");
    expect(files).not.toHaveProperty("bake");
    expect(files).not.toHaveProperty("example.body.bake.keyframes");
    expect(files).toHaveProperty("example.body.bake.pairing", "sprout-ember");
  });

  it("won't replace a bake made for other bodies", () => {
    expect(filing(read(good), { ...bake, bodies: ["a", "c"] }, "S")).toBeTypeOf("string");
    expect(filing(read(good), undefined, "S")).toBeTypeOf("string");
  });

  it("names a file only after a couple, whatever it's sent", async () => {
    const name = fc.oneof(fc.string(), fc.constantFrom("../../x", "sprout-ember/../..", "a-b.json", "a-b\n", "sprout-ember"));
    await fc.assert(fc.property(name, fc.oneof(fc.constant("star-thru"), fc.string()), (pairing, call) => {
      const v = readVerdict({ ...good, bake: { ...bake, pairing, call } });
      if (typeof v === "string") return;
      const files = filing(v, { ...bake, pairing, call }, "S");
      if (typeof files === "string") return;
      expect(files.bake?.name).toMatch(/^star-thru\.[a-z]+-[a-z]+\.json$/);
      expect(files.example.name).toMatch(/^star-thru\.[a-z]+-[a-z]+\.S\.kept\.json$/);
    }));
  });

  it("never throws on junk", async () => {
    await fc.assert(fc.property(fc.oneof(fc.jsonValue(), fc.record({ format: fc.constant(VERDICT_FORMAT), version: fc.constant(1), verdict: fc.constant("kept"), torso: fc.constant(1), steers: fc.constant([]), measured: fc.constant({}), bake: fc.jsonValue() })), (raw) => {
      readVerdict(raw);
    }));
  });
});
