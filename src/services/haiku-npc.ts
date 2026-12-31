import type { NpcConfig } from "../config/npcs";
import type { GameResults } from "./parse-results";
import type { ChatMessage } from "./chat-storage";
import { getEffectiveLevel } from "./enthusiasm";
import { getFriendlinessLevel } from "./npc-friendliness";
import { getMessageCount } from "./npc-sleep";
import { shouldWarn } from "../config/sleep";
import { isRecord, isString } from "./json-guards";

/**
 * The npc-chat reply: its `dialogue`, and whether Ryan's support tool fired (`escalate`). A reply
 * without dialogue is an error, so each caller falls back as it would for a failed request.
 */
async function readReply(response: Response): Promise<{ dialogue: string; escalate: boolean }> {
  if (!response.ok) throw new Error(`API error: ${response.status}`);
  const data: unknown = await response.json();
  if (!isRecord(data) || !isString(data.dialogue)) throw new Error("npc-chat reply has no dialogue");
  return { dialogue: data.dialogue, escalate: data.escalate === true };
}

/** The server cuts a message here too (`api/_npc/limits.ts`). */
const LONGEST = 1000;
export interface Line { role: "user" | "assistant"; content: string }
type About =
  | { kind: "chat"; messages: Line[]; sleepy: boolean }
  | { kind: "mood"; answer: string; intro: boolean; messages: Line[] }
  | { kind: "accept"; chose: "spaces-game" | "kings-cooking" | "npc-choice" }
  | { kind: "result"; winner: GameResults["winner"]; playerScore: number; opponentScore: number };

/** Asks for an NPC's next line. What they're told is written on the server (ADR-0082): this only says who, how they're getting on, and what's been said. */
export function askNpc(npcId: string, about: About): Promise<Response> {
  const said = "messages" in about ? { ...about, messages: about.messages.slice(-20).map((m) => ({ ...m, content: m.content.slice(0, LONGEST) })) } : about;
  return fetch("/api/npc-chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ npcId, energy: getEffectiveLevel(npcId), friendliness: getFriendlinessLevel(npcId), about: said }),
  });
}

export async function getNpcCommentary(
  npc: NpcConfig,
  results: GameResults,
): Promise<string> {
  try {
    const { winner, playerScore, opponentScore } = results;
    const response = await askNpc(npc.id, { kind: "result", winner, playerScore, opponentScore });
    return (await readReply(response)).dialogue;
  } catch {
    // Fall back to static personality strings
    if (results.winner === "incomplete") {
      return "no worries, we'll pick up where we left off later";
    } else if (results.winner === "player") {
      return npc.personality.loseReaction;
    } else if (results.winner === "opponent") {
      return npc.personality.winReaction;
    }
    return npc.personality.greeting;
  }
}

/**
 * Generate NPC's response when accepting a game.
 * playerChose: "spaces-game" = player picked Spaces Game
 * playerChose: "npc-choice" = player said "you choose"
 */
export async function getGameAcceptText(
  npc: NpcConfig,
  playerChose: "spaces-game" | "kings-cooking" | "npc-choice",
): Promise<{ dialogue: string; chosenGame: string }> {
  const response = await askNpc(npc.id, { kind: "accept", chose: playerChose });
  const { dialogue } = await readReply(response);
  const chosenGame = playerChose === "npc-choice" ? "spaces-game" : playerChose;
  return { dialogue, chosenGame };
}

export interface ChatResponse {
  text: string;
  escalate?: boolean;
}

export async function chatWithNpc(
  npc: NpcConfig,
  history: ChatMessage[],
): Promise<ChatResponse> {
  const messages = history.map((msg): Line => ({ role: msg.sender === "player" ? "user" : "assistant", content: msg.text }));
  const response = await askNpc(npc.id, { kind: "chat", messages, sleepy: shouldWarn(getMessageCount(npc.id)) });
  const { dialogue, escalate } = await readReply(response);
  return { text: dialogue, escalate };
}

/** Health check — GET returns 405 if the NPCs can talk, and 503 if it isn't set up. No API credits used. */
export async function checkChatServerHealth(): Promise<boolean> {
  try {
    const res = await fetch("/api/npc-chat", { method: "GET" });
    return res.status === 405; // "Method not allowed" = it's up
  } catch {
    return false;
  }
}
