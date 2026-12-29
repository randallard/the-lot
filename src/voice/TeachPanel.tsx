/** 🧪 Teaching it a voice, in the call buttons' place: ten calls, one at a time, then what it learned and whose voice it is. */
import { useEffect, useEffectEvent, useReducer, useRef, useState } from "react";
import type { Trouble } from "./calling-session";
import { hearQuiet, letGo, listen, openMicrophone } from "./listen";
import { asking, heardNow, NOT_TAUGHT, score, teach, TEN, voiceOf, type Teaching } from "./teaching";
import { taughtSays } from "./calling-words";
import type { Voice } from "./voice-profile";
import "./calling-panel.css";

/** How long nothing more has to come before a go is over, if the call's been heard, and if it hasn't (ms). */
const [ENOUGH, ENOUGH_IF_NOT] = [1200, 2500];

export function TeachPanel({ name, onDone, onStop }: { /** Who was calling last, to begin with. */ name: string; onDone: (voice: Voice) => void; onStop: (trouble?: Trouble) => void }) {
  const [s, dispatch] = useReducer(teach, NOT_TAUGHT);
  const prompt = asking(s);
  const over = prompt === null;
  const stop = useEffectEvent((trouble?: Trouble) => { onStop(trouble); });
  const [open, setOpen] = useState<MediaStream | null>(null);
  const goneRef = useRef(false);
  useEffect(() => { goneRef.current = false; return () => { goneRef.current = true; }; }, []);
  const start = () => {
    openMicrophone().then((stream) => { if (goneRef.current) letGo(stream); else setOpen(stream); }, () => { if (!goneRef.current) onStop("blocked"); });
  };
  useEffect(() => {
    if (over || open === null) return;
    const ends = [
      hearQuiet(open, (at) => { dispatch({ type: "quiet", at }); }),
      listen({ onText: (text, final) => { dispatch({ type: "wrote", text, final, at: performance.now() }); }, onEnd: (trouble) => { stop(trouble); } }),
    ];
    // Let go of as soon as the last call's done, not when the panel closes.
    return () => { ends.forEach((end) => { end(); }); letGo(open); };
  }, [over, open]);
  const text = s.results.at(-1)?.text;
  const heard = text !== undefined && heardNow(s);
  useEffect(() => {
    if (text === undefined) return;
    const id = setTimeout(() => { dispatch({ type: "still", at: performance.now() }); }, heard ? ENOUGH : ENOUGH_IF_NOT);
    return () => { clearTimeout(id); };
  }, [text, heard]);
  if (prompt === null) return <Taught s={s} name={name} onDone={onDone} onStop={() => { onStop(); }} />;
  if (open === null) return (
    <section className="calling" aria-label="Teaching it your voice">
      <p className="teach-learned">Phones write each voice down differently. Say ten calls, one at a time, and it learns how yours comes out. What it learns stays on this device.</p>
      <div className="teach-buttons">
        <button className="is-main" onClick={start}>Start</button>
        <button onClick={() => { onStop(); }}>Not now</button>
      </div>
    </section>
  );
  const wrote = s.again ? s.tries.at(-1)?.text : undefined;
  return (
    <section className="calling" aria-label="Teaching it your voice">
      <p className="calling-note" role="status">{wrote === undefined ? `Call ${String(s.at + 1)} of ${String(TEN.length)}. Say it the way you'd call it:` : `It wrote “${wrote}”. Say it once more:`}</p>
      <p className="calling-words">{prompt.say}</p>
      <p className={`teach-wrote${heard ? "" : " is-forming"}`}>{text ?? "Listening"}</p>
      <div className="teach-marks" aria-hidden="true">{TEN.map((c, i) => <i key={c.say} className={i < s.at ? "is-done" : i === s.at ? "is-now" : ""} />)}</div>
      <div className="teach-buttons">
        <button onClick={() => { dispatch({ type: "skip" }); }}>Skip this one</button>
        <button onClick={() => { onStop(); }}>Stop</button>
      </div>
    </section>
  );
}

function Taught({ s, name: before, onDone, onStop }: { s: Teaching; name: string; onDone: (voice: Voice) => void; onStop: () => void }) {
  const [name, setName] = useState(before);
  const none = score(s).asked === 0;
  return (
    // At the top of the screen, its own place left empty: a phone's keyboard covers the bottom, and this page doesn't scroll.
    <div className="calling"><form className="teach-done" aria-label="What it learned" onSubmit={(e) => { e.preventDefault(); if (name.trim() !== "") onDone(voiceOf(s, name.trim())); }}>
      <p className="teach-learned" role="status">{taughtSays(s)}</p>
      {!none && <label className="teach-name">Whose voice?<input value={name} maxLength={24} autoComplete="off" onChange={(e) => { setName(e.target.value); }} /></label>}
      <div className="teach-buttons">
        {!none && <button type="submit" className="is-main" disabled={name.trim() === ""}>Save and call</button>}
        <button type="button" onClick={onStop}>{none ? "Close" : "Don't save"}</button>
      </div>
    </form></div>
  );
}
