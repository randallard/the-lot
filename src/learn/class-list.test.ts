import { DANCERS, type SquareCallId } from "square-one";
import { expect, it } from "vitest";
import { saying } from "../dance/called";
import { MOVES } from "../lessons/classes";
import { CLASS_LIST, demoOf, nextToLearn, taughtAs } from "./class-list";
import { forFour } from "./four";
import { BEGIN_WITH } from "./lesson";
import { START, US } from "./start";
import { askedOf } from "./wants";

const each = CLASS_LIST.map((x) => [x.id, x] as const);

it("has every move there is to teach once, and starts with the four on the try-out page", () => {
  expect(CLASS_LIST.map((x) => x.id).sort()).toEqual(MOVES.filter((x) => x.danced).map((x) => x.id).sort());
  expect(CLASS_LIST.slice(0, BEGIN_WITH.length).map((x) => x.id)).toEqual([...BEGIN_WITH]);
});
it.each(each)("%s is there to call, after nothing but what's been taught before it", (id, move) => {
  const known: readonly SquareCallId[] = CLASS_LIST.slice(0, CLASS_LIST.indexOf(move)).map((x) => x.id);
  expect(move.setup.map((k) => k.call).filter((k) => !known.includes(k))).toEqual([]);
  const { before, at, danced } = demoOf(move);
  expect(danced.call.call).toBe(id);
  if (move.people === 4) {
    let from = START;
    for (const d of [...before, danced]) { expect(forFour(from, d), saying(d.call)).toBe(true); from = d.after; }
  }
  // Somebody has to have something to do in it.
  expect((move.people === 4 ? US : DANCERS).some((k) => askedOf(at, danced, k).some(({ want }) => want.act !== "wait"))).toBe(true);
});
it("says each in a line that's short enough to hear", () => {
  for (const { id, line } of CLASS_LIST) { expect(line.length, id).toBeLessThanOrEqual(130); expect(line, id).toMatch(/^[A-Z].*\.$/); expect(line, id).not.toMatch(/['"]/); }
});
it("goes on to the next they haven't been taught, and only to what that many can dance", () => {
  const none = nextToLearn({}, 4);
  expect(none?.id).toBe("pass-thru");
  const fours = Object.fromEntries(CLASS_LIST.filter((x) => x.people === 4).map((x) => [x.id, "2026-12-31"]));
  expect(nextToLearn(fours, 4)).toBeNull();
  expect(nextToLearn(fours, 8)?.id).toBe("allemande-left");
  expect(taughtAs("relay-the-deucey")?.people).toBe(8);
  expect(taughtAs("nothing")).toBeNull();
});
