import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { readAsked } from "../../api/_npc/read.js";
import { CHAT_REQUEST } from "../../scripts/daily-check/checks";
import { NPC_CONFIGS } from "../config/npcs";
import { askNpc, chatWithNpc, getGameAcceptText, getNpcCommentary } from "./haiku-npc";

/** The page and the server's function each say what a question looks like. This holds them together. */
describe("what the page asks", () => {
  const sent: string[] = [];
  beforeEach(() => {
    sent.length = 0;
    vi.stubGlobal("fetch", vi.fn((_: string, init: RequestInit) => { sent.push(init.body as string /* cast: `askNpc` sends a string (ADR-0071) */); return Promise.resolve(Response.json({ dialogue: "yo" })); }));
  });
  afterEach(() => { vi.unstubAllGlobals(); });
  const npc = NPC_CONFIGS[0];
  if (npc === undefined) throw new Error("nobody");

  it("is what the server reads, for each kind", async () => {
    await chatWithNpc(npc, Array.from({ length: 30 }, (_, i) => ({ id: String(i), sender: i % 2 === 0 ? "player" as const : "npc" as const, text: "x".repeat(5000), timestamp: i })));
    await getGameAcceptText(npc, "npc-choice");
    await getNpcCommentary(npc, { sessionId: "s", npcId: npc.id, playerScore: 3, opponentScore: 1, winner: "player", rounds: [] });
    await askNpc(npc.id, { kind: "mood", answer: "Hi, I'm good", intro: true, messages: [{ role: "assistant", content: "nice" }, { role: "user", content: "you?" }] });
    expect(sent.map((s) => readAsked(s)?.about.kind)).toEqual(["chat", "accept", "result", "mood"]);
  });
  it("is what the daily check asks too", () => {
    expect(readAsked(JSON.stringify(CHAT_REQUEST))?.about.kind).toBe("chat");
  });
});
