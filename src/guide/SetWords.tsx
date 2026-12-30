/** 🧪 The set's picture while NPC Ryan's teaching, with the words beside it or a line in their place: nothing here gives away what to call. */
import type { RefObject } from "react";
import type { SquareSet } from "square-one";
import { Checkers } from "../dance/SetTable";

export function SetWords({ set, colors, words, round, pictureRef }: { readonly set: SquareSet; readonly colors: readonly string[]; /** What it's called, and what's so of it. */ readonly words: readonly string[]; /** Who he's going round, to show the sequence. */ readonly round: readonly (keyof SquareSet)[]; readonly pictureRef: RefObject<HTMLElement | null> }) {
  return (
    <section className="set-table" aria-label="Where the set stands">
      <span className="guide-picture" ref={pictureRef}><Checkers set={set} colors={colors} round={round} /></span>
      <div className="set-table-words">{words.map((w, i) => <p key={w} className={i === 0 ? "set-table-formation" : undefined}>{w}</p>)}</div>
    </section>
  );
}
