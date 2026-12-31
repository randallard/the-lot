/**
 * 🧪 Where the counts are kept. The site's functions remember nothing between questions and there are many of them at once, so it has to be somewhere they share. Only counts go in, under
 * names nobody can be found by, and each is gone soon after it stops mattering.
 */
import type { Counts } from "./limits.js";
export type { Counts };

/** The counts one question adds to. */
export interface Tab { readonly mine: string; readonly here: string; readonly month: string }
export interface Store {
  /** Adds to all three at once, and says what they come to. */
  readonly add: (tab: Tab, questions: number, money: number) => Promise<Counts>;
  /** What they come to now. */
  readonly look: (tab: Tab) => Promise<Counts>;
}
const DAY = 24 * 60 * 60;
/** Past the end of the day and of the month, wherever in it they began. */
const KEEP = { day: 2 * DAY, month: 40 * DAY };

/** For trying it out, and the tests. */
export function inMemory(): Store {
  const counts = new Map<string, number>();
  const plus = (key: string, by: number): number => { const now = (counts.get(key) ?? 0) + by; counts.set(key, now); return now; };
  const add: Store["add"] = (tab, questions, money) => Promise.resolve({ mine: plus(tab.mine, questions), here: plus(tab.here, questions), spent: plus(tab.month, money) });
  return { add, look: (tab) => add(tab, 0, 0) };
}

const resultOf = (v: unknown): unknown => (typeof v === "object" && v !== null && "result" in v ? v.result : undefined);
/** A count it sent back. Anything else is a fault, and never a nought: that would let everybody through. */
function countIn(v: unknown): number {
  const n = v === null ? 0 : Number(v);
  if (v === undefined || !Number.isSafeInteger(n)) throw new Error("the store sent back something that isn't a count");
  return n;
}

/** Redis over HTTPS, as Upstash has it on Vercel. */
export function overHttps(url: string, token: string, get: typeof fetch = fetch): Store {
  const send = async (commands: readonly (readonly (string | number)[])[]): Promise<readonly unknown[]> => {
    const said = await get(`${url}/multi-exec`, { method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify(commands), signal: AbortSignal.timeout(4000) });
    const all: unknown = await said.json();
    if (!said.ok || !Array.isArray(all) || all.length !== commands.length) throw new Error(`the store said ${String(said.status)}`);
    return all.map(resultOf);
  };
  return {
    add: async (tab, questions, money) => {
      const [mine, here, spent] = await send([
        ["INCRBY", tab.mine, questions], ["INCRBY", tab.here, questions], ["INCRBY", tab.month, money],
        ["EXPIRE", tab.mine, KEEP.day], ["EXPIRE", tab.here, KEEP.day], ["EXPIRE", tab.month, KEEP.month],
      ]);
      return { mine: countIn(mine), here: countIn(here), spent: countIn(spent) };
    },
    look: async (tab) => {
      const [mine, here, spent] = await send([["GET", tab.mine], ["GET", tab.here], ["GET", tab.month]]);
      return { mine: countIn(mine), here: countIn(here), spent: countIn(spent) };
    },
  };
}

/** A name for somebody that can't be turned back into who they are, and is a different one tomorrow. */
export async function nameFor(who: string, day: string, secret: string): Promise<string> {
  const text = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", text.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const signed = await crypto.subtle.sign("HMAC", key, text.encode(`${day} ${who}`));
  return Array.from(new Uint8Array(signed).slice(0, 16), (b) => b.toString(16).padStart(2, "0")).join("");
}
