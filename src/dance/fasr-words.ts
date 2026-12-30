/** 🧪 The set in a caller's words: what's called FASR, for formation, arrangement, sequence and relationship. */
import { dance, fasr, isGrand, type ArrangementId, type Danced, type Fasr, type FormationId, type RelationshipId, type SquareSet } from "square-one";

const FORMATION: Readonly<Partial<Record<FormationId, string>>> = {
  "squared-set": "Squared set", "inverted-square": "Square, half facing out", "out-facing-square": "Square facing out", "rlg-circle": "Grand circle", circle: "Circle", "alamo-ring": "Alamo ring",
  "eight-chain-thru": "Eight chain thru", "trade-by": "Trade by", "double-pass-thru": "Double pass thru", "completed-double-pass-thru": "Completed double pass thru",
  "facing-lines": "Facing lines", "lines-facing-out": "Lines facing out", "rh-parallel-waves": "Right-hand waves", "lh-parallel-waves": "Left-hand waves",
  "rh-two-faced-lines": "Right-hand two-faced lines", "lh-two-faced-lines": "Left-hand two-faced lines", "rh-columns": "Right-hand columns", "lh-columns": "Left-hand columns",
  "rh-tidal-wave": "Right-hand tidal wave", "lh-tidal-wave": "Left-hand tidal wave", "rh-tidal-two-faced-line": "Right-hand tidal line", "lh-tidal-two-faced-line": "Left-hand tidal line",
  "rh-quarter-box": "Right-hand quarter box", "inverted-lines-ends-in": "Inverted lines, ends in", "inverted-lines-ends-out": "Inverted lines, ends out",
  "rh-quarter-tag": "Right-hand quarter tag", "lh-quarter-tag": "Left-hand quarter tag", "rh-three-quarter-tag": "Right-hand three-quarter tag", "lh-three-quarter-tag": "Left-hand three-quarter tag",
};
const ARRANGEMENT: Readonly<Record<ArrangementId, string>> = {
  "normal-couples": "Normal couples",
  "half-sashayed-couples": "Half-sashayed couples",
  "boys-outside": "Boys outside, girls inside",
  "girls-outside": "Girls outside, boys inside",
  "outsides-normal": "Outsides normal, insides sashayed",
  "outsides-half-sashayed": "Outsides sashayed, insides normal",
  "boys-on-left": "Boys on the left, girls on the right",
  "girls-on-left": "Girls on the left, boys on the right",
  "boys-on-ends": "Boys on the ends, girls in the center",
  "girls-on-ends": "Girls on the ends, boys in the center",
  "boys-facing-out": "Boys facing out, girls facing in",
  "girls-facing-out": "Girls facing out, boys facing in",
  "out-facers-normal": "Normal facing out, sashayed facing in",
  "out-facers-half-sashayed": "Sashayed facing out, normal facing in",
  "out-facing-ends-boys": "Ends facing out are boys",
  "out-facing-ends-girls": "Ends facing out are girls",
  "girls-lead-alternating": "A girl first, then every other one",
  "boys-lead-alternating": "A boy first, then every other one",
  "girls-in-front": "Girls in front, boys behind",
  "boys-in-front": "Boys in front, girls behind",
  "heads-normal": "Heads normal, sides sashayed",
  "heads-half-sashayed": "Heads sashayed, sides normal",
  "boys-at-heads": "Boys in head places, girls in side",
  "girls-at-heads": "Girls in head places, boys in side",
  "wave-boys-on-ends-outsides-normal": "Boys on wave ends, normal outside",
  "wave-boys-on-ends-outsides-half-sashayed": "Boys on wave ends, sashayed outside",
  "wave-girls-on-ends-outsides-normal": "Girls on wave ends, normal outside",
  "wave-girls-on-ends-outsides-half-sashayed": "Girls on wave ends, sashayed outside",
  "box-boys-facing-in-outsides-normal": "Boys facing in, normal outside",
  "box-boys-facing-in-outsides-half-sashayed": "Boys facing in, sashayed outside",
  "box-girls-facing-in-outsides-normal": "Girls facing in, normal outside",
  "box-girls-facing-in-outsides-half-sashayed": "Girls facing in, sashayed outside",
  "boys-in-center-four": "Boys in the center four",
  "girls-in-center-four": "Girls in the center four",
  "boys-nearer-center": "Boys nearer the middle of each two",
  "girls-nearer-center": "Girls nearer the middle of each two",
  alternating: "Boys and girls by turns",
};
const WITH: Readonly<Record<RelationshipId, string>> = { partner: "partner", corner: "corner", opposite: "opposite", "right-hand": "right-hand girl" };
/** Short, for when they aren't all the same. */
const EACH: Readonly<Record<RelationshipId, string>> = { partner: "partner", corner: "corner", opposite: "opposite", "right-hand": "right-hand" };

/** Which couple's boys have which girl: "1 and 3 partners, 2 and 4 opposites". */
function withWhom(relationship: Fasr["relationship"]): string {
  const by = new Map<RelationshipId, string[]>();
  for (const { boy, is } of relationship) by.set(is, [...(by.get(is) ?? []), boy[0] ?? ""]);
  const [only] = by.keys();
  if (by.size === 1 && only !== undefined) return `Everyone with their ${WITH[only]}`;
  return [...by].map(([is, boys]) => `${boys.length === 2 ? boys.join(" and ") : boys.join(", ")} ${EACH[is]}${boys.length > 1 && is !== "right-hand" ? "s" : ""}`).join(", ");
}
const inOrder = ({ boys, girls }: Fasr["sequence"]): string =>
  boys && girls ? "Everyone in sequence" : boys ? "Boys in sequence, girls out" : girls ? "Girls in sequence, boys out" : "Boys and girls out of sequence";

export const formationName = (id: FormationId): string => FORMATION[id] ?? id;
/** Who's where, what order they're in round the set, and who's with whom. */
export const inWords = ({ arrangement, sequence, relationship }: Fasr): readonly [string, string, string] => [ARRANGEMENT[arrangement], inOrder(sequence), withWhom(relationship)];

/** What's left once there's an Allemande Left to call: what to say, and the calls it is. Null while there's still a way to go. */
export function finishing(at: SquareSet, last: Danced | null, away: number | null): { readonly say: string; readonly calls: readonly Danced[] } | null {
  const allemande = away === 0 ? dance(at, { call: "allemande-left", who: "all" }) : null;
  if (allemande !== null) {
    const grand = dance(allemande.after, { call: "right-and-left-grand", who: "all" });
    return { say: "Allemande Left", calls: grand === null ? [allemande] : [allemande, grand] };
  }
  const now = fasr(at);
  // With their own partners by the right hand already, or about to be, there's no need of an Allemande.
  if (now !== null && now.formation !== "squared-set" && now.formation !== "rlg-circle" && isGrand(at)) {
    const grand = dance(at, { call: "right-and-left-grand", who: "all" });
    return grand === null ? null : { say: "Right and Left Grand", calls: [grand] };
  }
  // On the circle with their own partners, it's the Grand and then the Promenade.
  if (now?.formation !== "rlg-circle" || now.relationship.some(({ is }) => is !== "partner")) return null;
  const grand = last?.call.call === "allemande-left";
  const next = dance(at, { call: grand ? "right-and-left-grand" : "promenade", who: "all" });
  return next === null ? null : { say: grand ? "Right and Left Grand" : "Promenade Home", calls: [next] };
}
