/**
 * 🧪 Questions for NPC Ryan. It has a key of its own, from a workspace with its own limit at Anthropic, and never uses the one townage's NPCs talk with. Without that key and somewhere to
 * count, it answers nobody.
 */
import { ask, type Behind } from "./_ask/ask.js";
import { claude } from "./_ask/model.js";
import { overHttps } from "./_ask/store.js";

// On Node, and not at the edge as the others are: Vercel won't have Anthropic's package there. The names it imports end in `.js` because Node looks for the file as it's built.
export const config = { maxDuration: 30 };

function behind(): Behind | null {
  const { ASK_RYAN_API_KEY: key, KV_REST_API_URL: url, KV_REST_API_TOKEN: token } = process.env;
  if (!key || !url || !token) {
    console.error("ask-ryan: needs ASK_RYAN_API_KEY, KV_REST_API_URL and KV_REST_API_TOKEN");
    return null;
  }
  return { store: overHttps(url, token), model: claude(key), secret: token, now: () => new Date() };
}

const answer = (req: Request): Promise<Response> => ask(req, behind());
/** How many they've left today, and a question. */
export { answer as GET, answer as POST };
