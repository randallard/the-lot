/**
 * An NPC's next line: who may ask, and how much (ADR-0082). `api/npc-chat.ts` puts the real store and Claude behind it. What's said is never kept or logged here. If the
 * counts can't be read, no NPC answers, and the page has them reply with an emoji.
 */
import { getNpcById } from "../../src/config/npcs.js";
import { fromHere } from "../_ask/from-here.js";
import { dayOf } from "../_ask/limits.js";
import { nameFor, type Store, type Tab } from "../_ask/store.js";
import { LONGEST, mostFor, overBy } from "./limits.js";
import { bodyFor, type Model } from "./model.js";
import { told } from "./prompts.js";
import { readAsked } from "./read.js";

export interface Behind { readonly store: Store; readonly model: Model; /** For making names nobody can be found by. */ readonly secret: string; readonly now: () => Date }

const reply = (status: number, body: unknown, more: Readonly<Record<string, string>> = {}): Response =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ...more } });
const no = (status: number, error: string, more?: Readonly<Record<string, string>>): Response => reply(status, { error }, more);

async function tabOf(req: Request, { secret, now }: Behind): Promise<Tab> {
  const day = dayOf(now());
  const place = await nameFor(`place ${req.headers.get("x-real-ip") ?? "nowhere"}`, day, secret);
  return { mine: `npc:${day}:${place}`, here: `npc:${day}:all`, month: `npc:${day.slice(0, 7)}:spent` };
}

export async function chat(req: Request, behind: Behind | null): Promise<Response> {
  // Before anything else, since a GET is how the page asks whether they can talk: 405 is yes.
  if (behind === null) return no(503, "Not set up");
  if (req.method !== "POST") return no(405, "Method not allowed", { Allow: "POST" });
  if (!fromHere(req)) return no(403, "Not from this site");
  if (Number(req.headers.get("content-length") ?? 0) > 4 * LONGEST.body) return no(400, "Too long");
  const asked = readAsked(await req.text());
  const npc = asked === null ? undefined : getNpcById(asked.npcId);
  if (asked === null || npc === undefined) return no(400, "Can't be read");
  const { store, model } = behind;
  const tells = told(npc, asked);
  const most = mostFor(bodyFor(tells));
  try {
    const tab = await tabOf(req, behind);
    // It's all taken before it's asked, so a hundred at once can't each find there's room.
    const over = overBy(await store.add(tab, 1, most));
    if (over !== null) { await store.add(tab, -1, -most); return no(429, over === "month" ? "Enough for this month" : "Enough for today", { "Retry-After": "3600" }); }
    const { said, cost } = await model(tells);
    // If nobody can say what it cost, it's counted as the most it could have.
    if (cost !== null) await store.add(tab, 0, cost - most).catch(() => null);
    return said === null ? no(502, "Upstream API error") : reply(200, said);
  } catch {
    console.error("npc-chat: the counts can't be reached");
    return no(503, "Can't count");
  }
}
