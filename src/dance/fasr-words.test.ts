import { callsNow, dance, fasr, isAllemande, isHome, SQUARED_SET, toAllemande, type SquareCall, type SquareSet } from "square-one";
import { describe, expect, it } from "vitest";
import { finishing, formationName, inWords } from "./fasr-words";

const need = <T>(x: T | null | undefined): T => { if (x === undefined || x === null) throw new Error("missing"); return x; };
const after = (...calls: readonly SquareCall[]): SquareSet => calls.reduce((at, call) => need(dance(at, call)).after, SQUARED_SET);
const heads: SquareCall = { call: "square-thru", who: "heads" };

describe("the set in a caller's words", () => {
  it("says what a caller would", () => {
    expect(inWords(need(fasr(SQUARED_SET)))).toEqual(["Normal couples", "Everyone in sequence", "Everyone with their partner"]);
    const box = need(fasr(after(heads)));
    expect([formationName(box.formation), ...inWords(box)]).toEqual(["Eight chain thru", "Normal couples", "Everyone in sequence", "Everyone with their corner"]);
    expect(inWords({ ...box, sequence: { boys: true, girls: false }, relationship: box.relationship.map((r, i) => ({ ...r, is: i % 2 === 0 ? "partner" : "right-hand" })) })).toEqual(["Normal couples", "Boys in sequence, girls out", "1 and 3 partners, 2 and 4 right-hand"]);
  });

  it("has words, short enough for a phone, for everywhere the calls lead", { timeout: 30000 }, () => {
    const seen = new Map([[JSON.stringify(SQUARED_SET), SQUARED_SET]]);
    const long = new Set<string>();
    for (const at of seen.values()) {
      const now = need(fasr(at));
      const words = [formationName(now.formation), ...inWords(now)];
      expect(words.join(), now.formation).not.toMatch(/undefined|-lines|-waves|-thru$/);
      for (const w of words) if (w.length > 37) long.add(w);
      for (const { after: next } of seen.size > 6000 ? [] : callsNow(at)) { const key = JSON.stringify(next); if (!seen.has(key)) seen.set(key, next); }
    }
    expect(seen.size).toBeGreaterThan(3000);
    expect([...long]).toEqual([]);
  });

  it("finishes: the Allemande and the Grand, then the Promenade, then home", () => {
    const at = after(heads);
    expect(toAllemande(at)).toEqual([]);
    const first = need(finishing(at, null, 0));
    expect(first.say).toBe("Allemande Left");
    expect(first.calls.map((d) => d.call.call)).toEqual(["allemande-left", "right-and-left-grand"]);
    const grand = need(first.calls[1]);
    const last = need(finishing(grand.after, grand, 1));
    expect(last.say).toBe("Promenade Home");
    expect(isHome(need(last.calls[0]).after)).toBe(true);
    // The Allemande by itself leaves the Grand to call.
    const only = need(first.calls[0]);
    expect(finishing(only.after, only, 2)?.say).toBe("Right and Left Grand");
  });

  it("goes straight to the Grand from a wave with their own partners by the right, and only then", () => {
    const all = (call: SquareCall["call"]): SquareCall => ({ call, who: "all" });
    let at = SQUARED_SET;
    const say = () => finishing(at, null, toAllemande(at)?.length ?? null)?.say;
    for (const call of [{ call: "square-thru", who: "heads", count: 4 }, all("swing-thru"), { call: "trade", who: "centers" }] as const) at = need(dance(at, call)).after;
    expect(say()).toBeUndefined();
    at = need(dance(at, { call: "circulate", who: "centers" })).after;
    expect(say()).toBe("Right and Left Grand");
    // From home it's still the Allemande.
    expect(finishing(SQUARED_SET, null, 0)?.say).toBe("Allemande Left");
  });

  it("doesn't offer an Allemande with somebody else's corner", () => {
    // The first place the calls lead where there's one to dance and it isn't right.
    const seen = new Map([[JSON.stringify(SQUARED_SET), SQUARED_SET]]);
    let wrong: SquareSet | undefined;
    for (const at of seen.values()) {
      if (dance(at, { call: "allemande-left", who: "all" }) !== null && !isAllemande(at)) { wrong = at; break; }
      for (const { after: next } of seen.size > 6000 ? [] : callsNow(at)) { const key = JSON.stringify(next); if (!seen.has(key)) seen.set(key, next); }
    }
    wrong = need(wrong);
    expect(isAllemande(wrong)).toBe(false);
    expect(finishing(wrong, null, toAllemande(wrong)?.length ?? null)).toBeNull();
  });
});
