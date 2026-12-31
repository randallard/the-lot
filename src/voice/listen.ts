/** The two things a page does with the microphone: have the browser write down what's said, and tell when talking stops. */
import type { Trouble } from "./calling-session";
import { FRAME, hearLevel, NO_EAR } from "./syllables";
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

/** Says when each syllable landed (ms), within about a tenth of a second of it. It goes by the sound's own clock, so a slow page only hears of it later. If the browser won't measure it, there are none. */
export function hearSyllables(stream: MediaStream, onSyllable: (at: number) => void): () => void {
  try {
    const ctx = new AudioContext();
    // Room for a third of a second, in case the page is busy.
    const analyser = new AnalyserNode(ctx, { fftSize: 16384 });
    ctx.createMediaStreamSource(stream).connect(new BiquadFilterNode(ctx, { type: "highpass", frequency: 200 })).connect(new BiquadFilterNode(ctx, { type: "lowpass", frequency: 3000 })).connect(analyser);
    const buffer = new Float32Array(analyser.fftSize);
    const size = Math.round((ctx.sampleRate * FRAME) / 1000);
    let [ear, done] = [NO_EAR, Math.round(ctx.currentTime * ctx.sampleRate)];
    /** What to add to the sound's clock to get the page's (ms). The sound's goes up in little jumps, so the least there's been is nearest. */
    let ahead = Infinity;
    const timer = setInterval(() => {
      const end = Math.round(ctx.currentTime * ctx.sampleRate);
      analyser.getFloatTimeDomainData(buffer);
      ahead = Math.min(ahead + 0.01, performance.now() - ctx.currentTime * 1000);
      done = Math.max(done, end - buffer.length);
      for (; done + size <= end; done += size) {
        const from = buffer.length - (end - done);
        let sum = 0;
        for (let i = from; i < from + size; i++) sum += (buffer[i] ?? 0) ** 2;
        const step = hearLevel(ear, Math.sqrt(sum / size));
        ear = step.ear;
        if (step.ago !== null) onSyllable(((done + size) * 1000) / ctx.sampleRate - step.ago * FRAME + ahead);
      }
    }, 60);
    void ctx.resume();
    return () => { clearInterval(timer); void ctx.close(); };
  } catch { return () => undefined; }
}
