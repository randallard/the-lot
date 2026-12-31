import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { dance, SQUARED_SET, type Danced } from "square-one";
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
it("asks how many hands of an Eight Chain Thru", () => {
  const called: Danced[] = [];
  const box = offersFrom(SQUARED_SET).find((d) => d.call.call === "square-thru" && d.call.who === "heads" && d.call.count === 4)?.after ?? SQUARED_SET;
  render(<CallButtons fits={offersFrom(box)} who="all" onCall={(d) => { called.push(d); }} />);
  // It isn't in the 2026 program.
  fireEvent.click(screen.getByRole("tab", { name: /Older/ }));
  expect(names().filter((n) => n.startsWith("Eight Chain"))).toEqual(["Eight Chain Thru…"]);
  tap("Eight Chain Thru…");
  expect(names()).toEqual(["Two", "Three", "Four", "Five", "Six", "Seven", "All eight", "Other calls"]);
  tap("Four");
  expect(called.map((d) => [d.call.call, d.call.count, d.beats])).toEqual([["eight-chain-thru", 4, 10]]);
});
it("shows a level at a time when there's more than one here, and no levels when there's one", () => {
  const box = dance(SQUARED_SET, { call: "square-thru", who: "heads", count: 4 })?.after ?? SQUARED_SET;
  const wave = dance(box, { call: "ocean-wave", who: "all" })?.after ?? SQUARED_SET;
  const fits = offersFrom(wave);
  const { rerender } = render(<CallButtons fits={fits} who="all" onCall={() => undefined} />);
  const tabs = () => screen.queryAllByRole("tab").map((t) => [t.textContent.replace(/ \d+$/, ""), t.getAttribute("aria-selected")]);
  expect(tabs()).toEqual([["Mainstream", "true"], ["Plus", "false"], ["Older", "false"]]);
  expect(names()).toContain("Swing Thru");
  expect(names()).not.toContain("Spin Chain Thru");
  fireEvent.keyDown(screen.getByRole("tab", { selected: true }), { key: "ArrowLeft" });
  expect(tabs()).toEqual([["Mainstream", "false"], ["Plus", "false"], ["Older", "true"]]);
  expect(names()).toContain("Spin Chain Thru");
  expect(names()).not.toContain("Swing Thru");
  // The boys have only Mainstream calls here, so there's nothing to pick between; and it's where it was for everybody.
  rerender(<CallButtons fits={fits} who="boys" onCall={() => undefined} />);
  expect(tabs()).toEqual([]);
  expect(names()).toContain("Run");
  rerender(<CallButtons fits={fits} who="all" onCall={() => undefined} />);
  expect(tabs()[2]).toEqual(["Older", "true"]);
});
