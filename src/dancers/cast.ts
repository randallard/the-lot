/** 🧪 Where dancers made on this device go in the squares, and what everybody wears (2026-12-31). Dancer `n` is in square `n / 8`; the even ones dance the boy's part. */
import type { CharacterBodyShape } from "../services/body-shapes";
import { COLORS } from "../dance/set-colors";
import { alike } from "./color";
import { shapeOf, SWATCHES, type Mine } from "./recipe";

export type Cast = readonly (CharacterBodyShape | undefined)[];

/** The first squares first, in the order they were made. Whoever dances either part goes where there's room, so nobody waits who needn't. */
export function castOf(mine: readonly Mine[]): Cast {
  const out: (CharacterBodyShape | undefined)[] = [];
  let left = mine;
  while (left.length > 0) {
    const [boys, girls, either, later]: [Mine[], Mine[], Mine[], Mine[]] = [[], [], [], []];
    for (const m of left) {
      const full = boys.length + girls.length + either.length === 8;
      if (full || (m.part === "boy" && boys.length === 4) || (m.part === "girl" && girls.length === 4)) later.push(m);
      else (m.part === "boy" ? boys : m.part === "girl" ? girls : either).push(m);
    }
    const square = Array.from({ length: 8 }, (_, i): Mine | undefined => (i % 2 === 0 ? boys : girls)[Math.floor(i / 2)]);
    for (const m of either) square[square.indexOf(undefined)] = m;
    out.push(...square.map((m) => (m === undefined ? undefined : shapeOf(m))));
    left = later;
  }
  return out;
}

const known = new WeakMap<Cast, Map<number, readonly string[]>>();
/** What the eight in a square wear. A made-up dancer wears their place's colour, unless somebody's in one like it already. */
export function wornIn(cast: Cast, square: number): readonly string[] {
  const mine = known.get(cast) ?? new Map<number, readonly string[]>();
  known.set(cast, mine);
  const was = mine.get(square);
  if (was !== undefined) return was;
  const own = COLORS.map((_, i) => cast[8 * square + i]?.bodyColor);
  const taken = own.filter((c) => c !== undefined);
  const worn = COLORS.map((place, i) => {
    const his = own[i];
    if (his !== undefined) return his;
    const free = [place, ...SWATCHES.filter((c) => !COLORS.some((p, k) => p === c && own[k] === undefined))].find((c) => !taken.some((t) => alike(t, c))) ?? place;
    taken.push(free);
    return free;
  });
  mine.set(square, worn);
  return worn;
}
