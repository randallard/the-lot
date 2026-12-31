/**
 * 🧪 What NPC Ryan's answers may cost (Ryan, 2026-12-30: "$5 and 10 questions"). Money is in millionths of a dollar, so it's always whole numbers. Pure: the counts are kept
 * in `store.ts`, and what's done about them is in `ask.ts`.
 */
export const MODEL = "claude-haiku-5-5";
/** Millionths of a dollar a token, from Anthropic's price list of 2026-12: $0.10 in and $0.50 out a million, for a prompt of up to 100,000 tokens. Ours is never near that. A new model needs new ones. */
const PRICE = { in: 0.1, out: 0.5 };
export const MONTH_CAP = 5_000_000;
export const A_DAY = 10;
/** A dance hall shares one connection, so it has more; it's there for somebody who keeps clearing their browser. */
export const A_DAY_HERE = 100;
/** The most it can write, thinking included. */
export const MOST_OUT = 1024;

export const LONGEST = { question: 300, answer: 1200, body: 8000, earlier: 2, calls: 24, call: 60 } as const;

/** What it cost, rounded up. */
export const costOf = (tokensIn: number, tokensOut: number): number => Math.ceil(tokensIn * PRICE.in + tokensOut * PRICE.out);
/** More than it can cost, set aside before it's asked. English is about four characters a token, and this allows for one each. */
export const mostFor = (characters: number): number => costOf(characters, MOST_OUT);

/** The day where Ryan lives, so that a new one starts at night and not in the middle of a dance. */
export const dayOf = (at: Date): string => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles", year: "numeric", month: "2-digit", day: "2-digit" }).format(at);

/** The three counts, once this question's been added to each. */
export interface Counts { readonly mine: number; readonly here: number; readonly spent: number }
export type Over = "day" | "month";
/** Which limit that goes past, if any. The money's first: nobody can ask then. */
export const overBy = ({ mine, here, spent }: Counts): Over | null => (spent > MONTH_CAP ? "month" : mine > A_DAY || here > A_DAY_HERE ? "day" : null);
