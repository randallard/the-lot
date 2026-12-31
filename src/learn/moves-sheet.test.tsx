import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { MOVES, moveName } from "../lessons/classes";
import { cover, FRESH, loadCard, nextToCover, readCard, saveCard } from "../townage-dance/card";
import { CLASS_LIST } from "./class-list";
import { MovesSheet } from "./MovesSheet";

beforeEach(() => { localStorage.clear(); });
afterEach(cleanup);

it("has a name for every move", () => {
  for (const { id } of CLASS_LIST) expect(MOVES.map((m) => m.id)).toContain(id);
  expect(new Set(CLASS_LIST.map((m) => moveName(m.id))).size).toBe(CLASS_LIST.length);
});
it("keeps the first day a move was covered, and forgets it when it's unticked", () => {
  const once = cover(FRESH, "swing-thru", "2026-12-30", "boy");
  const twice = cover(once, "swing-thru", "2026-12-31", "boy");
  expect(twice.covered).toEqual({ boy: { "swing-thru": "2026-12-30" }, girl: {} });
  expect(cover(twice, "swing-thru", null, "boy").covered.boy).toEqual({});
  saveCard(twice);
  expect(loadCard()).toEqual(twice);
  expect(readCard({ covered: { "swing-thru": "soon", nonsense: "2026-12-30" } }).covered.boy).toEqual({});
  // From when the two parts were ticked together.
  expect(readCard({ covered: { "swing-thru": "2026-12-31" } }).covered).toEqual({ boy: { "swing-thru": "2026-12-31" }, girl: { "swing-thru": "2026-12-31" } });
  expect(readCard({ covered: { boy: {}, girl: { "swing-thru": "2026-12-31" } } }).covered).toEqual({ boy: {}, girl: { "swing-thru": "2026-12-31" } });
});
it("goes on from a move to the next that isn't covered, and round to the first", () => {
  const [a, b, c] = CLASS_LIST.map((m) => m.id);
  const last = CLASS_LIST.at(-1)?.id;
  if (a === undefined || b === undefined || c === undefined || last === undefined) throw new Error("no moves");
  expect(nextToCover(FRESH, null, "boy")).toBe(a);
  expect(nextToCover(cover(FRESH, b, "2026-12-31", "boy"), a, "boy")).toBe(c);
  expect(nextToCover(FRESH, last, "boy")).toBe(a);
  expect(nextToCover(CLASS_LIST.reduce((card, m) => cover(card, m.id, "2026-12-31", "boy"), FRESH), null, "boy")).toBeNull();
});
it("keeps what's been called apart from what's been danced", () => {
  const both = cover(cover(FRESH, "swing-thru", "2026-12-30", "boy"), "pass-thru", "2026-12-31", "called");
  expect([both.covered.boy, both.called]).toEqual([{ "swing-thru": "2026-12-30" }, { "pass-thru": "2026-12-31" }]);
  saveCard(both);
  expect(loadCard()).toEqual(both);
  expect(nextToCover(both, null, "called")).not.toBe("pass-thru");
  const side = vi.fn();
  render(<MovesSheet side="called" onSide={side} from={null} onOpen={() => undefined} onClose={() => undefined} />);
  fireEvent.click(screen.getByLabelText("Swing Thru, covered"));
  expect([Object.keys(loadCard().covered.boy), Object.keys(loadCard().called).sort()]).toEqual([["swing-thru"], ["pass-thru", "swing-thru"]]);
  fireEvent.click(screen.getByRole("tab", { name: /Girl’s part/ }));
  expect(side).toHaveBeenLastCalledWith("girl");
});
it("opens a move, ticks one by hand, and finds one by some of its name", () => {
  const open = vi.fn();
  render(<MovesSheet side="girl" onSide={() => undefined} from={null} onOpen={open} onClose={() => undefined} />);
  fireEvent.click(screen.getByRole("button", { name: "Swing Thru" }));
  expect(open).toHaveBeenLastCalledWith("swing-thru");
  fireEvent.click(screen.getByLabelText("Swing Thru, covered"));
  expect([loadCard().covered.boy, Object.keys(loadCard().covered.girl)]).toEqual([{}, ["swing-thru"]]);
  expect(screen.getByText("Today")).toBeTruthy();
  fireEvent.change(screen.getByLabelText("Find a move"), { target: { value: "u turn" } });
  expect(screen.getByRole("button", { name: "U-Turn Back" })).toBeTruthy();
  expect(screen.queryByRole("button", { name: /Swing Thru/ })).toBeNull();
});
