import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { SQUARED_SET, type Danced } from "square-one";
import { afterEach, expect, it } from "vitest";
import { CallButtons } from "./CallButtons";
import { offersFrom } from "./offers";

afterEach(cleanup);
const names = () => screen.getAllByRole("button").map((b) => b.textContent);
const tap = (name: string) => { fireEvent.click(screen.getByRole("button", { name })); };

it("has one button for each way round, and asks how far", () => {
  const called: Danced[] = [];
  const fits = offersFrom(SQUARED_SET);
  const buttons = (who: "all" | "heads") => <CallButtons fits={fits} who={who} onCall={(d) => { called.push(d); }} />;
  const { rerender } = render(buttons("all"));
  expect(names().filter((n) => n.startsWith("Circle"))).toEqual(["Circle Left…", "Circle Right…"]);
  tap("Circle Right…");
  expect(names()).toEqual(["A quarter", "Halfway", "Three quarters", "All the way", "Other calls"]);
  tap("Other calls");
  expect(called).toEqual([]);
  tap("Circle Left…");
  // Somebody else's calls instead: the question's gone.
  rerender(buttons("heads"));
  expect(names()).toContain("Star Thru");
  rerender(buttons("all"));
  tap("Circle Right…");
  tap("Halfway");
  expect(called.map((d) => [d.call.call, d.call.count])).toEqual([["circle-right", 2]]);
  expect(names()).toContain("Rollaway");
});
it("asks how far the heads promenade, and just sends everybody round", () => {
  const called: Danced[] = [];
  const fits = offersFrom(SQUARED_SET);
  const { rerender } = render(<CallButtons fits={fits} who="heads" onCall={(d) => { called.push(d); }} />);
  tap("Promenade…");
  expect(names()).toEqual(["A quarter", "Halfway", "Three quarters", "All the way", "Other calls"]);
  tap("Three quarters");
  rerender(<CallButtons fits={fits} who="all" onCall={(d) => { called.push(d); }} />);
  tap("Promenade Home");
  expect(called.map((d) => [d.call.who, d.call.count, d.beats])).toEqual([["heads", 3, 12], ["all", undefined, 16]]);
});
it("asks how far to turn a star, and only as far as there is", () => {
  const called: Danced[] = [];
  render(<CallButtons fits={offersFrom(SQUARED_SET)} who="heads" onCall={(d) => { called.push(d); }} />);
  expect(names().filter((n) => n.includes("Hand Star"))).toEqual(["Right Hand Star…", "Left Hand Star…"]);
  tap("Left Hand Star…");
  expect(names()).toEqual(["Halfway", "Three quarters", "All the way", "Other calls"]);
  tap("All the way");
  expect(called.map((d) => [d.call.call, d.call.who, d.call.count])).toEqual([["left-hand-star", "heads", 4]]);
});
