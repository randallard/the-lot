import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, expect, it, vi } from "vitest";
import { MOVES, NO_LESSONS, type Lessons } from "./classes";
import { levelOf } from "../levels/levels";
import { LessonsSheet } from "./LessonsSheet";

const need = <T,>(x: T | undefined): T => { if (x === undefined) throw new Error("missing"); return x; };

afterEach(cleanup);
const seen = vi.fn<(l: Lessons) => void>();
const last = (): Lessons => { const l = seen.mock.lastCall?.[0]; if (l === undefined) throw new Error("nothing changed"); return l; };
function Page() {
  const [l, setL] = useState(NO_LESSONS);
  return <LessonsSheet lessons={l} kept onChange={(next) => { seen(next); setL(next); }} onClose={() => undefined} />;
}
const start = (name: string) => { fireEvent.change(screen.getByLabelText("Name of the class"), { target: { value: name } }); fireEvent.click(screen.getByText("Start the class")); };

it("starts a class, ticks moves with today beside them, and takes back a whole part", () => {
  render(<Page />);
  start("  Tuesday  ");
  expect(last()).toMatchObject({ on: true, classes: [{ name: "Tuesday", taught: {} }] });
  fireEvent.click(screen.getByLabelText(/^Dosado(?! to)/));
  expect(Object.keys(last().classes[0]?.taught ?? {})).toEqual(["dosado"]);
  expect(screen.getByText("Today")).toBeTruthy();
  expect(screen.getByText(`1 of ${String(MOVES.length)} moves taught`)).toBeTruthy();
  fireEvent.click(need(screen.getAllByText("Tick the rest")[0]));
  expect(Object.keys(last().classes[0]?.taught ?? {}).length).toBe(MOVES.filter((m) => levelOf(m.id) === "mainstream").length);
  fireEvent.click(screen.getByText("Undo"));
  expect(Object.keys(last().classes[0]?.taught ?? {})).toEqual(["dosado"]);
});
it("has a second class with ticks of its own, and asks twice before it deletes one", () => {
  render(<Page />);
  start("Tuesday");
  fireEvent.click(screen.getByLabelText(/^Dosado(?! to)/));
  fireEvent.click(screen.getByText("New class"));
  start("Thursday");
  expect(last().classes.map((c) => Object.keys(c.taught).length)).toEqual([1, 0]);
  fireEvent.change(screen.getByLabelText("Class"), { target: { value: String(last().classes[0]?.id) } });
  expect(screen.getByText(/^1 of/)).toBeTruthy();
  fireEvent.click(screen.getByText("Delete this class"));
  expect(last().classes.length).toBe(2);
  fireEvent.click(screen.getByText("Tap again to delete it"));
  expect(last().classes.map((c) => c.name)).toEqual(["Thursday"]);
});
it("goes by level, the older calls last", () => {
  render(<Page />);
  start("Tuesday");
  expect(screen.getAllByRole("region").map((r) => r.getAttribute("aria-label"))).toEqual(["Mainstream", "Plus", "Older calls"]);
  expect(screen.getByRole("region", { name: "Older calls" }).textContent).toMatch(/not in CALLERLAB’s 2026 Mainstream.*Spin Chain Thru/);
});
