/** 🧪 Asking NPC Ryan (2026-12-30, exploratory): what goes to the server and what comes back. `api/_ask/` answers. Nothing's sent until they've said it may be. */
export interface Asked { readonly q: string; readonly a: string }
export type Page = "squares" | "music";
/** What's on the page, which he's told along with the question. */
export interface Here { readonly page: Page; readonly calls: readonly string[]; readonly set: readonly string[] }
export type Why = "day" | "month" | "off" | "wont" | "unclear";
export interface Reply { readonly answer: string | null; readonly why: Why | null; /** How many more today, if it said. */ readonly left: number | null }

export const LONGEST = 300;
/** For things that only wait for a new day. */
export const isShut = (why: Why | null): boolean => why === "day" || why === "month" || why === "off";
export const SORRY: Readonly<Record<Why, string>> = {
  day: "That’s your questions for today. I’ll have more answers tomorrow!",
  month: "I’ve answered all the questions I can this month. My lessons still work.",
  off: "I can’t answer questions right now. My lessons still work.",
  wont: "I haven’t got an answer for that one. Try asking it another way?",
  unclear: "I didn’t catch that. Try asking it another way?",
};
export const TRY: Readonly<Record<Page, readonly string[]>> = {
  squares: ["How do I know it’s time for an Allemande Left?", "How far ahead should I call?", "What can I do when they’re out of sequence?"],
  music: ["Which key should I pick?", "What do the colors mean?", "How do I call to the tune I made?"],
};

const OK = "townage-ask-ryan";
const WHO = "townage-asker";
const load = (key: string): string | null => { try { return localStorage.getItem(key); } catch { return null; } };
const save = (key: string, value: string): void => { try { localStorage.setItem(key, value); } catch {} };
export const mayAsk = (): boolean => load(OK) === "yes";
export const sayYes = (): void => { save(OK, "yes"); };
let me: string | null = null;
/** A number for this browser, made up here, so that ten a day can be counted. */
function asker(): string {
  me ??= load(WHO);
  if (me === null) { me = crypto.randomUUID(); save(WHO, me); }
  return me;
}

const field = (v: unknown, key: string): unknown => (typeof v === "object" && v !== null && key in v ? (Reflect.get(v, key) as unknown) : undefined);
export function readReply(v: unknown): Reply {
  const [answer, why, left] = [field(v, "answer"), field(v, "why"), field(v, "left")];
  const known = typeof why === "string" && Object.hasOwn(SORRY, why) ? (why as Why /* cast: `SORRY` has a line for each `Why` and nothing else (ADR-0071) */) : null;
  const said = typeof answer === "string" && answer !== "" ? answer : null;
  return { answer: said, why: known, left: typeof left === "number" ? left : null };
}
const send = async (init: RequestInit): Promise<Reply> => {
  try {
    const said = await fetch("/api/ask-ryan", { ...init, headers: { "x-asker": asker(), ...(init.method === "POST" ? { "content-type": "application/json" } : {}) }, signal: AbortSignal.timeout(30_000) });
    return readReply(await said.json());
  } catch { return { answer: null, why: "off", left: null }; }
};
/** Whether there's any point in asking, before they've typed it all out. */
export const howMany = (): Promise<Reply> => send({ method: "GET" });
export async function askRyan(question: string, here: Here, earlier: readonly Asked[]): Promise<Reply> {
  const said = await send({ method: "POST", body: JSON.stringify({ question, ...here, earlier: earlier.slice(-2) }) });
  return said.answer === null && said.why === null ? { ...said, why: "off" } : said;
}
