/** 🧪 Where the buttons were, while NPC Ryan has them calling out loud (2026-12-30): what to say, if he's showing it, and what the phone's hearing. */
import type { SquareCall } from "square-one";
import { pending, type Calling } from "../voice/calling-session";
import { noteSays } from "../voice/calling-words";
import { asCall, leftover, nameOf, type Heard } from "../voice/floor-calls";

export function Aloud({ session, quiet, cue, saying }: { readonly session: Calling; /** He's saying what it heard, or why it can't. */ readonly quiet: boolean; /** The next call, to be read out, or null when there's nothing to read. */ readonly cue: string | null; readonly saying: (call: SquareCall) => string }) {
  const say = (h: Heard): string => { const call = asCall(h); return call === null ? nameOf(h.id) : saying(call); };
  const { now, note, on } = session;
  const rest = now === null ? "" : leftover(now.text, now.calls).split(" ").slice(-5).join(" ");
  const forming = [...pending(session).map(say), ...(rest === "" ? [] : [rest])].join(", ");
  // He says what's wrong with a microphone himself.
  const missed = note === null || note.kind === "trouble" ? null : noteSays(note, say, saying).replace(/ These( fit here| do)?:$/, "");
  return (
    <section className="guide-aloud" aria-label="Calling out loud">
      {cue !== null && <p className="guide-cue"><small>Say</small><b>{cue}</b></p>}
      {!quiet && <p className="guide-hears" role="status">{!on ? "Not listening" : forming !== "" ? forming : missed ?? "Listening"}</p>}
    </section>
  );
}
