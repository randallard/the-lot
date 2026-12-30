/** 🧪 Where the checkers go on the picture of the set (2026-12-30, exploratory): where the dancers stand, but for a thar. */
import { formationOf, type SquareSet } from "square-one";

/**
 * How far out a thar's checkers go, or a promenade's, for the four in the star or on the inside and the four outside them. Theirs are as big as anybody's, and drawn where they stand
 * the star's lie on top of each other in a wrong way thar, and in a thar one of the others is under the "?" in the corner.
 */
const OUT = { thar: [1.1, 2.3], "wrong-way-thar": [1.65, 3.25], promenade: [1.65, 3.25], "wrong-way-promenade": [1.65, 3.25] } as const;
/** And in two circles, which are on the corners half the time: those are further out for the same distance along each way. */
const TWO = { sides: [1.65, 3.25], corners: [1.1, 2.3] } as const;

/** Where each one's checker goes. */
export function checkersAt(set: SquareSet): (key: keyof SquareSet) => { readonly x: number; readonly y: number } {
  const formation = formationOf(set);
  const out = formation === "thar" || formation === "wrong-way-thar" || formation === "promenade" || formation === "wrong-way-promenade" ? OUT[formation]
    : formation === "opposed-circles" || formation === "reverse-opposed-circles" ? TWO[Object.values(set).some(({ x }) => x === 0) ? "sides" : "corners"] : null;
  return (key) => {
    const { x, y } = set[key];
    if (out === null) return { x, y };
    const far = out[Math.max(Math.abs(x), Math.abs(y)) > (formation?.endsWith("opposed-circles") === true ? 4 : 2) ? 1 : 0];
    return { x: Math.sign(x) * far, y: Math.sign(y) * far };
  };
}
