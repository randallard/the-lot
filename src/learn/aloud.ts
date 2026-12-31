/** 🧪 NPC Ryan out loud (Ryan's yes, 2026-12-31, exploratory): the phone's own voice reads what he says, and says the calls to the band. Off is remembered on this device. */
import { useEffect } from "react";
const WHERE = "townage-dance-aloud";
const voice = (): SpeechSynthesis | null => (typeof window !== "undefined" && "speechSynthesis" in window ? window.speechSynthesis : null);
export const canSpeak = (): boolean => voice() !== null;
export const loadAloud = (): boolean => { try { return localStorage.getItem(WHERE) !== "off"; } catch { return true; } };
export const saveAloud = (on: boolean): void => { try { localStorage.setItem(WHERE, on ? "on" : "off"); } catch { /* It's only forgotten. */ } };
/** A call's quicker than talk: it's a word to a beat, and the band doesn't wait. */
export function say(text: string, rate = 1): void {
  const v = voice();
  if (v === null || text === "") return;
  v.cancel();
  const it = new SpeechSynthesisUtterance(text);
  it.lang = "en-US";
  // One that's on the device, if there is one: it starts sooner, and nothing's sent anywhere.
  const mine = v.getVoices().filter((x) => x.lang.startsWith("en"));
  const best = mine.find((x) => x.localService && x.lang === "en-US") ?? mine.find((x) => x.localService);
  if (best !== undefined) it.voice = best;
  it.rate = rate;
  v.speak(it);
}
export const hush = (): void => { voice()?.cancel(); };
/** Phones only let a page speak once a tap has asked it to. */
export const wake = (): void => { say(" "); };
export function useAloud(text: string, on: boolean): void {
  useEffect(() => { if (on) say(text); else hush(); }, [text, on]);
  useEffect(() => hush, []);
}
