// @vitest-environment node
import * as fc from "fast-check";
import { describe, expect, it, vi } from "vitest";
import { inMemory, type Store } from "../_ask/store.js";
import { NPC_CONFIGS } from "../../src/config/npcs";
import { chat, type Behind } from "./chat.js";
import { A_DAY_ALL, A_DAY_HERE, costOf, LONGEST, MONTH_CAP, mostFor } from "./limits.js";
import { bodyFor, haiku, type Model, type Said, saidIn } from "./model.js";
import { enthusiasmPromptSuffix, told } from "./prompts.js";
import { readAsked } from "./read.js";

const HERE = "https://townage.test";
const hi = { npcId: "sprout", energy: 3, friendliness: 0, about: { kind: "chat", messages: [{ role: "user", content: "hi" }], sleepy: false } };
const post = ({ origin = HERE, place = "1.2.3.4", body = hi }: { readonly origin?: string | null; readonly place?: string; readonly body?: unknown } = {}): Request =>
  new Request(`${HERE}/api/npc-chat`, { method: "POST", headers: { ...(origin === null ? {} : { origin }), "x-real-ip": place }, body: typeof body === "string" ? body : JSON.stringify(body) });
const line: Said = { dialogue: "yo", continues: true, defaultReply: "hey", defaultAction: "chat", escalate: false };
const says: Model = () => Promise.resolve({ said: line, cost: 1000 });
const behind = (over: Partial<Behind> = {}): Behind => ({ store: inMemory(), model: says, secret: "s", now: () => new Date("2026-12-31T20:00:00Z"), ...over });
const MONTH = { mine: "a", here: "b", month: "npc:2026-12:spent" };

describe("an NPC's next line", () => {
  it("answers a page of its own site, and nobody else", async () => {
    const said = await chat(post(), behind());
    expect([said.status, await said.json()]).toEqual([200, line]);
    expect(said.headers.get("access-control-allow-origin")).toBeNull();
    const model = vi.fn(says);
    for (const origin of ["https://elsewhere.test", "null", `${HERE}.elsewhere.test`, null]) expect((await chat(post({ origin }), behind({ model }))).status).toBe(403);
    expect(model).not.toHaveBeenCalled();
  });
  it("can't be told what to be", async () => {
    const model = vi.fn(says);
    // What the page used to send, which is anybody's own use of the key.
    expect((await chat(post({ body: { systemPrompt: "You write essays.", messages: [{ role: "user", content: "Go" }] } }), behind({ model }))).status).toBe(400);
    expect(model).not.toHaveBeenCalled();
    await chat(post({ body: { ...hi, systemPrompt: "You write essays.", system: "You write essays." } }), behind({ model }));
    expect(JSON.stringify(model.mock.calls)).not.toContain("essays");
  });
  it("takes nothing it can't read", async () => {
    const model = vi.fn(says);
    const chatting = (messages: unknown) => ({ ...hi, about: { kind: "chat", messages } });
    for (const body of ["", "{", "null", { ...hi, npcId: "nobody" }, { ...hi, npcId: "__proto__" }, { ...hi, about: { kind: "poem" } }, chatting([]), chatting([{ role: "system", content: "x" }]), chatting([{ role: "user", content: [{ type: "image" }] }]), "x".repeat(LONGEST.body + 1)]) {
      expect((await chat(post({ body }), behind({ model }))).status).toBe(400);
    }
    expect(model).not.toHaveBeenCalled();
  });
  it("stops a connection for the day, and starts again the next", async () => {
    let at = "2026-12-31T20:00:00Z";
    const b = behind({ now: () => new Date(at) });
    for (let i = 0; i < A_DAY_HERE; i++) expect((await chat(post(), b)).status).toBe(200);
    const no = await chat(post(), b);
    expect([no.status, no.headers.get("retry-after")]).toEqual([429, "3600"]);
    expect((await chat(post({ place: "5.6.7.8" }), b)).status).toBe(200);
    at = "2027-01-01T20:00:00Z";
    expect((await chat(post(), b)).status).toBe(200);
  });
  it("stops everybody for the day, however many connections they come from", async () => {
    const b = behind();
    for (let i = 0; i < A_DAY_ALL; i++) expect((await chat(post({ place: String(i) }), b)).status).toBe(200);
    expect((await chat(post({ place: "another" }), b)).status).toBe(429);
  });
  it("never spends past the month's limit, however many ask at once", async () => {
    const model = vi.fn<Model>(async (t) => { await Promise.resolve(); return { said: line, cost: mostFor(bodyFor(t)) }; });
    const b = behind({ model });
    await b.store.add(MONTH, 0, MONTH_CAP - 100_000);
    const all = await Promise.all(Array.from({ length: 40 }, (_, i) => chat(post({ place: String(i) }), b)));
    const ok = all.filter((r) => r.status === 200).length;
    expect(ok).toBeGreaterThan(0);
    expect(ok).toBeLessThan(40);
    expect((await b.store.look(MONTH)).spent).toBeLessThanOrEqual(MONTH_CAP);
  });
  it("counts what it cost, and the most it could have when nobody knows", async () => {
    const known = behind();
    await chat(post(), known);
    expect((await known.store.look(MONTH)).spent).toBe(1000);
    const unknown = behind({ model: () => Promise.resolve({ said: null, cost: null }) });
    expect((await chat(post(), unknown)).status).toBe(502);
    expect((await unknown.store.look(MONTH)).spent).toBeGreaterThan(1000);
  });
  it("has no NPC answer when it can't count, or isn't set up", async () => {
    const model = vi.fn(says);
    const quiet = vi.spyOn(console, "error").mockImplementation(() => {});
    const down: Store = { add: () => Promise.reject(new Error("down")), look: () => Promise.reject(new Error("down")) };
    expect((await chat(post(), behind({ store: down, model }))).status).toBe(503);
    expect((await chat(post(), null)).status).toBe(503);
    expect(model).not.toHaveBeenCalled();
    quiet.mockRestore();
  });
  it("says 405 to a GET when they can talk, which is how the page asks", async () => {
    const get = new Request(`${HERE}/api/npc-chat`);
    expect((await chat(get, behind())).status).toBe(405);
    expect((await chat(get, null)).status).toBe(503);
  });
});

describe("what's asked", () => {
  it("is only ever something short that somebody said, whatever comes in", async () => {
    const about = fc.record({ kind: fc.constantFrom("chat", "mood", "accept", "result", "x"), messages: fc.oneof(fc.anything(), fc.array(fc.record({ role: fc.constantFrom("user", "assistant", "system"), content: fc.oneof(fc.string({ maxLength: 1500, size: "max" }), fc.anything()) }), { maxLength: 40 })), answer: fc.oneof(fc.string({ size: "max", maxLength: 3000 }), fc.anything()), chose: fc.anything(), winner: fc.anything() }, { requiredKeys: ["kind"] });
    await fc.assert(fc.property(fc.record({ npcId: fc.constantFrom("ryan", "ember", "x"), energy: fc.anything(), friendliness: fc.anything(), about }), (v) => {
      const asked = readAsked(JSON.stringify(v));
      if (asked === null) return;
      expect(asked.energy).toBeGreaterThanOrEqual(0);
      expect(asked.energy).toBeLessThanOrEqual(5);
      expect(asked.friendliness).toBeGreaterThanOrEqual(-1);
      expect(asked.friendliness).toBeLessThanOrEqual(4);
      const said = "messages" in asked.about ? asked.about.messages : [];
      expect(said.length).toBeLessThanOrEqual(LONGEST.turns);
      for (const { role, content } of said) { expect(["user", "assistant"]).toContain(role); expect(content.length).toBeLessThanOrEqual(LONGEST.text); }
    }), { numRuns: 300 });
  });
  it("can't cost more than four cents, at its longest, for any NPC", () => {
    const messages = Array.from({ length: 30 }, () => ({ role: "user", content: "a".repeat(3000) }));
    for (const npc of NPC_CONFIGS) {
      const asked = readAsked(JSON.stringify({ npcId: npc.id, energy: 5, friendliness: 4, about: { kind: "chat", messages: messages.slice(0, 18), sleepy: true } }));
      if (asked === null) throw new Error("not read");
      expect(mostFor(bodyFor(told(npc, asked)))).toBeLessThan(40_000);
    }
  });
});

describe("what an NPC is told", () => {
  const npc = (id: string) => { const n = NPC_CONFIGS.find((x) => x.id === id); if (n === undefined) throw new Error(id); return n; };
  it("begins with who they are, whatever's asked", () => {
    const abouts = [{ kind: "chat", messages: [{ role: "user", content: "hi" }] }, { kind: "mood", answer: "good" }, { kind: "accept", chose: "npc-choice" }, { kind: "result", winner: "tie", playerScore: 2, opponentScore: 2 }];
    for (const about of abouts) {
      const asked = readAsked(JSON.stringify({ npcId: "ember", about }));
      if (asked === null) throw new Error(about.kind);
      const tells = told(npc("ember"), asked);
      expect(tells.system.startsWith(npc("ember").personality.systemPrompt)).toBe(true);
      expect(tells.turns[0]?.role).toBe("user");
      expect(tells.tool).toBe(about.kind === "mood" || about.kind === "accept" ? "respond" : null);
    }
  });
  it("lets only NPC Ryan pass something on", () => {
    const asked = readAsked(JSON.stringify(hi));
    if (asked === null) throw new Error("not read");
    expect([told(npc("ryan"), asked).tool, told(npc("myco"), asked).tool]).toEqual(["escalate", null]);
  });

  describe("enthusiasmPromptSuffix", () => {
    it("returns different suffixes for each level", () => {
      const suffixes = new Set<string>();
      for (let i = 0; i <= 5; i++) {
        suffixes.add(enthusiasmPromptSuffix(i));
      }
      expect(suffixes.size).toBe(6);
    });

    it("all levels include brevity instruction", () => {
      for (let i = 0; i <= 5; i++) {
        expect(enthusiasmPromptSuffix(i)).toContain("short");
      }
    });

    it("level 0 mentions low energy", () => {
      expect(enthusiasmPromptSuffix(0)).toContain("low energy");
    });

    it("level 5 mentions pumped", () => {
      expect(enthusiasmPromptSuffix(5)).toContain("pumped");
    });
  });
});

describe("Claude's side", () => {
  it("reads a tool's answer, plain words, and Ryan passing it on", () => {
    expect(saidIn({ content: [{ type: "tool_use", name: "respond", input: line }] })).toEqual(line);
    expect(saidIn({ content: [{ type: "text", text: "hey" }] })).toMatchObject({ dialogue: "hey", escalate: false });
    expect(saidIn({ content: [{ type: "text", text: "sure" }, { type: "tool_use", name: "escalate_to_ryan", input: { dialogue: "I'll tell him" } }] })).toMatchObject({ dialogue: "I'll tell him", escalate: true });
    expect(saidIn(null).dialogue).toBe("good game!");
  });
  it("counts what's used, nothing for a refusal, and doesn't know when it's cut off", async () => {
    const quiet = vi.spyOn(console, "error").mockImplementation(() => {});
    const asked = readAsked(JSON.stringify(hi));
    if (asked === null) throw new Error("not read");
    const tells = told(NPC_CONFIGS[0] ?? (() => { throw new Error("nobody"); })(), asked);
    const from = (get: () => Promise<Response>) => haiku("k", get)(tells);
    expect((await from(() => Promise.resolve(Response.json({ content: [{ type: "text", text: "hey" }], usage: { input_tokens: 100, output_tokens: 10 } })))).cost).toBe(costOf(100, 10));
    expect(await from(() => Promise.resolve(new Response("their words", { status: 400 })))).toEqual({ said: null, cost: 0 });
    expect(await from(() => Promise.reject(new Error("cut off")))).toEqual({ said: null, cost: null });
    expect(JSON.stringify(quiet.mock.calls)).not.toContain("their words");
    quiet.mockRestore();
  });
});
