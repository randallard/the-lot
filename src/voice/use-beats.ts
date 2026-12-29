/** Lights and puts out marks by the dancers' own beat, a frame at a time and without React, so they stay with them whatever the tempo. */
import { useEffect, useRef, type RefObject } from "react";

/** `gone` is how far through the call they are. Children are marked `is-gone` once their beat's over and `is-on` while it lasts; `--gone` is the part of the call that's over. */
export function useBeats<E extends HTMLElement>(gone: () => number, beats: number): RefObject<E | null> {
  const ref = useRef<E>(null);
  useEffect(() => {
    let id = 0;
    const show = () => {
      const row = ref.current;
      if (row !== null) {
        const now = gone();
        row.style.setProperty("--gone", String(beats > 0 ? Math.min(1, now / beats) : 0));
        for (const [i, mark] of [...row.children].entries()) {
          mark.classList.toggle("is-gone", now >= i + 1);
          mark.classList.toggle("is-on", Math.floor(now) === i);
        }
      }
      id = requestAnimationFrame(show);
    };
    show();
    return () => { cancelAnimationFrame(id); };
  }, [gone, beats]);
  return ref;
}
