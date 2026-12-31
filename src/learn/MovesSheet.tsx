/**
 * 🧪 **The moves, one at a time** (Ryan, 2026-12-31, exploratory): every move there is, in the order a class comes to them, with what they've covered ticked off, as a dancer
 * in each part and as a caller. A move opens the lesson on it: dancing it in `#learn`, or calling it here. Going through it ticks it, and so does tapping the box, for one they know already.
 */
import { useEffect, useRef, useState } from "react";
import type { SquareCallId } from "square-one";
import { dayName, dayOf, moveName } from "../lessons/classes";
import { LEVEL_NAMES, LEVELS } from "../levels/levels";
import { cover, howManyCovered, loadCard, nextToCover, saveCard, ticksOf, type Card, type Side } from "../townage-dance/card";
import { CLASS_LIST } from "./class-list";
import "../dance/call-levels.css";
import "../lessons/lessons.css";
import "./moves-sheet.css";

const SIDES = [["boy", "Boy’s part"], ["girl", "Girl’s part"], ["called", "Calling"]] as const satisfies readonly (readonly [Side, string])[];
const HOW: Readonly<Record<Side, string>> = {
  boy: "Tap a move and NPC Ryan takes you through the boy’s part. Once you’ve danced it, it’s ticked.",
  girl: "Tap a move and NPC Ryan takes you through the girl’s part. Once you’ve danced it, it’s ticked.",
  called: "Tap a move and NPC Ryan shows you where to call it. Once you’ve called it and they’re home again, it’s ticked.",
};
/** By its letters alone, so that "u turn" finds U-Turn Back. */
const plain = (t: string): string => t.toLowerCase().replace(/[^a-z0-9]/g, "");

export function MovesSheet({ side, onSide, from, onOpen, onClose }: { readonly side: Side; readonly onSide: (side: Side) => void; /** The one they've just come back from. */ readonly from: SquareCallId | null; readonly onOpen: (id: SquareCallId) => void; readonly onClose: () => void }) {
  const [card, setCard] = useState(loadCard);
  const [find, setFind] = useState("");
  const closeRef = useRef<HTMLButtonElement>(null);
  const fromRef = useRef<HTMLButtonElement>(null);
  // Back to where they were in the list, and only as it opens.
  useEffect(() => { fromRef.current?.scrollIntoView({ block: "center" }); (fromRef.current ?? closeRef.current)?.focus({ preventScroll: true }); }, []);
  const change = (c: Card) => { setCard(c); saveCard(c); };
  const today = dayOf(new Date());
  const next = nextToCover(card, from, side);
  const found = CLASS_LIST.filter((m) => plain(moveName(m.id)).includes(plain(find)));
  return (
    <div className="r2p squares moves-sheet">
      <div className="lessons" role="dialog" aria-modal="true" aria-label="Go through a move" onKeyDown={(e) => { if (e.key === "Escape") onClose(); }}>
        <header><h2>Go through a move</h2><button ref={closeRef} onClick={onClose}>Done</button></header>
        <div className="call-levels" role="tablist" aria-label="Which side of it">{SIDES.map(([k, name]) => <button key={k} role="tab" aria-selected={side === k} onClick={() => { onSide(k); }}>{name} <span>{howManyCovered(card, k)}</span></button>)}</div>
        <p>{HOW[side]}</p>
        <input type="search" aria-label="Find a move" placeholder="Find a move" value={find} onChange={(e) => { setFind(e.target.value); }} />
        <div className="lessons-scroll">
          {found.length === 0 && <p>No move has that in its name.</p>}
          {LEVELS.map((level) => {
            const all = CLASS_LIST.filter((m) => m.level === level);
            const moves = found.filter((m) => m.level === level);
            return moves.length === 0 ? null : (
              <section key={level} aria-label={LEVEL_NAMES[level]}>
                <div className="lessons-part"><h3>{LEVEL_NAMES[level]}</h3><span>{all.filter((m) => ticksOf(card, side)[m.id] !== undefined).length} of {all.length}</span></div>
                <ul>
                  {moves.map(({ id }) => {
                    const day = ticksOf(card, side)[id];
                    return (
                      <li key={id}>
                        <label><input type="checkbox" aria-label={`${moveName(id)}, covered`} checked={day !== undefined} onChange={(e) => { change(cover(card, id, e.target.checked ? today : null, side)); }} /></label>
                        <button ref={id === from ? fromRef : undefined} onClick={() => { onOpen(id); }}>
                          <span>{moveName(id)}</span>
                          {day !== undefined && <time dateTime={day} className={day === today ? "is-today" : undefined}>{dayName(day, today)}</time>}
                          <svg viewBox="0 0 12 14" width="12" height="14" aria-hidden="true"><path d="M1 1 L11 7 L1 13 Z" /></svg>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
        </div>
        {next !== null && <footer><button className="is-main" onClick={() => { onOpen(next); }}>{howManyCovered(card, side) === 0 ? "Start with" : "Go on to"} {moveName(next)}</button></footer>}
      </div>
    </div>
  );
}
