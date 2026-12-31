/**
 * 🧪 **Plus, a move at a time** (2026-12-30, exploratory), the same way as Mainstream's: CALLERLAB's 28, and the thar that one of them starts from. A Plus
 * call mostly stands for a few Mainstream ones, so he says which, or what it saves.
 */
import { BY, c, FIX, FOUR, LEFT, PASS, SLIDE, STAR, TOUCH, TWO, VEER, WAVE, way, type Chapter } from "./way";

const ON = c("circulate");
const THRU = c("square-thru", "all", 2);
const ALL4 = c("square-thru", "all", 4);
const DOUBLE = c("double-pass-thru");
const FERRIS = c("ferris-wheel");
const SWING = c("swing-thru");
const RECYCLE = c("recycle");
const DIAMOND = c("single-hinge", "centers");
const THAR = c("allemande-thar");

const FROM_WAVES: Chapter = {
  name: "Plus from waves",
  moves: [
    {
      id: "trade-the-wave", name: "Trade the Wave", tell: "Trade the Wave. It turns a right-hand wave into a left-hand one, and fixes the sequence on the way.",
      ways: [
        way([TWO, WAVE], c("trade-the-wave"), "From normal waves.", "Left-hand waves, girls on the ends. And everybody’s in sequence now."),
      ],
    },
    {
      id: "explode-the-wave", name: "Explode the Wave", tell: "Explode the Wave. From waves to lines facing out, and everybody’s in sequence after it.",
      ways: [
        way([TWO, WAVE], c("explode-the-wave"), "From normal waves.", "Lines facing out, in sequence. California Twirl, Square Thru 4, Trade By, Allemande.", c("california-twirl"), ALL4, BY),
        way([TWO, WAVE], c("explode-and"), "Explode And is only the start of it. You say what comes next.", "Facing lines, with their right-hand girl. Square Thru 2, Trade By, Allemande Left.", THRU, BY),
      ],
    },
    {
      id: "acey-deucey", name: "Acey Deucey", tell: "Acey Deucey. The centers trade while the ends circulate. Two things you know, at the same time.",
      ways: [
        way([TWO, WAVE], c("acey-deucey"), "From waves.", "Half of them have their corner now. Ends Circulate, Recycle, and it’s your Allemande!", c("circulate", "outsides"), RECYCLE),
        way([TWO, VEER], c("acey-deucey"), "From two-faced lines too.", "Still two-faced lines. Everybody’s with their opposite, out of sequence.", FERRIS),
      ],
    },
    {
      id: "linear-cycle", name: "Linear Cycle", tell: "Linear Cycle. From waves to facing lines. A Recycle leaves couples facing, and this leaves lines.",
      ways: [
        way([TWO, WAVE], c("linear-cycle"), "From normal waves.", "Facing lines, in sequence, with their right-hand girl. Square Thru 4, Trade By, Allemande.", ALL4, BY),
      ],
    },
    {
      id: "fan-the-top", name: "Fan the Top", tell: "Fan the Top. It’s the end of a Spin the Top. From two waves it makes one long one.",
      ways: [
        way([TWO, WAVE], c("fan-the-top"), "From two waves.", "A tidal wave, boys on the ends of it. Recycle, Square Thru 4, Trade By, Allemande.", RECYCLE, ALL4, BY),
        way([TWO, VEER], c("fan-the-top"), "And from two-faced lines.", "One long two-faced line. Wheel and Deal, Square Thru 4, Trade By, Allemande Left.", c("wheel-and-deal"), ALL4, BY),
      ],
    },
    {
      id: "grand-swing-thru", name: "Grand Swing Thru", tell: "Grand Swing Thru. It’s a Swing Thru for one long wave, so everybody but the very ends turns by the left.",
      ways: [
        way([TWO, SLIDE], c("grand-swing-thru"), "From lines, they step up to the long wave first.", "Still a tidal wave, in sequence. Half the boys have their corner now, and half don’t."),
      ],
    },
    {
      id: "follow-your-neighbor", name: "Follow Your Neighbor", tell: "Follow Your Neighbor. It starts like a Scoot Back and ends in a left-hand wave. You’ll nearly always say “and Spread”.",
      ways: [
        way([TWO, TOUCH], c("follow-your-neighbor"), "Touch a Quarter first.", "Left-hand waves, with the boys in the middle. Now you see why callers add the Spread.", c("and-spread")),
        way([TWO, TOUCH, c("follow-your-neighbor")], c("and-spread"), "And there’s the Spread.", "Normal right-hand waves! Circulate, Right and Left Thru, Allemande. That’s a keeper.", ON, FIX),
        way([STAR], c("and-spread"), "Spread can follow other calls as well.", "The centers slid apart and the others stepped up: lines. Star Thru, Centers Pass Thru, Allemande.", c("star-thru"), c("pass-thru", "centers")),
      ],
    },
    {
      id: "and-roll", name: "Roll", tell: "Roll. It’s an extra quarter for whoever was still turning, and nothing for the others. So it depends on the call before it.",
      ways: [
        way([TWO, TOUCH, c("scoot-back")], c("and-roll"), "They’ve just done a Scoot Back.", "Couples facing, all from one little word. They’re with their right-hand girl, out of sequence.", PASS, BY),
        way([TWO, WAVE, c("trade-the-wave")], c("and-roll"), "And after a Trade the Wave.", "Everybody turned a quarter. The boys are in the middle with a girl behind each of them."),
      ],
    },
    {
      id: "peel-off", name: "Peel Off", tell: "Peel Off. The leaders turn away and round, and the others follow to finish the line.",
      ways: [
        way([STAR, DOUBLE], c("peel-off"), "They’re facing out, one behind another.", "Facing lines. Star Thru, California Twirl, Centers Pass Thru, Allemande Left.", c("star-thru"), c("california-twirl"), c("pass-thru", "centers")),
        way([TWO, WAVE], c("peel-the-top"), "Peel the Top is that, and a Fan the Top.", "Left-hand waves, in sequence. It’s big and it’s smooth, so leave them time for it."),
      ],
    },
    {
      id: "relay-the-deucey", name: "Relay the Deucey", tell: "Relay the Deucey. It’s twenty beats, and it ends just as it began. A showpiece: call it, and enjoy the rest.",
      ways: [
        way([TWO, WAVE], c("relay-the-deucey"), "From normal waves.", "The same waves, and the same ones together. So Circulate, Right and Left Thru, Allemande still works.", ON, FIX),
      ],
    },
    {
      id: "spin-chain-the-gears", name: "Spin Chain the Gears", tell: "Spin Chain the Gears. Another long one that comes back to where it was. The Exchange doesn’t, so know which you called.",
      ways: [
        way([TWO, WAVE], c("spin-chain-the-gears"), "From normal waves.", "Nothing changed. Circulate, Right and Left Thru, Allemande Left.", ON, FIX),
        way([TWO, WAVE], c("spin-chain-and-exchange-the-gears"), "Now with the Exchange.", "Normal waves, but the boys are in sequence and the girls aren’t. Centers Circulate, Recycle, Square Thru 2, Allemande.", c("circulate", "centers"), RECYCLE, THRU),
      ],
    },
  ],
};

const OTHERS: Chapter = {
  name: "Plus from lines and diamonds",
  moves: [
    {
      id: "load-the-boat", name: "Load the Boat", tell: "Load the Boat. From facing lines to couples facing. The ends and the centers each have their own job, so give them twelve beats.",
      ways: [
        way([FOUR, SLIDE], c("load-the-boat"), "They’re in lines with their corners.", "Still their corners, out of sequence. Square Thru 2 gets the Allemande.", THRU),
        way([TWO, SLIDE], c("load-the-boat"), "Now from two hands.", "In sequence, with their right-hand girl. Pass Thru, Trade By, Allemande Left.", PASS, BY),
      ],
    },
    {
      id: "chase-right", name: "Chase Right", tell: "Chase Right. The girls lead and the boys chase, from couples facing out.",
      ways: [
        way([TWO, SLIDE, PASS], c("chase-right"), "All of them are facing out.", "Right-hand waves, girls facing in and boys facing out. A Hinge makes it a wave you know.", c("single-hinge")),
      ],
    },
    {
      id: "track-2", name: "Track 2", tell: "Track 2. After a Double Pass Thru, they go round single file and meet in waves.",
      ways: [
        way([STAR, DOUBLE], c("track-2"), "Star Thru and Double Pass Thru set it up.", "Normal right-hand waves. Circulate, Right and Left Thru, Allemande Left.", ON, FIX),
      ],
    },
    {
      id: "crossfire", name: "Crossfire", tell: "Crossfire. The ends cross fold while the centers trade and step ahead. From two-faced lines, it makes columns.",
      ways: [
        way([TWO, VEER], c("crossfire"), "Two-faced lines first.", "Columns, with their right-hand girl. You’ll hear a Coordinate or a Boys Run from columns."),
      ],
    },
    {
      id: "coordinate", name: "Coordinate", tell: "Coordinate. From columns to two-faced lines. It’s the big finish for a column.",
      ways: [
        way([TWO, SLIDE, TOUCH], c("coordinate"), "Touch a Quarter from lines gives you columns.", "Two-faced lines, normal couples. A Ferris Wheel or a Bend the Line goes well here.", FERRIS),
        way([TWO, SLIDE, TOUCH], c("triple-scoot"), "The columns can Triple Scoot too.", "Columns still, with the boys and girls in each other’s places. Boys Run gets you out.", c("run", "boys")),
      ],
    },
    {
      id: "diamond-circulate", name: "Diamond Circulate", tell: "Diamond Circulate. Everybody moves up one place round the diamond, so points become centers.",
      ways: [
        way([TWO, VEER, DIAMOND], c("diamond-circulate"), "Centers Hinge from two-faced lines made diamonds.", "Still diamonds, but now the girls are the points. Flip or Cut gets you out.", c("flip-the-diamond")),
      ],
    },
    {
      id: "flip-the-diamond", name: "Flip the Diamond", tell: "Flip the Diamond, and Cut the Diamond. The two ways out: Flip makes waves, and Cut makes two-faced lines.",
      ways: [
        way([TWO, VEER, DIAMOND], c("flip-the-diamond"), "Flip it.", "Right-hand waves, boys in the middle. So a Swing Thru’s good next, or a Boys Run.", SWING, RECYCLE),
        way([TWO, VEER, DIAMOND], c("cut-the-diamond"), "The same diamonds. Now cut them.", "Two-faced lines, half-sashayed. Boys and girls aren’t where they usually are, so look before you call."),
      ],
    },
    {
      id: "ping-pong-circulate", name: "Ping Pong Circulate", tell: "Ping Pong Circulate. The wave in the middle goes out, and the couples outside come in to make a new one.",
      ways: [
        way([c("pass-the-ocean", "heads")], c("ping-pong-circulate"), "The heads are in a wave, and the sides are watching.", "The same picture with everybody swapped. Extend, Right and Left Thru, Allemande! It did the Circulate’s work for you.", c("extend"), FIX),
      ],
    },
    {
      id: "dixie-grand", name: "Dixie Grand", tell: "Dixie Grand. Right, left, right, straight into an Allemande Left. It’s a great surprise ending.",
      ways: [
        way([STAR, c("zoom")], c("dixie-grand"), "Heads Star Thru and Zoom. It has to be in sequence first.", "And there’s the corner. Allemande Left! Without the Zoom it would be wrong.", LEFT),
      ],
    },
    {
      id: "teacup-chain", name: "Teacup Chain", tell: "Teacup Chain. Thirty-two beats, and everybody ends up at home. Say which ladies go to the center first.",
      ways: [
        way([], c("teacup-chain", "heads"), "Head ladies to the center.", "Home, just like a Grand Square. It’s lovely to watch, so don’t talk over it."),
        way([], c("teacup-chain", "sides"), "Now the side ladies.", "The same dance with the jobs swapped. The girls will thank you for both."),
      ],
    },
    {
      id: "allemande-thar", name: "Allemande Thar", tell: "Allemande Thar isn’t on today’s Mainstream list. But All 8 Spin the Top starts from one, so here it is.",
      ways: [
        way([], THAR, "From home.", "The boys are in a star, backing up. Slip the Clutch lets go and moves them up to the Allemande.", c("slip-the-clutch")),
        way([THAR], c("all-8-spin-the-top"), "Now All 8 Spin the Top.", "It’s a thar again, with somebody new. Call it once more and they’re back where they were.", c("all-8-spin-the-top"), c("slip-the-clutch")),
      ],
    },
  ],
};
export const PLUS: readonly Chapter[] = [FROM_WAVES, OTHERS];
