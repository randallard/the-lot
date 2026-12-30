import { callsNow, dance, fasr, SQUARED_SET, type SquareSet } from "square-one";
import { describe, expect, it } from "vitest";
import { explained } from "./fasr-explained";
import { inWords } from "./fasr-words";

const need = <T>(x: T | null | undefined): T => { if (x === undefined || x === null) throw new Error("missing"); return x; };

describe("the checkers, explained", () => {
  it("says the same of every set as the words beside it, and names each boy's girl", () => {
    const seen = new Map([[JSON.stringify(SQUARED_SET), SQUARED_SET]]);
    const wrong: string[] = [];
    for (const at of seen.values()) {
      const [now, parts] = [need(fasr(at)), explained(at, 2)];
      const said = parts.map((x) => x.now);
      if (parts.length !== 5 || inWords(now).some((w, i) => said[i + 1] !== w)) wrong.push(said.join(" / "));
      for (const { boy, girl } of now.relationship) if (!parts[3]?.means[1]?.includes(`Boy ${need(boy[0])} has girl ${need(girl[0])},`)) wrong.push(`${boy} ${girl}`);
      if (seen.size < 1500) for (const { after } of callsNow(at)) { const key = JSON.stringify(after); if (!seen.has(key)) seen.set(key, after); }
    }
    expect(wrong).toEqual([]);
  });

  it("says where all8 reads a set another way", () => {
    const at: SquareSet = need(dance(SQUARED_SET, { call: "star-thru", who: "heads" })).after;
    expect(fasr(at)?.formation).toBe("double-pass-thru");
    expect(explained(at, 1)[3]?.means.some((x) => x.startsWith("All8"))).toBe(true);
    expect(explained(SQUARED_SET, 0)[3]?.means.some((x) => x.startsWith("All8"))).toBe(false);
  });

  it("has words for a thar, and who each boy has by the arm in it", () => {
    for (const [call, name] of [["allemande-thar", "Allemande thar"], ["wrong-way-thar", "Wrong way thar"]] as const) {
      const [formation, arrangement, , who] = explained(need(dance(SQUARED_SET, { call, who: "all" })).after, 1);
      expect([formation?.now, arrangement?.now]).toEqual([name, "Girls outside, boys inside"]);
      expect(who?.means.join(" ")).toContain("the girl he has by the arm");
    }
  });

  it("counts in words", () => {
    expect([null, 0, 1, 3].map((n) => explained(SQUARED_SET, n)[4]?.now)).toEqual(["A long way", "Call it now", "1 call", "3 calls"]);
  });
});
