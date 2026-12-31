/** An NPC's next line (ADR-0006, ADR-0082). Without a key and somewhere to count, no NPC answers. */
import { overHttps } from "./_ask/store.js";
import { chat, type Behind } from "./_npc/chat.js";
import { haiku } from "./_npc/model.js";

export const config = { runtime: "edge" };

function behind(): Behind | null {
  const { ANTHROPIC_API_KEY: key, KV_REST_API_URL: url, KV_REST_API_TOKEN: token } = process.env;
  if (!key || !url || !token) {
    console.error("npc-chat: needs ANTHROPIC_API_KEY, KV_REST_API_URL and KV_REST_API_TOKEN");
    return null;
  }
  return { store: overHttps(url, token), model: haiku(key), secret: token, now: () => new Date() };
}

export default function handler(req: Request): Promise<Response> {
  return chat(req, behind());
}
