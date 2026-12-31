/**
 * 🧪 Questions for NPC Ryan. It has a key of its own, from a workspace with its own limit at Anthropic, and never uses the one townage's NPCs talk with. Without that key and somewhere to
 * count, it answers nobody.
 */
import { ask, type Behind } from "./_ask/ask";
import { claude } from "./_ask/model";
import { overHttps } from "./_ask/store";

export const config = { runtime: "edge" };

function behind(): Behind | null {
  const { ASK_RYAN_API_KEY: key, KV_REST_API_URL: url, KV_REST_API_TOKEN: token } = process.env;
  if (!key || !url || !token) {
    console.error("ask-ryan: needs ASK_RYAN_API_KEY, KV_REST_API_URL and KV_REST_API_TOKEN");
    return null;
  }
  return { store: overHttps(url, token), model: claude(key), secret: token, now: () => new Date() };
}

export default function handler(req: Request): Promise<Response> {
  return ask(req, behind());
}
