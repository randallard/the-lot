/** 🧪 What each thing under the checkers means, said about the set that's there. The definitions are square-one's `docs/spec/fasr.md`. */
import { fasr, type FormationId, type SquareSet } from "square-one";
import { formationName, inWords } from "./fasr-words";

/** Whose explanation of all this ours follows, where it goes further. */
export const ALL8 = "https://all8.com/sd/calling/fasr.htm";

export interface Explained { readonly term: string; /** What it says now. */ readonly now: string; readonly means: readonly string[] }

/** Who a boy is counted as being with. */
const BESIDE = "the girl beside him in his couple";
const IN_TAG = "the girl beside him in his couple, or the one he has by the hand in his half of the wave";
const IN_BOX = "the girl beside him in his couple, or the one he has by the hand in the box";
const WITH: Readonly<Partial<Record<FormationId, string>>> = {
  "rh-quarter-tag": IN_TAG, "lh-quarter-tag": IN_TAG, "rh-three-quarter-tag": IN_TAG, "lh-three-quarter-tag": IN_TAG,
  "rh-quarter-box": IN_BOX, "lh-quarter-box": IN_BOX,
  "inverted-lines-ends-in": "the girl beside him in his half of the line", "inverted-lines-ends-out": "the girl beside him in his half of the line",
  "single-file-promenade": "the girl he'd be beside if they stopped", "reverse-single-file-promenade": "the girl he'd be beside if they stopped",
  "opposed-circles": "the girl he's passing", "reverse-opposed-circles": "the girl he's passing",
  "rh-diamonds": "the girl he was beside in his line before the Hinge", "lh-diamonds": "the girl he was beside in his line before the Hinge",
  thar: "the girl he has by the arm", "wrong-way-thar": "the girl he has by the arm",
  "eight-chain-thru": "the girl he's facing", "rlg-circle": "the girl he's facing",
  "rh-parallel-waves": "the girl he has by the hand in his half of the wave", "lh-parallel-waves": "the girl he has by the hand in his half of the wave",
  "rh-columns": "the girl he has by the hand, across the column", "lh-columns": "the girl he has by the hand, across the column",
  "facing-lines": "the girl beside him in his half of the line", "lines-facing-out": "the girl beside him in his half of the line",
  "rh-tidal-wave": "the girl he has by the hand in his half of his own wave", "lh-tidal-wave": "the girl he has by the hand in his half of his own wave",
  "rh-tidal-two-faced-line": "the girl beside him in his couple", "lh-tidal-two-faced-line": "the girl beside him in his couple",
  "rh-two-faced-lines": "the girl beside him in his half of the line", "lh-two-faced-lines": "the girl beside him in his half of the line",
};
const WHO = { partner: "his partner", corner: "his corner", opposite: "his opposite", "right-hand": "his right-hand girl" } as const;

/** Formation, arrangement, sequence, who's with whom, and the count; nothing from a set that hasn't a name. */
export function explained(set: SquareSet, away: number | null): readonly Explained[] {
  const now = fasr(set);
  if (now === null) return [];
  const [arrangement, sequence, relationship] = inWords(now);
  return [
    { term: "Formation", now: formationName(now.formation), means: ["The shape the eight of them make and which way they face, whoever they are."] },
    { term: "Arrangement", now: arrangement, means: ["Where the boys and the girls are in that shape. In a normal couple the girl is on the boy's right; half-sashayed, she's on his left."] },
    { term: "Sequence", now: sequence, means: ["Go round the set counterclockwise from boy 1. If the boys come up 1, 2, 3, 4, they're in sequence. The girls are counted by themselves, the same way."] },
    {
      term: "Who's with whom", now: relationship,
      means: [
        `Here, a boy is with ${WITH[now.formation] ?? BESIDE}. If that's another boy, it's the girl in the same quarter of the set.`,
        `${now.relationship.map(({ boy, girl, is }) => `Boy ${boy[0] ?? ""} has girl ${girl[0] ?? ""}, ${WHO[is]}`).join(". ")}.`,
        ...(now.formation === "double-pass-thru" ? ["All8 reads this one another way, by who each boy faces after Centers Pass Thru, so its word can be different."] : []),
      ],
    },
    {
      term: "Calls to an Allemande Left", now: away === null ? "A long way" : away === 0 ? "Call it now" : `${String(away)} ${away === 1 ? "call" : "calls"}`,
      means: ["The fewest calls on this page until everyone has their own corner for an Allemande Left, with their partner next for a Right and Left Grand. Those two aren't counted."],
    },
  ];
}
