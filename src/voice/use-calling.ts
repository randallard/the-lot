/** The microphone behind `calling-session.ts`: starts and stops the recogniser, times the pauses, and hands on each call as it's taken. */
import { useCallback, useEffect, useEffectEvent, useRef, useState } from "react";
import type { Danced, SquareSet } from "square-one";
import { calling, NOT_CALLING, patience, pending, type Calling, type CallingAction, type Trouble } from "./calling-session";
import type { Offers } from "./floor-calls";
import { letGo, listen, openMicrophone } from "./listen";
import type { Voice } from "./voice-profile";
import { recognitionHere } from "./web-speech";

export function useCalling({ offers, voice, standing, onCalls }: { offers: Offers; /** What it's learned about whoever's calling. */ voice: Voice | null; /** Where the set will be after everything in the line. */ standing: () => SquareSet; onCalls: (more: readonly Danced[]) => void }): { session: Calling; start: () => void; stop: () => void; /** The microphone wouldn't go for somebody else on the page. */ fail: (why: Trouble) => void } {
  const [session, setSession] = useState(NOT_CALLING);
  const nowRef = useRef<Calling>(NOT_CALLING);
  const send = useEffectEvent((action: CallingAction) => {
    const before = nowRef.current;
    const next = calling(offers, voice?.learned)(before, action);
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
  const wait = waiting.length === 0 ? null : patience(waiting.at(-1), voice?.pause);
  const text = session.now?.text;
  useEffect(() => {
    if (wait === null) return;
    const id = setTimeout(() => { settle(); }, wait);
    return () => { clearTimeout(id); };
  }, [wait, text]);

  const begin = useEffectEvent(() => { send({ type: "start" }); });
  const over = useEffectEvent((why?: Trouble) => { send(why === undefined ? { type: "stop" } : { type: "stop", trouble: why }); setOpen(null); });
  useEffect(() => {
    if (open === null) return;
    begin();
    const end = listen({ onText: (text, final) => { hear(text, final); }, onEnd: (why) => { over(why); } });
    return () => { end(); letGo(open); };
  }, [open]);

  const trouble = useCallback((why: Trouble) => { const next = calling(() => [])(NOT_CALLING, { type: "stop", trouble: why }); nowRef.current = next; setSession(next); }, []);
  // Asked for in the tap itself. Started without this, a recogniser can be refused on a phone with nobody being asked (12-29 (9)).
  const start = useCallback(() => {
    if (recognitionHere() === undefined) { trouble("none-here"); return; }
    const ask = ++askRef.current;
    openMicrophone().then(
      (stream) => { if (ask === askRef.current) setOpen(stream); else letGo(stream); },
      () => { if (ask === askRef.current) trouble("blocked"); },
    );
  }, [trouble]);
  return {
    session,
    start,
    fail: trouble,
    stop: useCallback(() => { nowRef.current = NOT_CALLING; setSession(NOT_CALLING); askRef.current++; setOpen(null); }, []),
  };
}
