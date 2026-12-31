import { describe, expect, it } from "vitest";
import { wantsConsole } from "./debug-console";

describe("the debug console", () => {
  it("is never there for a player who hasn't asked", () => {
    for (const hash of ["", "#squares", "#learn", "#review2"]) expect(wantsConsole(false, { hash, search: "" })).toBe(false);
  });
  it("comes when it's asked for, anywhere", () => {
    for (const hash of ["", "#squares"]) expect(wantsConsole(false, { hash, search: "?debug" })).toBe(true);
  });
  it("is on the dev server, but not over a caller's buttons", () => {
    expect(wantsConsole(true, { hash: "#review2", search: "" })).toBe(true);
    expect(wantsConsole(true, { hash: "#learn", search: "" })).toBe(false);
  });
});
