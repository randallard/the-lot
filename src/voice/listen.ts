/** The two things a page does with the microphone: have the browser write down what's said, and tell when talking stops. */
import type { Trouble } from "./calling-session";
import { VAD_START, vadStep } from "./vad";
import { LANG, recognitionHere } from "./web-speech";

const TROUBLE: Readonly<Record<string, Trouble>> = { "not-allowed": "speech-off", "service-not-allowed": "speech-off", "audio-capture": "blocked", network: "offline", "language-not-supported": "none-here" };
/** Ending this soon after starting, this many times running, means it isn't going to work (ms). */
const [TOO_SOON, TOO_MANY] = [400, 5];

/** Starts writing down what's said, until the function it gives back is called, or `onEnd` says it's over. */
export function listen({ onText, onEnd }: { onText: (text: string, final: boolean) => void; onEnd: (trouble?: Trouble) => void }): () => void {
  const Mic = recognitionHere();
  if (Mic === undefined) { onEnd("none-here"); return () => undefined; }
  let open = true;
  let [began, soon] = [0, 0];
  const mic = new Mic();
  // A phone takes the microphone away from a page nobody's looking at.
  const hidden = () => { if (document.hidden) end(); };
  const close = () => { open = false; document.removeEventListener("visibilitychange", hidden); mic.abort(); };
  const end = (trouble?: Trouble) => { if (!open) return; close(); onEnd(trouble); };
  const begin = () => { began = performance.now(); try { mic.start(); } catch { end("stopped"); } };
  Object.assign(mic, { lang: LANG, continuous: true, interimResults: true, maxAlternatives: 1 });
  mic.onresult = (e) => {
    for (let i = e.resultIndex; open && i < e.results.length; i++) {
      const result = e.results[i];
      if (result !== undefined) onText(result[0].transcript.trim(), result.isFinal);
    }
  };
  mic.onerror = ({ error }) => { const trouble = TROUBLE[error]; if (trouble !== undefined) end(trouble); };
  // Continuous recognition still ends by itself now and then.
  mic.onend = () => {
    if (!open) return;
    soon = performance.now() - began < TOO_SOON ? soon + 1 : 0;
    if (soon >= TOO_MANY) end("stopped"); else begin();
  };
  document.addEventListener("visibilitychange", hidden);
  begin();
  return () => { if (open) close(); };
}

/**
 * Asks for the microphone. It has to be in the tap itself: started without this, a recogniser can be refused on a phone with nobody
 * being asked (12-29 (9)). Only a page on https has `mediaDevices`; without it this is refused like any other.
 */
export const openMicrophone = async (): Promise<MediaStream> => navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
export const letGo = (stream: MediaStream): void => { stream.getTracks().forEach((t) => { t.stop(); }); };

/** Says when talking stopped, by the level (`vad.ts`). If the browser won't measure it, the times are only missing. */
export function hearQuiet(stream: MediaStream, onQuiet: (at: number) => void): () => void {
  try {
    const ctx = new AudioContext();
    const analyser = new AnalyserNode(ctx, { fftSize: 512 });
    ctx.createMediaStreamSource(stream).connect(new BiquadFilterNode(ctx, { type: "highpass", frequency: 150 })).connect(new BiquadFilterNode(ctx, { type: "lowpass", frequency: 4000 })).connect(analyser);
    const buffer = new Float32Array(analyser.fftSize);
    let vad = VAD_START;
    const timer = setInterval(() => {
      analyser.getFloatTimeDomainData(buffer);
      const step = vadStep(vad, Math.sqrt(buffer.reduce((sum, v) => sum + v * v, 0) / buffer.length), performance.now());
      vad = step.state;
      for (const e of step.events) if (e.type === "speech-end") onQuiet(e.at);
    }, 20);
    void ctx.resume();
    return () => { clearInterval(timer); void ctx.close(); };
  } catch { return () => undefined; }
}
