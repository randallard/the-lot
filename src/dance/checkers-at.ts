/** 🧪 Where the checkers go on the picture of the set (2026-12-30, exploratory): where the dancers stand, but for a thar. */
import { formationOf, type SquareSet } from "square-one";

/**
 * How far out a thar's checkers go, for the four in the star and the four outside it. Theirs are as big as anybody's, and drawn where they stand
 * the star's lie on top of each other in a wrong way thar, and in a thar one of the others is under the "?" in the corner.
 */
const OUT = { thar: [1.1, 2.3], "wrong-way-thar": [1.65, 3.25] } as const;

/** Where each one's checker goes. */
export function checkersAt(set: SquareSet): (key: keyof SquareSet) => { readonly x: number; readonly y: number } {
  const formation = formationOf(set);
  const out = formation === "thar" || formation === "wrong-way-thar" ? OUT[formation] : null;
  return (key) => {
    const { x, y } = set[key];
    if (out === null) return { x, y };
    const far = out[Math.max(Math.abs(x), Math.abs(y)) > 2 ? 1 : 0];
    return { x: Math.sign(x) * far, y: Math.sign(y) * far };
  };
}
