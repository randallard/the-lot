/** What `#squares` tells the caller when a call wasn't taken, or the microphone won't go. */
import type { SquareCall } from "square-one";
import type { Note, Trouble } from "./calling-session";
import type { Heard } from "./floor-calls";

const TROUBLE: Readonly<Record<Trouble, string>> = {
  "none-here": "This browser can't listen for calls. Safari and Chrome can.",
  blocked: "The microphone is blocked. Reload the page, tap the microphone and choose Allow. If nothing asks, allow the microphone for this browser in your phone's settings.",
  "speech-off": "The microphone works, but turning speech into words is off. On an iPhone, turn on Dictation (Settings, General, Keyboard) and Speech Recognition for this browser, then tap the microphone.",
  offline: "Listening needs the internet. Check your connection, then tap the microphone.",
  stopped: "Listening stopped. Tap the microphone to start again.",
};

export const troubleSays = (note: Note | null): string | null => (note?.kind === "trouble" ? TROUBLE[note.trouble] : null);

export function noteSays(note: Note, say: (h: Heard) => string, saying: (call: SquareCall) => string): string {
  switch (note.kind) {
    case "not-here": return `${say(note.heard)} doesn't fit here. These do:`;
    case "not-danced": return `They don't know ${note.name} yet. These fit here:`;
    case "who": return `Say who: ${note.could.map(({ call }) => saying(call)).join(", ")}.`;
    case "no-call": return `Heard “${note.text}”, which isn't a call.`;
    case "trouble": return TROUBLE[note.trouble];
  }
}
