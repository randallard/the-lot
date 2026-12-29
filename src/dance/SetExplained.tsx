/** 🧪 What the words beside the checkers mean, about the set that's there now. Comes up from the bottom, where a thumb is. */
import { useEffect, useRef } from "react";
import type { SquareSet as Placements } from "square-one";
import { ALL8, explained } from "./fasr-explained";

export function SetExplained({ set, away, onClose }: { readonly set: Placements; readonly away: number | null; readonly onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const box = ref.current; if (box?.open === false) box.showModal(); }, []);
  return (
    // The dialog itself is only touched outside the sheet, which fills it.
    <dialog ref={ref} className="set-explained" aria-labelledby="set-explained-title" onClose={onClose} onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}>
      <div className="set-explained-sheet">
        <header>
          <h2 id="set-explained-title">What this set is</h2>
          <button onClick={() => { ref.current?.close(); }}>Close</button>
        </header>
        <dl>
          {explained(set, away).map(({ term, now, means }) => (
            <div key={term}>
              <dt>{term}</dt>
              <dd><strong>{now}</strong>{means.map((line) => <p key={line}>{line}</p>)}</dd>
            </div>
          ))}
        </dl>
        <p className="set-explained-more">Callers call the first four FASR. <a href={ALL8} target="_blank" rel="noreferrer">Read more on all8.com</a>: most of this follows it.</p>
      </div>
    </dialog>
  );
}
