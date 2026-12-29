/** 🧪 Everything that was called since it was last cleared, what was heard, and what became of it. */
import { useEffect, useRef, useState } from "react";
import type { SquareCall } from "square-one";
import type { Said } from "./calling-session";
import { becameSays, missSays, tallySays } from "./calling-words";
import type { Voice } from "./voice-profile";
import "./call-strip.css";

/** To the computer that's serving the page, if it takes them; otherwise it's a file on this device. */
async function save(said: readonly Said[], voice: Voice | null, saying: (call: SquareCall) => string): Promise<string> {
  const body = JSON.stringify({ format: "square-calls", version: 1, at: new Date().toISOString(), userAgent: navigator.userAgent, voice: voice === null ? null : { learned: voice.learned, lag: voice.lag, pause: voice.pause },
    said: said.map(({ words, at, how, became }) => ({ words, at: Math.round(at), how, became: became.kind, call: became.kind === "taken" ? saying(became.danced.call) : null, lead: became.kind === "taken" ? became.lead : null })) });
  try {
    const reply = await fetch("/__calls", { method: "POST", headers: { "content-type": "application/json" }, body });
    if (reply.ok && reply.headers.get("content-type")?.includes("json") === true) return "Sent to the computer.";
  } catch { /* There's no computer taking them. */ }
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([body], { type: "application/json" }));
  link.download = "square-calls.json";
  link.click();
  URL.revokeObjectURL(link.href);
  return "Saved as square-calls.json.";
}

export function CallsList({ said, voice, saying, onClear, onClose }: { said: readonly Said[]; voice: Voice | null; saying: (call: SquareCall) => string; onClear: () => void; onClose: () => void }) {
  const [told, setTold] = useState("");
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => { closeRef.current?.focus(); }, []);
  return (
    <div className="calls-list" role="dialog" aria-modal="true" aria-label="Your calls" onKeyDown={(e) => { if (e.key === "Escape") onClose(); }}>
      <h2>Your calls</h2>
      <p role="status">{told !== "" ? told : tallySays(said)}</p>
      <ol tabIndex={0} aria-label="Newest first">
        {[...said].reverse().map((x) => {
          const { became } = x;
          return became.kind === "taken"
            ? <li key={x.n}><b>{saying(became.danced.call)}</b><small>{becameSays(x)}</small></li>
            : <li key={x.n} className={became.kind === "talk" ? "" : "is-miss"}>{became.kind === "talk" ? <small>“{x.words}”, just talk</small> : <><b>{x.words}</b><small>{missSays(x, saying)}</small></>}</li>;
        })}
      </ol>
      <div className="calls-list-buttons">
        <button onClick={() => { void save(said, voice, saying).then(setTold); }}>Save the list</button>
        <button onClick={onClear}>Clear it</button>
        <button ref={closeRef} onClick={onClose}>Close</button>
      </div>
    </div>
  );
}
