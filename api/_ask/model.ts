/** 🧪 Asking Claude, for one short answer. */
import Anthropic from "@anthropic-ai/sdk";
import { costOf, MODEL, MOST_OUT } from "./limits.js";

export interface Turn { readonly role: "user" | "assistant"; readonly content: string }
/** `cost` is what it came to, or null when nobody can say, and `text` is null when it wouldn't answer or didn't finish. */
export interface Answered { readonly text: string | null; readonly cost: number | null }
export type Model = (system: string, turns: readonly Turn[]) => Promise<Answered>;

export function claude(apiKey: string): Model {
  // Asked once: a second try could be paid for twice, and somebody's waiting.
  const client = new Anthropic({ apiKey, maxRetries: 0, timeout: 20_000 });
  return async (system, turns) => {
    try {
      const said = await client.messages.create({ model: MODEL, max_tokens: MOST_OUT, output_config: { effort: "low" }, system, messages: turns.map((t) => ({ ...t })) });
      const text = said.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("").trim();
      return { text: said.stop_reason === "end_turn" && text !== "" ? text : null, cost: costOf(said.usage.input_tokens, said.usage.output_tokens) };
    } catch (e) {
      // The names only: an error's own words can have the request in them.
      console.error("ask-ryan:", e instanceof Anthropic.APIError ? `${e.name} ${String(e.status ?? "")}` : "no answer");
      // Turned down, it isn't charged for. Cut off, it may have been.
      return { text: null, cost: e instanceof Anthropic.APIError && e.status !== undefined ? 0 : null };
    }
  };
}

/** For trying the page without spending anything. */
export const pretend: Model = (_, turns) => Promise.resolve({ text: `This is a pretend answer, so nothing was spent. You asked: “${turns.at(-1)?.content.split("\n").at(-1) ?? ""}”`, cost: 900 });
