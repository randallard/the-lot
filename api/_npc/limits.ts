/**
 * What the NPCs' talk may cost (ADR-0082). Money is in millionths of a dollar, so it's always whole numbers. Pure: the counts are kept in `../_ask/store.ts`,
 * and what's done about them is in `chat.ts`.
 */
import type { Counts } from "../_ask/store.js";

export const MODEL = "claude-haiku-4-5-20251001";
/** Millionths of a dollar a token: $1 in and $5 out a million, from Anthropic's price list of 2026-12. A new model needs new ones. */
const PRICE = { in: 1, out: 5 };
/** The most an NPC can say, in tokens. */
export const MOST_OUT = 200;
/** For everybody together, in a month. */
export const MONTH_CAP = 5_000_000;
/** From one connection in a day. A household or a school shares one. */
export const A_DAY_HERE = 200;
/** From everybody in a day, so that one bad day can't use up the month. */
export const A_DAY_ALL = 500;
/** `text` is one message, in characters: longer is cut. `turns` is how far back they remember. `body` is everything that's sent. */
export const LONGEST = { body: 60_000, text: 1000, turns: 20 } as const;

export const costOf = (tokensIn: number, tokensOut: number): number => Math.ceil(tokensIn * PRICE.in + tokensOut * PRICE.out);
/** What the tools add that isn't in our own text: Anthropic's instructions for using them. */
const TOOLS = 1000;
/** More than it can cost, set aside before it's asked. A token is never less than a byte. */
export const mostFor = (sent: string): number => costOf(new TextEncoder().encode(sent).length + TOOLS, MOST_OUT);

export type Over = "day" | "month";
/** Which limit that goes past, if any. `mine` is the connection's, and `here` is everybody's. */
export const overBy = ({ mine, here, spent }: Counts): Over | null => (spent > MONTH_CAP ? "month" : mine > A_DAY_HERE || here > A_DAY_ALL ? "day" : null);
