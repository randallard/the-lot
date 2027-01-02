/** 🧪 One line over a lesson's buttons while they call it out loud, to the music or not (2027-01-01): what's been heard, and under it the beats of what's being danced, with the tall one to start the next call on. */
import type { SquareCall } from "square-one";
import { Beats } from "../voice/CallingPanel";
import { pending, type Calling } from "../voice/calling-session";
import { noteSays } from "../voice/calling-words";
import { asCall, leftover, nameOf, type Heard } from "../voice/floor-calls";
import "./hearing.css";

export function Hearing({ session, beats, gone, covered, on, saying }: { readonly session: Calling; readonly beats: number; readonly gone: () => number; /** There's a call waiting already. */ readonly covered: boolean; /** The beat to start the next call on. */ readonly on: number; readonly saying: (call: SquareCall) => string }) {
  const say = (h: Heard): string => { const call = asCall(h); return call === null ? nameOf(h.id) : saying(call); };
  const { now, note } = session;
  const rest = now === null ? "" : leftover(now.text, now.calls).split(" ").slice(-5).join(" ");
  const forming = [...pending(session).map(say), ...(rest === "" ? [] : [rest])].join(", ");
  // There's no list under this one for it to point at, and trouble with the microphone is said somewhere else.
  const missed = note === null || note.kind === "trouble" ? null : noteSays(note, say, saying).replace(/ These( fit here| do)?:$/, "");
  return (
    <section className="hearing" aria-label="Calling by voice">
      <p role="status">{forming !== "" ? forming : missed ?? "Listening. Call anything you like"}</p>
      <Beats beats={beats} gone={gone} covered={covered} on={on} />
    </section>
  );
}
