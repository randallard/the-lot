/** Calling a move's lesson by voice, where anything that fits can be called. */
import { expect, it } from "vitest";
import type { SquareCall } from "square-one";
import { FIRST, isSetUp, lessonWith, MOVES } from "./moves";
import { gotHome, type Lesson } from "./plucker";

const swing: SquareCall = { call: "swing", who: "all" };
const passThru = lessonWith("pass-thru") ?? FIRST;
const first = MOVES[passThru.move]?.ways[0];
const at = (part: Lesson["part"], more: Partial<Lesson> = {}): Lesson => ({ part, homes: 0, learn: { ...FIRST, move: passThru.move }, ...more });

it("knows his set-up from anything else, in every lesson", () => {
  for (const { ways } of MOVES) for (const way of ways) {
    expect(isSetUp(way, way.setup)).toBe(true);
    expect(isSetUp(way, [...way.setup, swing])).toBe(false);
    if (way.setup.length > 0) expect(isSetUp(way, [])).toBe(false);
  }
});
it("counts the move if they called it before he asked", () => {
  if (first === undefined) throw new Error("no Pass Thru");
  const calls = [...first.setup, first.call, swing];
  expect(gotHome(at("tell"), calls)).toMatchObject({ part: "next", learn: { way: 1 } });
  expect(gotHome(at("tell"), [swing])).toEqual(at("tell"));
  // They were on their way home when he started.
  expect(gotHome(at("tell", { helped: true }), calls)).toEqual(at("tell", { helped: false }));
});
it("counts their own ways home before they've said it's their turn", () => {
  if (first === undefined) throw new Error("no Pass Thru");
  const way = MOVES[passThru.move]?.ways.length ?? 0;
  const mine = at("mine", { learn: { ...FIRST, move: passThru.move, way } });
  expect(gotHome(mine, [...first.setup, first.call, swing])).toMatchObject({ part: "free" });
  expect(gotHome(mine, [swing])).toMatchObject({ part: "mine" });
});
