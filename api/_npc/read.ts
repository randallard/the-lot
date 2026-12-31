/** What a page asks an NPC, read from whatever came in. Anything that isn't one of these is no question at all. Pure. */
import { LONGEST } from "./limits.js";
import type { Turn } from "./prompts.js";

export type About =
  | { readonly kind: "chat"; readonly messages: readonly Turn[]; readonly sleepy: boolean }
  /** What they said to "how are you doing today?", and what's been said since. */
  | { readonly kind: "mood"; readonly answer: string; readonly intro: boolean; readonly messages: readonly Turn[] }
  | { readonly kind: "accept"; readonly chose: "spaces-game" | "kings-cooking" | "npc-choice" }
  | { readonly kind: "result"; readonly winner: "player" | "opponent" | "tie" | "incomplete"; readonly playerScore: number; readonly opponentScore: number };
export interface Asked { readonly npcId: string; /** 0 to 5. */ readonly energy: number; /** -1 to 4. */ readonly friendliness: number; readonly about: About }

const field = (v: unknown, key: string): unknown => (typeof v === "object" && v !== null && Object.hasOwn(v, key) ? (Reflect.get(v, key) as unknown) : undefined);
/** Their words, cut if they go on. `null` if there aren't any. */
const words = (v: unknown): string | null => (typeof v === "string" && v.trim() !== "" ? v.slice(0, LONGEST.text) : null);
const within = (v: unknown, least: number, most: number, otherwise: number): number => (typeof v === "number" && Number.isFinite(v) ? Math.max(least, Math.min(most, Math.round(v))) : otherwise);
const oneOf = <T extends string>(v: unknown, all: readonly T[]): T | null => all.find((x) => x === v) ?? null;

/** The last of what's been said. `null` if any of it isn't something somebody said. */
function turnsIn(v: unknown): readonly Turn[] | null {
  if (!Array.isArray(v)) return null;
  const turns: Turn[] = [];
  for (const x of v.slice(-LONGEST.turns) as readonly unknown[]) {
    const role = oneOf(field(x, "role"), ["user", "assistant"] as const);
    const content = words(field(x, "content"));
    if (role === null || content === null) return null;
    turns.push({ role, content });
  }
  return turns;
}

function aboutIn(v: unknown): About | null {
  switch (field(v, "kind")) {
    case "chat": {
      const messages = turnsIn(field(v, "messages"));
      return messages === null || messages.length === 0 ? null : { kind: "chat", messages, sleepy: field(v, "sleepy") === true };
    }
    case "mood": {
      const [answer, messages] = [words(field(v, "answer")), turnsIn(field(v, "messages") ?? [])];
      return answer === null || messages === null ? null : { kind: "mood", answer, intro: field(v, "intro") === true, messages };
    }
    case "accept": {
      const chose = oneOf(field(v, "chose"), ["spaces-game", "kings-cooking", "npc-choice"] as const);
      return chose === null ? null : { kind: "accept", chose };
    }
    case "result": {
      const winner = oneOf(field(v, "winner"), ["player", "opponent", "tie", "incomplete"] as const);
      const [playerScore, opponentScore] = [field(v, "playerScore"), field(v, "opponentScore")];
      return winner === null || typeof playerScore !== "number" || typeof opponentScore !== "number" ? null : { kind: "result", winner, playerScore, opponentScore };
    }
    default: return null;
  }
}

export function readAsked(body: string): Asked | null {
  if (body.length > LONGEST.body) return null;
  let v: unknown;
  try { v = JSON.parse(body); } catch { return null; }
  const [npcId, about] = [field(v, "npcId"), aboutIn(field(v, "about"))];
  return typeof npcId !== "string" || about === null ? null : { npcId, energy: within(field(v, "energy"), 0, 5, 3), friendliness: within(field(v, "friendliness"), -1, 4, 0), about };
}
