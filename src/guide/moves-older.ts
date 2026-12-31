/**
 * 🧪 **The older calls, a move at a time** (Ryan, 2026-12-31, exploratory), the same way as the rest: danced here, and not in CALLERLAB's Mainstream of 2026. They're for a caller whose dancers know them.
 * Every word about where one leaves them is held to square-one by `taught.test.ts`.
 */
import { BY, c, FIX, FOUR, GRAND, LEFT, TOUCH, TWO, WAVE, way, type Chapter } from "./way";

const ROUND = c("circle-left", "all", 1);
const DOUBLE = c("double-pass-thru");
const THAR = c("allemande-thar");
const SLIP = c("slip-the-clutch");
const SHOOT = c("shoot-the-star");
const PASSED = c("pass-thru", "heads");
const CLOVER = c("cloverleaf", "heads");

export const OLDER: readonly Chapter[] = [{
  name: "Older calls",
  moves: [
    {
      id: "circle-to-a-line", name: "Circle to a Line", tell: "Circle to a Line. Two couples circle halfway, one lets go, and they open out. It’s a smooth way into lines.",
      ways: [
        way([c("lead-right", "heads")], c("circle-to-a-line"), "The heads led to the right, so every couple’s facing another.", "Lines facing. Everybody’s with their partner, in sequence. Square Thru 4 gets you the Allemande.", c("square-thru", "all", 4)),
        way([FOUR], c("circle-to-a-line"), "And from here.", "Lines again, but only the girls are in sequence now. You’ve got a few calls to go."),
      ],
    },
    {
      id: "turn-thru", name: "Turn Thru", tell: "Turn Thru. They turn half by the right, let go, and step past. So their next hand can be a left.",
      ways: [
        way([LEFT], c("turn-thru"), "After an Allemande Left, everybody’s coming to their partner.", "Past their partner, and there’s the corner. Allemande Left!", LEFT),
        way([FOUR], c("left-turn-thru"), "Now a Left Turn Thru, with the corner.", "By the left and past them, and there’s the partner. Right and Left Grand!", GRAND),
      ],
    },
    {
      id: "walk-and-dodge", name: "Walk and Dodge", tell: "Walk and Dodge. One walks ahead, and the one beside them slides over into the empty place.",
      ways: [
        way([FOUR, TOUCH], c("walk-and-dodge"), "They know who walks: the ones facing in.", "Lines facing out, normal couples. A California Twirl turns them back in.", c("california-twirl")),
        way([FOUR, WAVE], c("walk-and-dodge"), "The same from waves.", "Lines facing out, two boys together and two girls together. That’s no place for a California Twirl. Try a U-Turn Back.", c("u-turn-back")),
        way([FOUR], c("walk-and-dodge", "boys"), "From facing couples, you say who walks.", "Columns. The boys walked, and the girls dodged."),
      ],
    },
    {
      id: "dixie-style", name: "Dixie Style to a Wave", tell: "Dixie Style to a Wave. The girls lead: right hand pull by, then a left to the boys, and turn it a quarter.",
      ways: [
        way([FOUR, c("star-thru")], c("dixie-style"), "They’re in lines.", "Left-hand waves, girls on the ends. Recycle gets you the Allemande.", c("recycle")),
        way([], c("dixie-style", "heads"), "Just the heads, from home.", "One left-hand wave across the middle, and the sides are waiting for it. You can Extend.", c("extend")),
      ],
    },
    {
      id: "do-paso", name: "Do Paso", tell: "Do Paso. Partner left, corner right, and partner left for a courtesy turn. It buys you time.",
      ways: [
        way([ROUND], c("do-paso"), "It’s usually called from a circle.", "Home, and nothing’s changed. That’s what it’s for."),
      ],
    },
    {
      id: "walk-around-the-corner", name: "Walk Around the Corner", tell: "Walk Around the Corner. Once around each other, and everybody’s looking at their partner. A See Saw often comes after it.",
      ways: [
        way([], c("walk-around-the-corner"), "Right from home.", "Now they’re facing their partner. Right and Left Grand!", GRAND),
        way([c("walk-around-the-corner")], c("see-saw"), "I called the first half. Finish it with a See Saw.", "Around the partner, and there’s the corner. Allemande Left!", LEFT),
      ],
    },
    {
      id: "cloverleaf", name: "Cloverleaf", tell: "Cloverleaf. The ones facing out go out and round, and come in behind somebody. It clears the middle.",
      ways: [
        way([PASSED], CLOVER, "The heads passed thru, so they’re facing out.", "The heads came in behind the sides. Double Pass Thru, then Outsides California Twirl, gets you the Allemande.", DOUBLE, c("california-twirl", "outsides")),
        way([PASSED, CLOVER, DOUBLE], c("cloverleaf"), "All eight are facing out now.", "Everybody went round, and the sides are in the middle again."),
      ],
    },
    {
      id: "eight-chain-thru", name: "Eight Chain Thru", tell: "Eight Chain Thru. A right in the middle, a left or a courtesy turn outside. You say how many hands.",
      ways: [
        way([FOUR], c("eight-chain-thru", "all", 4), "Four hands takes them over and back.", "Back to their corners, in sequence. Allemande Left!", LEFT),
        way([TWO], c("eight-chain-thru", "all", 2), "Two hands takes them across.", "Their corners, but out of sequence. A Right and Left Thru first, and then the Allemande.", FIX),
        way([FOUR], c("eight-chain-thru", "all", 3), "Now an odd number.", "Half of them are facing out, so it’s a Trade By, and then the Allemande.", BY),
      ],
    },
    {
      id: "pass-to-the-center", name: "Pass to the Center", tell: "Pass to the Center. They pass thru, and the ones facing out trade. So two couples end up in the middle.",
      ways: [
        way([FOUR], c("pass-to-the-center"), "Everybody, from here.", "Two couples in the middle, and two behind them. A Double Pass Thru works from here.", DOUBLE),
        way([TWO], c("pass-to-the-center"), "Now from two hands.", "It’s Centers for the next one. Centers Pass Thru, then Square Thru 2, and it’s the Allemande.", c("pass-thru", "centers"), c("square-thru", "all", 2)),
      ],
    },
    {
      id: "spin-chain-thru", name: "Spin Chain Thru", tell: "Spin Chain Thru. The ends wait a long time in it, so say it early and leave them room.",
      ways: [
        way([FOUR], c("spin-chain-thru"), "Everybody, from here.", "Right-hand waves, boys in the middle. Centers Circulate, then U-Turn Back, gets you the Allemande.", c("circulate", "centers"), c("u-turn-back")),
        way([TWO], c("spin-chain-thru"), "And from two hands.", "The same waves, but out of sequence. Boys Run gets them out of it.", c("run", "boys")),
      ],
    },
    {
      id: "slip-the-clutch", name: "Slip the Clutch", tell: "Slip the Clutch. In a thar, they let go of the one beside them, and everybody walks ahead to the next.",
      ways: [
        way([THAR], SLIP, "I made them a thar.", "They’ve moved up to the corner. Allemande Left!", LEFT),
      ],
    },
    {
      id: "wrong-way-thar", name: "Wrong Way Thar", tell: "Wrong Way Thar. It’s an Allemande Thar that turns the other way.",
      ways: [
        way([], c("wrong-way-thar"), "From home.", "The boys are backing up in a star. Shoot the Star gets you the Allemande.", SHOOT),
      ],
    },
    {
      id: "shoot-the-star", name: "Shoot the Star", tell: "Shoot the Star. The star breaks, and each two turn half by the hand they’ve got. That’s how you get out of a thar.",
      ways: [
        way([THAR, SLIP], SHOOT, "They’re in a thar, holding on to their corner.", "Half round, and they’re facing their partner. Right and Left Grand!", GRAND),
        way([THAR], c("shoot-the-star-full-around"), "This time it’s full around, and I haven’t slipped the clutch.", "All the way round, and it’s their partner next. Swing, and they’re home.", c("swing")),
      ],
    },
  ],
}];
