/**
 * 🧪 A question for NPC Ryan (2026-12-30, exploratory): who may ask, how much, and what he's told. `api/ask-ryan.ts` puts the real store and Claude behind it. Nothing anybody asks is kept
 * or logged here. If the counts can't be read, nobody's answered.
 */
import { BOOK } from "./book.js";
import { A_DAY, dayOf, LONGEST, mostFor, overBy, type Over } from "./limits.js";
import { nameFor, type Store, type Tab } from "./store.js";
import type { Model, Turn } from "./model.js";

/** `off` is that it isn't set up or can't be reached, and `wont` that he had no answer. */
export type Why = Over | "off" | "wont" | "unclear";
export interface Behind { readonly store: Store; readonly model: Model; /** For making names nobody can be found by. */ readonly secret: string; readonly now: () => Date }
interface Question { readonly question: string; readonly page: "squares" | "music"; readonly earlier: readonly { readonly q: string; readonly a: string }[]; readonly calls: readonly string[]; readonly set: readonly string[] }

const field = (v: unknown, key: string): unknown => (typeof v === "object" && v !== null && key in v ? (Reflect.get(v, key) as unknown) : undefined);
const text = (v: unknown, most: number): string | null => (typeof v === "string" && v.trim() !== "" && v.length <= most ? v.trim() : null);
/** The names of calls, or what the picture says: one line each. */
const names = (v: unknown): readonly string[] => (Array.isArray(v) ? v.slice(-LONGEST.calls) : []).flatMap((x: unknown) => { const t = text(x, LONGEST.call); return t === null || /[\r\n<>]/.test(t) ? [] : [t]; });

export function readQuestion(body: string): Question | null {
  if (body.length > LONGEST.body) return null;
  let v: unknown;
  try { v = JSON.parse(body); } catch { return null; }
  const question = text(field(v, "question"), LONGEST.question);
  const page = field(v, "page");
  if (question === null || (page !== "squares" && page !== "music")) return null;
  const was = field(v, "earlier");
  const earlier = (Array.isArray(was) ? was.slice(-LONGEST.earlier) : []).flatMap((x: unknown) => { const [q, a] = [text(field(x, "q"), LONGEST.question), text(field(x, "a"), LONGEST.answer)]; return q === null || a === null ? [] : [{ q, a }]; });
  return { question, page, earlier, calls: names(field(v, "calls")), set: names(field(v, "set")) };
}

export function turnsOf({ question, page, earlier, calls, set }: Question): readonly Turn[] {
  const here = [
    `They're on the ${page} page.`,
    ...(calls.length > 0 ? [`Called since home, some of it maybe still to dance: ${calls.join(", ")}.`] : []),
    ...(set.length > 0 ? [`${page === "music" ? "Their tune now" : "The set, once they've danced all that"}: ${set.join(", ")}.`] : []),
  ].join(" ");
  return [...earlier.flatMap(({ q, a }): readonly Turn[] => [{ role: "user", content: q }, { role: "assistant", content: a }]), { role: "user", content: `(${here})\n\n${question}` }];
}

const reply = (status: number, body: { readonly answer?: string; readonly why?: Why; readonly left?: number }): Response => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
/** Whether a page of this site sent it. A browser can't be made to lie about that, though a program can, and the limits are for those. */
export function fromHere(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (origin === null) return req.method === "GET" && req.headers.get("sec-fetch-site") === "same-origin";
  try { return new URL(origin).host === (req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? new URL(req.url).host); } catch { return false; }
}
async function tabOf(req: Request, { secret, now }: Behind): Promise<Tab | null> {
  const browser = req.headers.get("x-asker") ?? "";
  if (!/^[0-9a-f-]{36}$/.test(browser)) return null;
  const day = dayOf(now());
  const place = req.headers.get("x-real-ip") ?? "nowhere";
  const [mine, here] = await Promise.all([nameFor(`browser ${browser}`, day, secret), nameFor(`place ${place}`, day, secret)]);
  return { mine: `ask:${day}:${mine}`, here: `ask:${day}:${here}`, month: `ask:${day.slice(0, 7)}:spent` };
}
const leftOf = (mine: number): number => Math.max(0, A_DAY - mine);

export async function ask(req: Request, behind: Behind | null): Promise<Response> {
  if (req.method !== "POST" && req.method !== "GET") return reply(405, { why: "unclear" });
  if (!fromHere(req)) return reply(403, { why: "off" });
  if (behind === null) return reply(503, { why: "off" });
  const tab = await tabOf(req, behind);
  if (tab === null) return reply(400, { why: "unclear" });
  const { store, model } = behind;
  try {
    if (req.method === "GET") {
      const now = await store.look(tab);
      const over = overBy({ mine: now.mine + 1, here: now.here + 1, spent: now.spent + mostFor(BOOK.length) });
      return reply(200, { left: leftOf(now.mine), ...(over === null ? {} : { why: over }) });
    }
    const asked = readQuestion(await req.text());
    if (asked === null) return reply(400, { why: "unclear" });
    const turns = turnsOf(asked);
    const most = mostFor(BOOK.length + turns.reduce((n, t) => n + t.content.length, 0));
    // It's all taken before he's asked, so a hundred questions at once can't each find there's room.
    const counts = await store.add(tab, 1, most);
    const over = overBy(counts);
    if (over !== null) { await store.add(tab, -1, -most); return reply(429, { why: over, left: leftOf(counts.mine - 1) }); }
    const { text: answer, cost } = await model(BOOK, turns);
    // No answer isn't one of their ten. If nobody can say what it cost, it's counted as the most it could have.
    const { mine } = await store.add(tab, answer === null ? -1 : 0, cost === null ? 0 : cost - most).catch(() => counts);
    return answer === null ? reply(502, { why: "wont", left: leftOf(mine) }) : reply(200, { answer: answer.slice(0, LONGEST.answer), left: leftOf(mine) });
  } catch {
    console.error("ask-ryan: the counts can't be reached");
    return reply(503, { why: "off" });
  }
}
