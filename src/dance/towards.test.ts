import { dance, isAllemande, isGrand, SQUARED_SET, type Danced, type SquareCall, type SquareSet } from "square-one";
import { expect, it } from "vitest";
import { hintsFrom } from "./towards";

const c = (call: SquareCall["call"], who: SquareCall["who"] = "all", rest: Partial<SquareCall> = {}): SquareCall => ({ call, who, ...rest });
function to(...calls: readonly SquareCall[]): { at: SquareSet; danced: readonly Danced[] } {
  let at: SquareSet = SQUARED_SET;
  const danced = calls.map((call) => { const d = dance(at, call); if (d === null) throw new Error("can't be danced"); at = d.after; return d; });
  return { at, danced };
}
const HEADS_4 = c("square-thru", "heads", { count: 4 });

it("says what each call leaves, and what follows it down to the finish", () => {
  const { at, danced } = to(HEADS_4, c("swing-thru"), c("run", "boys"));
  const hints = hintsFrom(at, danced);
  expect(hints.length).toBeGreaterThan(0);
  for (const { next, facts, then } of hints) {
    expect(facts).toHaveLength(4);
    expect(then.at(-1)).toMatch(/^(Allemande Left|Right and Left Grand)$/);
    expect(then).toHaveLength(hints[0]?.then.length ?? 0);
    if (then.length === 1) expect(isAllemande(next.after) || isGrand(next.after)).toBe(true);
  }
});
it("has the ones that flow first", () => {
  // Out of a Right and Left Thru, his right hand and her left have only just been used.
  const { at, danced } = to(HEADS_4, c("slide-thru"), c("right-and-left-thru"));
  const rough = hintsFrom(at, danced).map((h) => h.rough);
  expect(rough).toEqual([...rough].sort((a, b) => Number(a) - Number(b)));
});
it("has none when there's only the finish left", () => {
  expect(hintsFrom(to(HEADS_4).at, [])).toEqual([]);
});
