import { afterEach, describe, expect, it, vi } from "vitest";
import { answeredIt, askRyan, isShut, leaveForHim, leftForHim, mayAsk, moreToday, readReply, sayYes, SORRY } from "./ask";

const here = { page: "squares", calls: [], set: [] } as const;
afterEach(() => { vi.unstubAllGlobals(); localStorage.clear(); });
const answers = (body: string) => { const f = vi.fn<typeof fetch>(() => Promise.resolve(new Response(body))); vi.stubGlobal("fetch", f); return f; };

describe("asking NPC Ryan, on the page", () => {
  it("isn't allowed until they've said so", () => { expect(mayAsk()).toBe(false); sayYes(); expect(mayAsk()).toBe(true); });
  it("reads an answer, and why there isn't one", () => {
    expect(readReply({ answer: "Hi", left: 9 })).toEqual({ answer: "Hi", why: null, left: 9 });
    expect(readReply({ why: "day", left: 0 })).toEqual({ answer: null, why: "day", left: 0 });
    for (const odd of [null, "x", { why: "toString" }, { answer: 7, left: "9" }]) expect(readReply(odd)).toEqual({ answer: null, why: null, left: null });
  });
  it("sends the last two with it, as the same browser each time", async () => {
    const f = answers(JSON.stringify({ answer: "Hi", left: 1 }));
    await askRyan("4", here, ["1", "2", "3"].map((q) => ({ q, a: q })));
    await askRyan("5", here, []);
    const [first, second] = f.mock.calls.map(([, init]) => init);
    expect(JSON.parse(first?.body as string)).toEqual({ question: "4", ...here, earlier: [{ q: "2", a: "2" }, { q: "3", a: "3" }] });
    const who = (init: RequestInit | undefined) => new Headers(init?.headers).get("x-asker");
    expect(who(first)).toMatch(/^[0-9a-f-]{36}$/);
    expect(who(second)).toBe(who(first));
  });
  it("has something to say when there's no server, or it isn't one", async () => {
    answers("<!doctype html>");
    expect(await askRyan("Hi", here, [])).toMatchObject({ why: "off" });
    answers("{}");
    expect(await askRyan("Hi", here, [])).toMatchObject({ answer: null, why: "off" });
  });
  it("only shuts for what waiting will mend", () => { expect(Object.keys(SORRY).filter((w) => isShut(w as keyof typeof SORRY))).toEqual(["day", "month", "off"]); });
  it("says when there's one more today, and that a question can be left once there are none", () => {
    expect([9, 2, null].map(moreToday)).toEqual([null, null, null]);
    expect(moreToday(1)).toBe("You’ve got one more question today.");
    expect(moreToday(0)).toContain("I’ll answer it tomorrow");
  });
  it("keeps one for tomorrow until it's answered", () => {
    expect(leftForHim()).toBeNull();
    leaveForHim("What's a thar?");
    expect(leftForHim()).toBe("What's a thar?");
    answeredIt();
    expect(leftForHim()).toBeNull();
  });
});
