/** Claude, as an NPC. By `fetch`, since Anthropic's package doesn't run at Vercel's edge. */
import { costOf, MODEL, MOST_OUT } from "./limits.js";
import { ESCALATE, RESPOND, type Told } from "./prompts.js";

export interface Said { readonly dialogue: string; readonly continues: boolean; readonly defaultReply: string; readonly defaultAction: string; readonly escalate: boolean }
/** `said` is `null` when Claude didn't answer, and `cost` when nobody can say what it came to. */
export type Model = (told: Told) => Promise<{ readonly said: Said | null; readonly cost: number | null }>;

const field = (v: unknown, key: string): unknown => (typeof v === "object" && v !== null && key in v ? (Reflect.get(v, key) as unknown) : undefined);
const str = (v: unknown): string | undefined => (typeof v === "string" ? v : undefined);

/** Everything that's sent, as it's sent. */
export const bodyFor = ({ system, turns, tool }: Told): string => JSON.stringify({
  model: MODEL, max_tokens: MOST_OUT, system, messages: turns,
  ...(tool === "respond" ? { tools: [RESPOND], tool_choice: { type: "tool", name: "respond" } } : {}),
  // He decides whether to.
  ...(tool === "escalate" ? { tools: [ESCALATE], tool_choice: { type: "auto" } } : {}),
});

export function saidIn(data: unknown): Said {
  const content = field(data, "content");
  const blocks: readonly unknown[] = Array.isArray(content) ? content : [];
  const tool = blocks.find((b) => field(b, "type") === "tool_use");
  const input = field(tool, "input");
  const said: Said = { dialogue: "good game!", continues: false, defaultReply: "", defaultAction: "chat", escalate: false };
  if (field(tool, "name") === "escalate_to_ryan" && input) return { ...said, dialogue: str(field(input, "dialogue")) ?? "let me pass that along to Ryan", escalate: true };
  if (!input) return { ...said, dialogue: str(field(blocks[0], "text")) ?? said.dialogue };
  return {
    ...said,
    dialogue: str(field(input, "dialogue")) ?? said.dialogue,
    continues: !!field(input, "continues"),
    defaultReply: str(field(input, "defaultReply")) ?? "",
    defaultAction: str(field(input, "defaultAction")) ?? "chat",
  };
}

export const haiku = (key: string, get: typeof fetch = fetch): Model => async (told) => {
  try {
    const response = await get("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01" },
      body: bodyFor(told),
      signal: AbortSignal.timeout(20_000),
    });
    // Only the number: what they said is never logged.
    if (!response.ok) { console.error(`npc-chat: Anthropic said ${String(response.status)}`); return { said: null, cost: 0 }; }
    const data: unknown = await response.json();
    const usage = field(data, "usage");
    const [tokensIn, tokensOut] = [field(usage, "input_tokens"), field(usage, "output_tokens")];
    return { said: saidIn(data), cost: typeof tokensIn === "number" && typeof tokensOut === "number" ? costOf(tokensIn, tokensOut) : null };
  } catch {
    console.error("npc-chat: no answer from Anthropic");
    return { said: null, cost: null };
  }
};
