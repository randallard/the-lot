/** The band on `#squares`: strikes up in a tap, keeps playing whatever else is going on, and shares the phone with the microphone. */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { readStoredJson } from "../services/json-guards";
import { share, strikeUp, type Band } from "../music/player";
import { savedSongs } from "../music/saved-songs";
import { goingRound } from "../music/tune";
import { isKey, keyToPlay, picked, readChoice, shelf, type Choice, type Tune } from "./floor-music";

const WHERE = "square-dance-music";
/** The key that was found for whoever calls on this device: 0 to 11, up from C. */
const YOURS = "square-dance-key";
const yourKey = (): number | null => { const key = readStoredJson(YOURS); return isKey(key) ? key : null; };
/** How much of the melody's left while somebody's calling over it. */
const UNDER = 0.35;
/** Notes are sent this far ahead (beats), so another tune comes in after them. */
const NEXT = 1;
/** How often a band that's been stopped is asked to go on, and how long before it's given up on (ms). */
const [RETRY, GIVE_UP] = [200, 6000];

/** A phone that's talking says no, and it's asked again. */
const goOn = (ctx: AudioContext): void => { ctx.resume().catch(() => { /* Not yet. */ }); };

interface Playing { readonly ctx: AudioContext; readonly band: Band; tune: Tune; /** The band's beat that the tune's first is on. */ from: number }
export interface FloorBand {
  readonly tunes: readonly Tune[];
  readonly choice: Choice;
  readonly tune: Tune;
  readonly playing: boolean;
  /** In a tap, or a phone won't let it sound. */
  readonly play: (tune: Tune) => void;
  /** The tune that's picked, in this key, from its first note. */
  readonly playIn: (key: number) => void;
  readonly stop: () => void;
  readonly set: (to: Partial<Pick<Choice, "bpm" | "rhythm" | "melody" | "key">>) => void;
  /** The key found for this caller's voice, if it's been looked for. */
  readonly yours: number | null;
  /** Keeps a key as this caller's, and plays in it. */
  readonly keepKey: (key: number) => void;
  /** The band's beat, or null when there's nothing to be heard. */
  readonly beat: () => number | null;
  /** How far through the tune it is, from 0 to 1. */
  readonly through: () => number;
  /** The microphone's about to open, or has closed: a phone plays and listens differently from only playing. */
  readonly mic: (open: boolean) => void;
  /** Looks again at what's been made on this device. */
  readonly refresh: () => void;
}

export function useBand(calling: boolean): FloorBand {
  const [saved, setSaved] = useState(savedSongs);
  const [choice, setChoice] = useState(() => readChoice(readStoredJson(WHERE)));
  const [yours, setYours] = useState(yourKey);
  const key = keyToPlay(choice.key, yours);
  const tunes = useMemo(() => shelf(saved, key), [saved, key]);
  const [playing, setPlaying] = useState(false);
  const nowRef = useRef<Playing | null>(null);
  const micRef = useRef(false);
  const tune = picked(tunes, choice);

  useEffect(() => { try { localStorage.setItem(WHERE, JSON.stringify(choice)); } catch { /* It's only forgotten. */ } }, [choice]);
  useEffect(() => { nowRef.current?.band.tempo(choice.bpm); }, [choice.bpm]);
  // In another key, it goes on from where it is.
  useEffect(() => { const now = nowRef.current; if (now?.tune.id === tune.id) now.tune = tune; }, [tune]);
  useEffect(() => { nowRef.current?.band.volume(choice.rhythm, choice.melody * (calling ? UNDER : 1)); }, [choice.rhythm, choice.melody, calling, playing]);

  const stop = useCallback(() => {
    const was = nowRef.current;
    nowRef.current = null;
    was?.band.stop();
    void was?.ctx.close();
    setPlaying(false);
  }, []);
  useEffect(() => stop, [stop]);
  // A phone stops the sound of a page nobody's looking at, or for a call. It may let it go on after.
  useEffect(() => {
    const back = () => {
      if (document.hidden) return;
      // They may have been at the bench.
      setSaved(savedSongs());
      const now = nowRef.current;
      if (now === null || now.ctx.state === "running") return;
      goOn(now.ctx);
      setTimeout(() => { if (nowRef.current === now && now.ctx.state !== "running") stop(); }, 600);
    };
    document.addEventListener("visibilitychange", back);
    return () => { document.removeEventListener("visibilitychange", back); };
  }, [stop]);

  /** The phone's own voice can stop the band while it talks, and doesn't start it again: so it's asked to, till it has. If it never does, it's stopped, and there's a button to start it. */
  useEffect(() => {
    if (!playing) return;
    let quiet = 0;
    const timer = setInterval(() => {
      const now = nowRef.current;
      if (now === null || document.hidden || now.ctx.state === "running") { quiet = 0; return; }
      quiet += 1;
      if (quiet * RETRY > GIVE_UP) stop(); else goOn(now.ctx);
    }, RETRY);
    return () => { clearInterval(timer); };
  }, [playing, stop]);

  const play = (next: Tune) => {
    const now = nowRef.current;
    setChoice((c) => ({ ...c, tune: next.id, bpm: next.id === c.tune ? c.bpm : next.bpm }));
    if (now !== null) {
      // The beat goes on, so nobody dancing is put out.
      if (now.tune.id !== next.id) Object.assign(now, { tune: next, from: Math.ceil(now.band.beat() + NEXT) });
      goOn(now.ctx);
      return;
    }
    share(micRef.current ? "play-and-record" : "playback");
    const ctx = new AudioContext();
    goOn(ctx);
    /** Whatever's picked now, counted from the beat it came in on. */
    const notes = (from: number, to: number) => {
      const { tune: { notes, beats }, from: first } = nowRef.current ?? { tune: next, from: 0 };
      return goingRound(notes, beats, from - first, to - first).map((n) => ({ ...n, beat: n.beat + first }));
    };
    const band = strikeUp(ctx, next.id === choice.tune ? choice.bpm : next.bpm, notes);
    band.volume(choice.rhythm, choice.melody);
    nowRef.current = { ctx, band, tune: next, from: 0 };
    setPlaying(true);
  };
  return {
    tunes, choice, tune, playing, play, stop,
    playIn: (key) => { setChoice((c) => ({ ...c, key })); play(picked(shelf(saved, key), choice)); },
    yours,
    keepKey: (key) => { try { localStorage.setItem(YOURS, JSON.stringify(key)); } catch { /* It's only forgotten. */ } setYours(key); setChoice((c) => ({ ...c, key: "yours" })); },
    set: (to) => { setChoice((c) => ({ ...c, ...to })); },
    beat: useCallback(() => { const now = nowRef.current; return now?.band.going() === true ? now.band.beat() : null; }, []),
    through: useCallback(() => { const now = nowRef.current; if (now === null) return 0; const at = (now.band.beat() - now.from) / now.tune.beats; return at < 0 ? 0 : at % 1; }, []),
    mic: useCallback((open: boolean) => { micRef.current = open; const now = nowRef.current; if (open || now !== null) share(open ? "play-and-record" : "playback"); if (now !== null) goOn(now.ctx); }, []),
    refresh: useCallback(() => { setSaved(savedSongs()); }, []),
  };
}
