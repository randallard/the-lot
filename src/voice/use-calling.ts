/** The microphone behind `calling-session.ts`: starts and stops the recogniser, times the pauses, and hands on each call as it's taken. */
import { useCallback, useEffect, useEffectEvent, useRef, useState } from "react";
import type { Danced, SquareCall, SquareSet, Who } from "square-one";
import type { Moment } from "../timing/timing";
import { calling, NOT_CALLING, patience, pending, type Calling, type CallingAction, type Trouble } from "./calling-session";
import type { Offers } from "./floor-calls";
import { hearSyllables, letGo, listen, openMicrophone } from "./listen";
import { onTheBeat, type Floor, type Lead } from "./lead";
import type { Voice } from "./voice-profile";
import { LAG_MS } from "./when-to-call";
import { recognitionHere } from "./web-speech";

export function useCalling({ offers, turn, length, moment, floor, voice, standing, onCalls, onSyllable }: { /** Something was said, and when each syllable of it landed (ms), a moment after. */ onSyllable?: (at: number) => void; offers: Offers; /** Whose turn it still is, heads' or sides'. */ turn: (at: SquareSet) => Who | null; /** How long a call takes from there (beats). */ length: (from: SquareSet, danced: Danced) => number; /** When it's best to start saying one, and in how many beats. */ moment: (call: SquareCall) => Moment & { readonly words: number }; /** Where the dancers have got to. */ floor: () => Floor; /** What it's learned about whoever's calling. */ voice: Voice | null; /** Where the set will be after everything in the line. */ standing: () => SquareSet; onCalls: (calls: readonly Danced[], /** Those said right on the beat. */ onBeat: readonly Danced[], /** How far ahead each was. */ leads: readonly (Lead | null)[]) => void }): { session: Calling; start: () => void; stop: () => void; /** The microphone wouldn't go for somebody else on the page. */ fail: (why: Trouble) => void; /** Calls taken back out of the line. */ back: (calls: readonly Danced[]) => void; clearLog: () => void } {
  const [session, setSession] = useState(NOT_CALLING);
  const nowRef = useRef<Calling>(NOT_CALLING);
  const send = useEffectEvent((action: CallingAction) => {
    const before = nowRef.current;
    const next = calling({ offers, turn, length, moment, lag: voice?.lag ?? LAG_MS, ...(voice === null ? {} : { learned: voice.learned }) })(before, action);
    nowRef.current = next;
    setSession(next);
    if ((action.type === "heard" || action.type === "still") && next.taken.length > before.taken.length) {
      const more = next.taken.slice(before.taken.length);
      const leads = more.map((d) => { const was = next.log.find(({ became }) => became.kind === "taken" && became.danced === d)?.became; return was?.kind === "taken" ? was.lead : null; });
      onCalls(more, more.filter((_, i) => { const lead = leads[i] ?? null; return lead !== null && onTheBeat(lead); }), leads);
    }
  });
  const hear = useEffectEvent((text: string, final: boolean) => { send({ type: "heard", text, final, at: performance.now(), stand: standing(), floor: floor() }); });
  const settle = useEffectEvent(() => { send({ type: "still", at: performance.now(), stand: standing(), floor: floor() }); });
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
  const landed = useEffectEvent((at: number) => { onSyllable?.(at); });
  const wanted = onSyllable !== undefined;
  useEffect(() => (open === null || !wanted ? undefined : hearSyllables(open, (at) => { landed(at); })), [open, wanted]);
  useEffect(() => {
    if (open === null) return;
    begin();
    const end = listen({ onText: (text, final) => { hear(text, final); }, onEnd: (why) => { over(why); } });
    return () => { end(); letGo(open); };
  }, [open]);

  /** For what needs nothing from the floor. */
  const tell = useCallback((action: Extract<CallingAction, { type: "stop" | "back" | "clear-log" }>) => { const next = calling({ offers: () => [] })(nowRef.current, action); nowRef.current = next; setSession(next); }, []);
  const trouble = useCallback((why: Trouble) => { tell({ type: "stop", trouble: why }); }, [tell]);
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
    stop: useCallback(() => { tell({ type: "stop" }); askRef.current++; setOpen(null); }, [tell]),
    back: useCallback((calls: readonly Danced[]) => { tell({ type: "back", calls }); }, [tell]),
    clearLog: useCallback(() => { tell({ type: "clear-log" }); }, [tell]),
  };
}
