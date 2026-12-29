/** The microphone behind `calling-session.ts`: starts and stops the recogniser, times the pauses, and hands on each call as it's taken. */
import { useCallback, useEffect, useEffectEvent, useRef, useState } from "react";
import type { Danced, SquareSet } from "square-one";
import { calling, NOT_CALLING, patience, pending, type Calling, type CallingAction, type Trouble } from "./calling-session";
import type { Offers } from "./floor-calls";
import { LANG, recognitionHere, type Recognition } from "./web-speech";

const TROUBLE: Readonly<Record<string, Trouble>> = { "not-allowed": "speech-off", "service-not-allowed": "speech-off", "audio-capture": "blocked", network: "offline", "language-not-supported": "none-here" };
/** Ending this soon after starting, this many times running, means it isn't going to work (ms). */
const [TOO_SOON, TOO_MANY] = [400, 5];

/** Only a page on https has `mediaDevices`; without it this is refused like any other. */
const openMicrophone = async (): Promise<MediaStream> => navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });

export function useCalling({ offers, standing, onCalls }: { offers: Offers; /** Where the set will be after everything in the line. */ standing: () => SquareSet; onCalls: (more: readonly Danced[]) => void }): { session: Calling; start: () => void; stop: () => void } {
  const [session, setSession] = useState(NOT_CALLING);
  const nowRef = useRef<Calling>(NOT_CALLING);
  const micRef = useRef<Recognition | null>(null);
  const send = useEffectEvent((action: CallingAction) => {
    const before = nowRef.current;
    const next = calling(offers)(before, action);
    nowRef.current = next;
    setSession(next);
    if ((action.type === "heard" || action.type === "still") && next.taken.length > before.taken.length) onCalls(next.taken.slice(before.taken.length));
  });
  const hear = useEffectEvent((text: string, final: boolean) => { send({ type: "heard", text, final, at: performance.now(), stand: standing() }); });
  const settle = useEffectEvent(() => { send({ type: "still", stand: standing() }); });
  /** The microphone, held open for as long as it's listening. */
  const [open, setOpen] = useState<MediaStream | null>(null);
  /** Which tap's answer is still wanted: whatever's allowed after a stop is given straight back. */
  const askRef = useRef(0);

  // The words have stood still. The recogniser sending the same ones again doesn't count as a change.
  const waiting = pending(session);
  const wait = waiting.length === 0 ? null : patience(waiting.at(-1));
  const text = session.now?.text;
  useEffect(() => {
    if (wait === null) return;
    const id = setTimeout(() => { settle(); }, wait);
    return () => { clearTimeout(id); };
  }, [wait, text]);

  useEffect(() => {
    if (open === null) return;
    const letGo = () => { open.getTracks().forEach((t) => { t.stop(); }); };
    const Mic = recognitionHere();
    const end = (trouble?: Trouble) => { send(trouble === undefined ? { type: "stop" } : { type: "stop", trouble }); setOpen(null); };
    if (Mic === undefined) { end("none-here"); return letGo; }
    let [began, soon] = [0, 0];
    const mic = new Mic();
    Object.assign(mic, { lang: LANG, continuous: true, interimResults: true, maxAlternatives: 1 });
    const begin = () => { began = performance.now(); try { mic.start(); } catch { end("stopped"); } };
    mic.onresult = (e) => {
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const result = e.results[i];
        if (result !== undefined) hear(result[0].transcript.trim(), result.isFinal);
      }
    };
    mic.onerror = ({ error }) => { const trouble = TROUBLE[error]; if (trouble !== undefined) end(trouble); };
    // Continuous recognition still ends by itself now and then.
    mic.onend = () => {
      if (micRef.current !== mic) return;
      soon = performance.now() - began < TOO_SOON ? soon + 1 : 0;
      if (soon >= TOO_MANY) end("stopped"); else begin();
    };
    // A phone takes the microphone away from a page nobody's looking at.
    const hidden = () => { if (document.hidden) end(); };
    document.addEventListener("visibilitychange", hidden);
    micRef.current = mic;
    send({ type: "start" });
    begin();
    return () => {
      micRef.current = null;
      document.removeEventListener("visibilitychange", hidden);
      mic.abort();
      letGo();
    };
  }, [open]);

  const trouble = useCallback((why: Trouble) => { const next = calling(() => [])(NOT_CALLING, { type: "stop", trouble: why }); nowRef.current = next; setSession(next); }, []);
  // Asked for in the tap itself. Started without this, a recogniser can be refused on a phone with nobody being asked (12-29 (9)).
  const start = useCallback(() => {
    if (recognitionHere() === undefined) { trouble("none-here"); return; }
    const ask = ++askRef.current;
    openMicrophone().then(
      (stream) => { if (ask === askRef.current) setOpen(stream); else stream.getTracks().forEach((t) => { t.stop(); }); },
      () => { if (ask === askRef.current) trouble("blocked"); },
    );
  }, [trouble]);
  return {
    session,
    start,
    stop: useCallback(() => { nowRef.current = NOT_CALLING; setSession(NOT_CALLING); askRef.current++; setOpen(null); }, []),
  };
}
