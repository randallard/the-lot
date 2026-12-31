// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { ask, readQuestion, turnsOf, type Behind } from "./ask.js";
import { BOOK } from "./book.js";
import { CALL_LINES } from "./calls.js";
import { A_DAY, A_DAY_HERE, costOf, dayOf, LONGEST, MONTH_CAP, mostFor } from "./limits.js";
import { inMemory, overHttps, type Store } from "./store.js";
import type { Model } from "./model.js";
import { VOICE_CALLS } from "../../src/voice/call-vocabulary";

const HERE = "https://townage.test";
const anyone = (n = 0): string => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const post = (over: { readonly who?: string; readonly origin?: string | null; readonly place?: string; readonly body?: unknown } = {}): Request => {
  const { who = anyone(), origin = HERE, place = "1.2.3.4", body = { question: "Why?", page: "squares" } } = over;
  return new Request(`${HERE}/api/ask-ryan`, { method: "POST", headers: { ...(origin === null ? {} : { origin }), "x-asker": who, "x-real-ip": place }, body: typeof body === "string" ? body : JSON.stringify(body) });
};
const says: Model = () => Promise.resolve({ text: "Because.", cost: 1000 });
const behind = (over: Partial<Behind> = {}): Behind => ({ store: inMemory(), model: says, secret: "s", now: () => new Date("2026-12-30T20:00:00Z"), ...over });
const heard = async (r: Response): Promise<unknown> => ({ status: r.status, ...((await r.json()) as object) });

describe("asking NPC Ryan", () => {
  it("answers, and says how many are left", async () => {
    expect(await heard(await ask(post(), behind()))).toEqual({ status: 200, answer: "Because.", left: A_DAY - 1 });
  });
  it("answers ten a day, and the next day ten more", async () => {
    let at = "2026-12-30T20:00:00Z";
    const b = behind({ now: () => new Date(at) });
    for (let i = 0; i < A_DAY; i++) expect((await ask(post(), b)).status).toBe(200);
    expect(await heard(await ask(post(), b))).toEqual({ status: 429, why: "day", left: 0 });
    // Somebody else in the same hall can still ask.
    expect((await ask(post({ who: anyone(1) }), b)).status).toBe(200);
    at = "2026-12-31T20:00:00Z";
    expect((await ask(post(), b)).status).toBe(200);
  });
  it("stops one connection that keeps coming back as somebody new", async () => {
    const b = behind();
    for (let i = 0; i < A_DAY_HERE; i++) expect((await ask(post({ who: anyone(i) }), b)).status).toBe(200);
    expect((await ask(post({ who: anyone(999) }), b)).status).toBe(429);
    expect((await ask(post({ who: anyone(999), place: "5.6.7.8" }), b)).status).toBe(200);
  });
  it("never spends past the month's five dollars, however many ask at once", async () => {
    const model = vi.fn<Model>(async (_, turns) => { await Promise.resolve(); return { text: "x", cost: mostFor(BOOK.length + turns.reduce((n, t) => n + t.content.length, 0)) }; });
    const b = behind({ model });
    const near = mostFor(BOOK.length + 200) * 3;
    await b.store.add({ mine: "a", here: "b", month: "ask:2026-12:spent" }, 0, MONTH_CAP - near);
    const all = await Promise.all(Array.from({ length: 40 }, (_, i) => ask(post({ who: anyone(i), place: String(i) }), b)));
    expect(all.filter((r) => r.status === 200).length).toBeGreaterThan(0);
    const { spent } = await b.store.look({ mine: "a", here: "b", month: "ask:2026-12:spent" });
    expect(spent).toBeLessThanOrEqual(MONTH_CAP);
    expect(all.filter((r) => r.status === 429).length).toBe(40 - model.mock.calls.length);
  });
  it("asks nobody, once it's spent", async () => {
    const model = vi.fn(says);
    const b = behind({ model });
    await b.store.add({ mine: "a", here: "b", month: "ask:2026-12:spent" }, 0, MONTH_CAP);
    expect(await heard(await ask(post(), b))).toEqual({ status: 429, why: "month", left: A_DAY });
    expect(model).not.toHaveBeenCalled();
  });
  it("doesn't take one of their ten for no answer, and counts the most when nobody knows the cost", async () => {
    const b = behind({ model: () => Promise.resolve({ text: null, cost: null }) });
    expect(await heard(await ask(post(), b))).toEqual({ status: 502, why: "wont", left: A_DAY });
    expect((await b.store.look({ mine: "a", here: "b", month: "ask:2026-12:spent" })).spent).toBeGreaterThan(mostFor(BOOK.length));
  });
  it("answers only pages of its own site", async () => {
    const model = vi.fn(says);
    for (const origin of ["https://elsewhere.test", "null", `${HERE}.elsewhere.test`, null]) expect((await ask(post({ origin }), behind({ model }))).status).toBe(403);
    expect(model).not.toHaveBeenCalled();
  });
  it("answers nobody when it can't count", async () => {
    const model = vi.fn(says);
    const broken: Store = { add: () => Promise.reject(new Error("down")), look: () => Promise.reject(new Error("down")) };
    expect(await heard(await ask(post(), behind({ store: broken, model })))).toEqual({ status: 503, why: "off" });
    expect((await ask(post(), null)).status).toBe(503);
    expect(model).not.toHaveBeenCalled();
  });
  it("turns down what isn't a question", async () => {
    for (const body of ["", "{", {}, { question: "", page: "squares" }, { question: "x".repeat(LONGEST.question + 1), page: "squares" }, { question: "Hi", page: "townage" }, "x".repeat(LONGEST.body + 1)]) expect((await ask(post({ body }), behind())).status).toBe(400);
    expect((await ask(post({ who: "me" }), behind())).status).toBe(400);
  });
  it("tells him what's on the page, and the last two questions", () => {
    const q = readQuestion(JSON.stringify({ question: "And now?", page: "squares", calls: ["Heads Square Thru 4", "<b>", 7], set: ["Eight Chain Thru"], earlier: [{ q: "1", a: "1" }, { q: "2", a: "2" }, { q: "3", a: "3" }] }));
    if (q === null) throw new Error("it's a question");
    expect(turnsOf(q).map((t) => t.content)).toEqual(["2", "2", "3", "3", "(They're on the squares page. Called since home, some of it maybe still to dance: Heads Square Thru 4. The set, once they've danced all that: Eight Chain Thru.)\n\nAnd now?"]);
  });
  it("keeps names nobody can be found by", async () => {
    const add = vi.fn<Store["add"]>(() => Promise.resolve({ mine: 1, here: 1, spent: 1 }));
    await ask(post(), behind({ store: { add, look: (tab) => add(tab, 0, 0) } }));
    expect(JSON.stringify(add.mock.calls)).not.toMatch(/1\.2\.3\.4|00000000|Why/);
  });
  it("starts the day where Ryan lives", () => { expect([dayOf(new Date("2027-01-01T07:59:00Z")), dayOf(new Date("2027-01-01T08:00:00Z"))]).toEqual(["2026-12-31", "2027-01-01"]); });
});

describe("the store over HTTPS", () => {
  const tab = { mine: "m", here: "h", month: "s" };
  const store = (body: unknown, status = 200) => overHttps("https://store.test", "t", () => Promise.resolve(new Response(JSON.stringify(body), { status })));
  it("reads its counts, and one that isn't there yet is nought", async () => {
    expect(await store([{ result: 3 }, { result: 4 }, { result: 5 }, { result: 1 }, { result: 1 }, { result: 1 }]).add(tab, 1, 2)).toEqual({ mine: 3, here: 4, spent: 5 });
    expect(await store([{ result: "3" }, { result: null }, { result: "5" }]).look(tab)).toEqual({ mine: 3, here: 0, spent: 5 });
  });
  it("never takes a fault for a nought", async () => {
    for (const s of [store([{ error: "x" }, { result: 1 }, { result: 1 }]), store([]), store({ error: "x" }, 401), store([{ result: "x" }, { result: 1 }, { result: 1 }])]) await expect(s.look(tab)).rejects.toThrow();
  });
});

describe("what he knows", () => {
  it("has a line for every call on the page", () => { expect(VOICE_CALLS.map((c) => c.id).filter((id) => CALL_LINES[id] === undefined)).toEqual([]); });
  it("costs well under a cent to ask", () => { expect(mostFor(BOOK.length + 3000)).toBeLessThan(5000); expect(costOf(BOOK.length / 4, 200)).toBeLessThan(1500); });
});
