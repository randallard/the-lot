/** What `#squares` tells the caller when a call wasn't taken, or the microphone won't go. */
import type { SquareCall } from "square-one";
import { formationName } from "../dance/fasr-words";
import type { Note, Said, Trouble } from "./calling-session";
import { asCall, nameOf, type Heard } from "./floor-calls";
import { early, onTheBeat } from "./lead";
import { score, TEN, type Teaching } from "./teaching";

const TROUBLE: Readonly<Record<Trouble, string>> = {
  "none-here": "This browser can't listen for calls. Safari and Chrome can.",
  blocked: "The microphone is blocked. Reload the page, tap the microphone and choose Allow. If nothing asks, allow the microphone for this browser in your phone's settings.",
  "speech-off": "The microphone works, but turning speech into words is off. On an iPhone, turn on Dictation (Settings, General, Keyboard) and Speech Recognition for this browser, then tap the microphone.",
  offline: "Listening needs the internet. Check your connection, then tap the microphone.",
  stopped: "Listening stopped. Tap the microphone to start again.",
};

export const troubleSays = (note: Note | null): string | null => (note?.kind === "trouble" ? TROUBLE[note.trouble] : null);

export function noteSays(note: Note, say: (h: Heard) => string, saying: (call: SquareCall) => string, whyNot: (id: string) => string | null = () => null): string {
  switch (note.kind) {
    case "not-here": {
      // Not one these dancers know, and that's why, whether or not it would fit.
      const why = whyNot(note.heard.id);
      if (why !== null) return `${say(note.heard)} ${why}. These fit here:`;
      return `${say(note.heard)} doesn't fit here. These do:`;
    }
    case "not-danced": return `They don't know ${note.name} yet. These fit here:`;
    case "who": return `Say who: ${note.could.map(({ call }) => saying(call)).join(", ")}.`;
    case "no-call": return `Heard “${note.text}”, which isn't a call.`;
    case "trouble": return TROUBLE[note.trouble];
  }
}

const listed = (names: readonly string[]): string => (names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names.at(-1) ?? ""}`);
/** How the ten calls went, and what would help. */
export function taughtSays(s: Teaching): string {
  const { first, now, asked } = score(s);
  if (asked === 0) return "Nothing was said, so there's nothing to learn from.";
  const names = [...new Set(s.learned.map((l) => TEN.find((p) => p.id === l.id)?.say ?? l.id))];
  const missed = asked - now;
  return [
    `It heard ${String(first)} of ${String(asked)} the first time.`,
    names.length > 0 ? `It learned how your phone writes ${listed(names)}.` : "",
    missed > 0 ? `It still misses ${missed === 1 ? "one" : String(missed)}. A quieter room or a headset may help.` : first < asked ? "Now it should hear them all." : "It hears you fine as you are.",
  ].filter((x) => x !== "").join(" ");
}

/** Why something that was said wasn't taken, in a few words. */
export function missSays({ became }: Said, saying: (call: SquareCall) => string): string {
  switch (became.kind) {
    case "not-here": {
      const call = asCall(became.heard);
      const name = call === null ? nameOf(became.heard.id) : saying(call);
      return became.formation === null ? `${name} doesn't fit there` : `${name} doesn't fit ${formationName(became.formation).toLowerCase()}`;
    }
    case "not-danced": return `They don't know ${became.name}`;
    case "who": return "It needs who: boys, girls, centers or ends";
    case "nearly": return `Like ${nameOf(became.like)}, but not close enough`;
    case "talk": case "taken": return "";
  }
}
/** The same in a word or two, for the strip: the line under the marks says the rest. */
export const MISSED: Readonly<Record<Said["became"]["kind"], string>> = { "not-here": "doesn't fit", "not-danced": "not known yet", who: "say who", nearly: "not sure", talk: "", taken: "" };
/** What to say about a call that was taken. */
export function becameSays({ words, how, became }: Said): string {
  if (became.kind !== "taken") return "";
  const { lead, back } = became;
  return [
    how === "spelled" ? "" : `Heard as “${words}”.`,
    back ? "Taken back." : "",
    lead !== null && onTheBeat(lead) ? "★ On the beat." : "",
    lead !== null && early(lead) !== "no" ? `${String(Math.round(lead.ahead))} beats ahead.` : "",
  ].filter((x) => x !== "").join(" ");
}
export function tallySays(said: readonly Said[]): string {
  const of = (kind: Said["became"]["kind"]) => said.filter((x) => x.became.kind === kind).length;
  const [taken, talk] = [of("taken"), of("talk")];
  const missed = said.length - taken - talk;
  const far = said.filter((x) => x.became.kind === "taken" && x.became.lead !== null && early(x.became.lead) !== "no").length;
  if (said.length === 0) return "Nothing's been called by voice yet.";
  return `${String(taken)} taken, ${String(missed)} missed${far > 0 ? `, ${String(far)} given too early` : ""}.`;
}
/** Too far ahead, once there's more than one waiting. */
export const aheadSays = (by: number): string => `You're ${String(by)} beats ahead. Let them catch up.`;
