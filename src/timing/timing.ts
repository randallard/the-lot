/**
 * 🧪 **When to start saying a call** (2026-12-30, exploratory). CALLERLAB's timing handout (1994) has three parts to it: saying the call, about 2 beats; the
 * dancers' warning, 2 to 4 beats counted from the first word; and the dancing. So the last word falls on the beat before they step, and beat 1 of the music is
 * the dancers' and not the caller's. Rich Reel's notes have the last word 1 or 2 beats ahead, and 3 or 4 for a call that's harder. Pure.
 *
 * The floor's stars go by the same rule (`voice/lead.ts`). `voice/when-to-call.ts` is something else: it leaves time for a phone to hear the call as well.
 */
export interface Step {
  readonly name: string;
  /** What's said on each beat. */
  readonly words: readonly string[];
  readonly beats: number;
  /** Danced without being called: the promenade after a Right and Left Grand. */
  readonly auto: boolean;
  /** Dancers want longer to think about it. */
  readonly hard: boolean;
}
/** Said with the word after them. */
const LIGHT: ReadonlySet<string> = new Set(["and", "the", "a", "your", "to"]);
/** The least warning, the most beats any call's said in, and how much sooner a harder one is best started. */
export const [WARNING, MOST_WORDS, SOONER] = [2, 4, 2];
/** Beats in a phrase of the music, and how many go by before the first call's danced. */
export const [PHRASE, INTRO] = [8, 16];
/** Half a beat late is still in time. Sooner than this and they're hurried (beats). */
export const [LATE, EARLY] = [0.5, 1.5];

/** A strong word to a beat, as the handout's chart sets them out: Heads, Lead, Right; Chain, Down, the Line. */
export function wordsOn(name: string): readonly string[] {
  const out: string[] = [];
  let light = "";
  for (const word of name.replace(/,/g, "").split(" ")) {
    if (LIGHT.has(word.toLowerCase())) { light += `${word} `; continue; }
    out.push(light + word);
    light = "";
  }
  while (out.length > MOST_WORDS) out.push(`${out.splice(-2, 1)[0] ?? ""} ${out.pop() ?? ""}`);
  return out;
}
/** Beats from starting to say it to their stepping off. */
export const leadOf = ({ words }: Pick<Step, "words">): number => Math.max(WARNING, words.length);

/** How far ahead of the end of what they're dancing a call may be started (beats): any later and they'd wait, any sooner and they're hurried. In between is `best`. */
export interface Moment { readonly least: number; readonly best: number; readonly most: number }
export function momentFor(step: Pick<Step, "words" | "hard">): Moment {
  const lead = leadOf(step);
  const best = lead + (step.hard ? SOONER : 0);
  return { least: lead - LATE, best, most: best + EARLY };
}

export interface Placed {
  readonly step: Step;
  readonly n: number;
  /** The first call of a dance, from home. */
  readonly first: boolean;
  /** The best beat to start saying it on. */
  readonly target: number;
  /** When it was said, or null if it hasn't been. */
  readonly at: number | null;
  readonly start: number;
  readonly end: number;
  /** How long they stood still for it. */
  readonly wait: number;
}
const nextPhrase = (beat: number): number => Math.ceil(beat / PHRASE - 1e-9) * PHRASE;

/** Every call from the first until `until`, round and round: where it was said, or where it's best said, and when it's danced. Nobody dances a call before it's been said. */
export function layOut(steps: readonly Step[], said: readonly number[], now: number, until: number): readonly Placed[] {
  const out: Placed[] = [];
  let [ready, spoken, calls] = [INTRO, 0, 0];
  for (let n = 0; steps.length > 0 && (ready < until || calls < said.length); n++) {
    const step = steps[n % steps.length];
    if (step === undefined) break;
    const first = n % steps.length === 0;
    if (step.auto) { out.push({ step, n, first, target: ready, at: null, start: ready, end: ready + step.beats, wait: 0 }); ready += step.beats; continue; }
    const lead = leadOf(step);
    const back = lead + (step.hard ? SOONER : 0);
    const at = said[calls++] ?? null;
    let off = first ? nextPhrase(ready) : ready;
    // At home they've time to wait for the music, so a call that's missed is best said for the next phrase.
    if (first) while (Math.max(off - back, spoken) < (at ?? now) - LATE - (at === null ? 0 : PHRASE / 2)) off += PHRASE;
    const target = Math.max(off - back, spoken);
    const from = at ?? Math.max(target, now);
    const start = Math.max(first && at === null ? off : ready, Math.ceil(from + lead - LATE - 1e-9));
    out.push({ step, n, first, target, at, start, end: start + step.beats, wait: first ? 0 : start - ready });
    spoken = from + step.words.length;
    ready = start + step.beats;
  }
  return out;
}
/** The one to say next, once there's nothing left to say before it. */
export const upNext = (placed: readonly Placed[]): Placed | undefined => placed.find((p) => p.at === null && !p.step.auto);
/** Whether it can be said yet: not over the one before, or before that's begun. */
export function maySay(placed: readonly Placed[], now: number): boolean {
  const next = upNext(placed);
  if (next === undefined) return false;
  const before = placed[placed.indexOf(next) - 1];
  return before === undefined || now >= (before.at === null ? before.start : before.at + before.step.words.length) - 0.25;
}
/** Which beat of eight, counted as a caller counts. */
export const countOf = (beat: number): number => (((Math.floor(beat) % PHRASE) + PHRASE) % PHRASE) + 1;

export type How = "on" | "early" | "late" | "off";
export function howWas({ first, target, at, start, wait }: Placed): How | null {
  if (at === null) return null;
  if (first) return start % (PHRASE / 2) === 0 ? "on" : "off";
  return wait > 0 ? "late" : target - at > EARLY ? "early" : "on";
}
const beats = (n: number): string => `${String(n)} ${n === 1 ? "beat" : "beats"}`;
export function saysHow(p: Placed, before: string | null): string {
  const how = howWas(p);
  const by = p.target - (p.at ?? p.target);
  return how === null ? "" : how === "off" ? `They stepped off on beat ${String(countOf(p.start))}. Aim for beat 1.`
    : how === "late" ? `They waited ${beats(p.wait)}. Start sooner.`
    : how === "early" ? `${beats(Math.round(by))} early. ${before === null ? "They’re still dancing the last one." : `They’re still busy with ${before}.`}`
    : by >= LATE && !p.first ? "A little early, which is fine." : "Right on time.";
}
/** One said in time gets a star. From home there's nobody to be ahead of, so the first has none, as on the floor. */
export const hasStar = (p: Placed): boolean => !p.first && howWas(p) === "on";
/** One time round, when it's over. */
export function saysRound(round: readonly Placed[]): string {
  const said = round.filter((p) => p.at !== null && !p.first);
  const how = said.map(howWas);
  const [on, late, early] = (["on", "late", "early"] as const).map((k) => how.filter((h) => h === k).length) as [number, number, number] /* cast: three in, three out (ADR-0071) */;
  return `Home, with ${on === said.length ? `all ${String(on)} stars!` : `${String(on)} of ${String(said.length)} stars. ${late > early ? "Start a little sooner." : early > late ? "Give them a little longer." : "Keep going."}`}`;
}

/** A stretch of beats, a piece for each line of the page it's on. */
export interface Piece { readonly row: number; readonly from: number; readonly to: number; readonly opens: boolean; readonly closes: boolean }
export function pieces(from: number, to: number): readonly Piece[] {
  const out: Piece[] = [];
  for (let row = Math.floor(from / PHRASE); row * PHRASE < to - 1e-9; row++) {
    const [a, b] = [Math.max(from, row * PHRASE), Math.min(to, (row + 1) * PHRASE)];
    if (b > a) out.push({ row, from: a - row * PHRASE, to: b - row * PHRASE, opens: a === from, closes: b === to });
  }
  return out;
}
