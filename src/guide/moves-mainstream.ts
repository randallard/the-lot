/**
 * 🧪 **The rest of Mainstream, a move at a time** (2026-12-30, exploratory): what each does to the set, the different ways it's called, and what gets them home
 * after it. They've danced them all, so he never says how. Every word about where it leaves them is held to square-one by `taught.test.ts`.
 */
import { BY, c, FIX, FOUR, GRAND, LEFT, PASS, SLIDE, STAR, TOUCH, TWO, VEER, WAVE, way, type Chapter } from "./way";

const THRU = c("square-thru", "all", 2);
const THREE = c("square-thru", "all", 3);
const ALL4 = c("square-thru", "all", 4);
const CENTERS3 = c("square-thru", "centers", 3);
const ROUND = c("circle-left", "all", 1);
const CHAIN = c("ladies-chain");
const FERRIS = c("ferris-wheel");
const WHEEL = c("wheel-and-deal");
const SWING = c("swing-thru");
const RECYCLE = c("recycle");
const DOUBLE = c("double-pass-thru");
const TURN = c("california-twirl", "outsides");
const ON = c("circulate");

const RING: Chapter = {
  name: "Rings, stars and Grands",
  moves: [
    {
      id: "circle-left", name: "Circle Left", tell: "Circle Left. Everybody moves and nobody changes, so it buys you time to think. Circle Right does the same.",
      ways: [
        way([], ROUND, "Just a quarter of the way round.", "A ring, still in sequence, everybody with their partner. You can Allemande Left right out of it.", LEFT),
        way([], c("circle-left", "heads", 2), "Now just the heads, halfway.", "The heads traded sides, so they’re out of sequence. Now Heads Square Thru 2 gets the Allemande, not 4.", TWO),
        way([], c("circle-right", "all", 1), "And to the right.", "The same ring. Going the other way helps when they’ve had a lot of turning left.", LEFT),
      ],
    },
    {
      id: "allemande-left", name: "Allemande Left", tell: "Allemande Left. It’s how nearly every dance gets home. You need everybody in sequence, with their corners.",
      ways: [
        way([FOUR], LEFT, "They’ve got their corners, in sequence.", "Everybody’s looking at their partner. Right and Left Grand!", GRAND),
        way([LEFT], c("allemande-right"), "From here you’d usually call the Grand. Try an Allemande Right.", "Right around their partner and back to their corner. So it’s Allemande Left again. A bit of play before the Grand.", LEFT),
        way([], c("arm-turn", "all", undefined, { way: "right", with: "partner" }), "From home, turn your partner by the right.", "There’s the corner, ready for an Allemande Left. A quick way to start from home.", LEFT),
      ],
    },
    {
      id: "right-and-left-grand", name: "Right and Left Grand", tell: "Right and Left Grand. All it needs is everybody’s right hand free for their partner, in order. An Allemande Left isn’t the only way there.",
      ways: [
        way([LEFT], GRAND, "The one you know.", "Home. That’s how most dances end."),
        way([LEFT], c("weave-the-ring"), "The same path with no hands.", "Home again. Weave the Ring when you want it to look different."),
        way([c("ladies-chain", "heads"), TWO, SWING], GRAND, "This one’s sneaky. They’re in waves, holding right hands with their partner.", "Home with no Allemande at all! Head Ladies Chain, Square Thru 2, Swing Thru, and there’s the Grand."),
        way([c("arm-turn", "all", undefined, { way: "right", with: "partner" })], c("wrong-way-grand"), "They’ve turned their partner by the right, so go the wrong way.", "All the way past, and they’re facing their corners. Allemande Left.", LEFT),
      ],
    },
    {
      id: "promenade", name: "Promenade", tell: "Promenade. You know it takes them home. It can also move two couples while the others wait.",
      ways: [
        way([], c("promenade", "heads", 2), "Send the heads halfway round the outside.", "The heads traded sides: out of sequence, and still partners. Heads Square Thru 2 fixes it.", TWO),
        way([], c("promenade", "heads", 1), "Now only a quarter.", "They’re behind the sides now. Centers Star Thru, Heads Lead Right, and it’s an Allemande.", c("star-thru", "centers"), c("lead-right", "heads")),
        way([], c("wrong-way-promenade", "heads", 1), "A quarter the wrong way.", "Behind the other couple this time. Centers Star Thru again, but it’s a Head Ladies Chain after it.", c("star-thru", "centers"), c("ladies-chain", "heads")),
        way([], c("single-file-promenade"), "Everybody, single file.", "Home. Good while you’re thinking, and it’s easy on new dancers."),
        way([c("promenade", "all", undefined, { into: "walking" })], c("backtrack", "boys"), "They’re promenading, and they’ll keep walking. Turn the boys back.", "Both circles keep moving, so everybody meets somebody new every few beats. Watch the picture, and Allemande Left when it says corners.", LEFT),
      ],
    },
    {
      id: "dosado", name: "Dosado", tell: "Dosado. They end up just where they began, so it fits anywhere they’re facing somebody.",
      ways: [
        way([], c("dosado", "heads"), "The heads, across the set.", "Nothing changed. It’s a warm-up, and it spreads the counts out."),
        way([LEFT], c("dosado"), "Allemande’s done, and they’re facing their partner.", "Still facing their partner, so the Grand’s still there.", GRAND),
        way([TWO], c("dosado-to-a-wave"), "This one stops in a wave.", "Right-hand waves, just as if they’d stepped to one. Circulate, Right and Left Thru, and you’ve got your Allemande.", ON, FIX),
      ],
    },
    {
      id: "swing", name: "Swing", tell: "Swing. It’s for fun, and it always leaves the girl on the boy’s right.",
      ways: [
        way([LEFT], c("swing"), "They’re facing their partner.", "Home, and everybody’s smiling. You can swing in place of the Grand."),
        way([], c("swing", "all", undefined, { with: "corner" }), "Now swing the corner. That’s singing call stuff.", "Every boy’s got his corner for a new partner. In a singing call you’d promenade her home.", c("pass-thru", "heads"), c("star-thru", "sides")),
      ],
    },
    {
      id: "right-hand-star", name: "Stars", tell: "Stars. Count how far they go, because that decides who they end up with.",
      ways: [
        way([], c("right-hand-star", "heads", 2), "The heads, halfway.", "The heads traded sides, so they’re out of sequence. It’s like a Right and Left Thru. Heads Square Thru 2 from here.", TWO),
        way([], c("right-hand-star", "boys", 2), "Just the boys, halfway.", "Every boy’s with his opposite, and in sequence. Four Ladies Chain puts it right.", c("ladies-chain", "girls")),
        way([], c("left-hand-star", "boys", 3), "The boys again, by the left, three quarters.", "Each boy’s beside his corner. A Star Promenade is next: the boys keep the star and take her along.", c("star-promenade", "boys")),
        way([c("left-hand-star", "boys", 3)], c("star-promenade", "boys"), "The boys’ star is still going. Pick up the corner.", "Everybody’s got their corner for a partner. You’ll know that from singing calls.", c("pass-thru", "heads"), c("star-thru", "sides")),
      ],
    },
    {
      id: "alamo-style", name: "Alamo Style", tell: "Allemande Left in the Alamo Style. It stops in a ring, everybody holding hands with the ones beside them.",
      ways: [
        way([], c("alamo-style"), "Straight from home.", "A big wave in a circle. They’re still next to their partner, and an Allemande Left takes them out.", LEFT),
        way([LEFT, TOUCH], c("balance"), "They’re in the ring. Give them a Balance.", "Forward and back. Balance gives them the beat, and it gives you four counts to think."),
        way([LEFT, TOUCH], SWING, "Now a Swing Thru in the ring.", "Each boy’s moved on to his opposite, and an Allemande Left works from here.", LEFT),
      ],
    },
    {
      id: "forward-and-back", name: "Forward and Back", tell: "Forward and Back. Eight counts, and nothing changes. New dancers love it, and so do callers who’ve lost their place.",
      ways: [
        way([], c("forward-and-back"), "Everybody up to the middle.", "Home, right where they were. The beat’s clearer to them now."),
      ],
    },
    {
      id: "grand-square", name: "Grand Square", tell: "Grand Square. Thirty-two counts from one call. You say who faces, and then you count for them.",
      ways: [
        way([], c("grand-square", "heads"), "Start with the heads facing.", "Home again. That’s a nice long break, and it looks great."),
        way([], c("grand-square", "sides"), "Now it’s the sides who face.", "The same thing with the jobs swapped. Save it for a singing call’s opener."),
      ],
    },
  ],
};

const COUPLES: Chapter = {
  name: "Couples and chains",
  moves: [
    {
      id: "lead-right", name: "Lead Right", tell: "Lead Right. The heads walk out to the couple on that side. It’s a quick start with no hands.",
      ways: [
        way([], c("lead-right", "heads"), "Heads to the right.", "Half the boys have their corner, and half don’t. Ladies Chain and Square Thru 3 sorts everybody out.", CHAIN, THREE),
        way([], c("lead-left", "heads"), "And to the left.", "The other half this time. Ladies Chain and a Pass Thru gets the Allemande.", CHAIN, PASS),
        way([c("lead-right", "heads")], VEER, "Lead Right, Veer Left. You’ve heard that a hundred times.", "Two-faced lines, and everybody’s with their partner. Bend the Line, Square Thru 2, Allemande.", c("bend-the-line"), THRU),
      ],
    },
    {
      id: "ladies-chain", name: "Ladies Chain", tell: "Ladies Chain. Only the girls trade places. So it changes who they’re with, and only the girls’ order.",
      ways: [
        way([], c("ladies-chain", "heads"), "The head ladies.", "The heads have their opposites, and the sides have their partners. Chain them back and you’re home.", c("ladies-chain", "heads")),
        way([], c("ladies-chain", "girls"), "All four ladies.", "Now it’s everybody with their opposite, in sequence. Four Ladies Chain again puts it back.", c("ladies-chain", "girls")),
        way([FOUR], CHAIN, "They had their corners. Chain the ladies.", "No Allemande now. But the same call again undoes it, so a full chain is safe any time.", CHAIN),
      ],
    },
    {
      id: "flutterwheel", name: "Flutterwheel", tell: "Flutterwheel. Here the girls lead, and it’s the boys who trade sides. A Reverse Flutterwheel is the boys leading, and the girls trade.",
      ways: [
        way([], c("flutterwheel", "heads"), "The heads.", "The girls stayed in sequence and the boys didn’t. Heads Lead Right, and it’s an Allemande Left!", c("lead-right", "heads")),
        way([], c("reverse-flutterwheel", "heads"), "Now a Reverse Flutterwheel.", "That comes out just like a Ladies Chain. So a Head Ladies Chain undoes it.", c("ladies-chain", "heads")),
        way([TWO, SLIDE], c("flutterwheel"), "From lines, everybody.", "Still lines. Pass Thru, Wheel and Deal, Centers Square Thru 3, Allemande.", PASS, WHEEL, CENTERS3),
      ],
    },
    {
      id: "sweep-a-quarter", name: "Sweep a Quarter", tell: "Sweep a Quarter. It’s an extra: they keep going the way they were already turning. So something has to turn them first.",
      ways: [
        way([TWO, SLIDE, c("flutterwheel")], c("sweep-a-quarter"), "They’ve just done a Flutterwheel, so they’re moving.", "That’s just where a Square Thru 2 puts them: right-hand girl, out of sequence. So you know your way from here."),
      ],
    },
    {
      id: "half-sashay", name: "Half Sashay", tell: "Half Sashay. Partners change places side by side. Now the boys are on the right, and calls come out differently.",
      ways: [
        way([], c("half-sashay", "heads"), "The heads.", "Same sequence, same partners, but the heads are sashayed. The next Star Thru won’t go where you’re used to."),
        way([TWO, SLIDE], c("rollaway"), "A Rollaway gets to the same place. The girl rolls across.", "Half-sashayed lines. A Star Thru fixes that by itself: then Trade By, and Allemande Left.", c("star-thru"), BY),
        way([ROUND], c("ladies-in-men-sashay", "girls"), "In a ring: ladies in, men sashay.", "Every boy’s got his corner on his right now. In circles, that’s how you pass the ladies along.", c("pass-thru", "heads"), c("star-thru", "sides")),
      ],
    },
    {
      id: "box-the-gnat", name: "Box the Gnat", tell: "Box the Gnat. They trade places and still face each other, but now they’re half-sashayed.",
      ways: [
        way([], c("box-the-gnat", "heads"), "The heads.", "The heads are sashayed, and out of sequence. A Heads Star Thru gets you straight to an Allemande Left.", STAR),
        way([FOUR], c("box-the-gnat"), "From corners, everybody.", "Still their corners, in sequence, but sashayed. Star Thru, and you can Allemande.", c("star-thru")),
      ],
    },
    {
      id: "partner-trade", name: "Partner Trade", tell: "Partner Trade. It turns a couple round, and nobody changes who they’re with. Compare it with a U-Turn Back, which leaves them sashayed.",
      ways: [
        way([TWO, SLIDE, PASS], c("partner-trade"), "They’re all facing out.", "Facing in, in sequence, with their right-hand girl. Square Thru 4, Trade By, Allemande.", ALL4, BY),
        way([TWO, SLIDE, PASS], c("u-turn-back"), "The same place, with a U-Turn Back.", "In sequence, but half-sashayed now. A Star Thru takes care of that."),
        way([TWO, SLIDE, PASS], c("wheel-around"), "Or turn them as a couple: Wheel Around.", "That comes out just like the Partner Trade. Pick whichever flows.", ALL4, BY),
      ],
    },
    {
      id: "courtesy-turn", name: "Courtesy Turn", tell: "Courtesy Turn. It’s the end of a Right and Left Thru or a Ladies Chain, and you can call it by itself.",
      ways: [
        way([c("pass-thru", "heads")], c("courtesy-turn", "heads"), "The heads passed thru, and they’re facing out.", "Pass Thru and Courtesy Turn: that’s a Right and Left Thru. They’re out of sequence, so Heads Square Thru 2 comes next.", TWO),
        way([STAR], c("wheel-around", "centers"), "The centers can turn round as couples too.", "Now they’re facing the couple behind them. It’s their corners, in sequence: Allemande Left!", LEFT),
        way([STAR], c("reverse-wheel-around", "centers"), "And the other way: a Reverse Wheel Around.", "The same place, turned to the right. Choose by which way they were going.", LEFT),
      ],
    },
    {
      id: "separate", name: "Separate", tell: "Separate. They turn their backs on each other and walk round the outside. Always say how many to go around, and where to stop.",
      ways: [
        way([], c("separate", "heads", 1), "Around one, to a line.", "Normal lines, and everybody’s got their corner. Square Thru 3, Allemande Left. That’s a good one to know.", THREE),
        way([], c("separate", "heads", 2), "Around two this time.", "Lines, but the boys are together on the left, and the girls on the right. Star Thru, Centers Pass Thru, Allemande.", c("star-thru"), c("pass-thru", "centers")),
        way([], c("separate", "heads", 1, { into: "middle" }), "Around one, and into the middle.", "Now they’re sashayed in the middle. The centers U-Turn Back, and there’s your Allemande Left!", c("u-turn-back", "centers")),
        way([TWO], c("split-two", "centers"), "Split Two is a cousin: through the couple you’re facing.", "The outsides are facing out, so a Trade By works. Then Square Thru 2, Allemande.", BY, THRU),
      ],
    },
    {
      id: "double-pass-thru", name: "Double Pass Thru", tell: "Double Pass Thru. Two couples behind two, and everybody goes all the way across.",
      ways: [
        way([STAR], DOUBLE, "Heads Star Thru sets it up.", "They’re all facing out, one couple behind another. The outsides California Twirl, then Square Thru 2 to the Allemande.", TURN, THRU),
        way([STAR, DOUBLE], c("first-couple-go-left", "all", undefined, { way: "left" }), "From there: first couple left, next couple right.", "Lines facing. Pass Thru, Wheel and Deal, Centers Square Thru 3, Allemande Left.", PASS, WHEEL, CENTERS3),
      ],
    },
    {
      id: "zoom", name: "Zoom", tell: "Zoom. The couple in front and the couple behind trade jobs. It fixes the sequence and leaves everybody with the same one.",
      ways: [
        way([STAR], c("zoom"), "Two couples in front, two behind.", "In sequence now! Double Pass Thru, Outsides California Twirl, and Allemande.", DOUBLE, TURN),
        way([STAR, DOUBLE], c("zoom"), "It works when they’re facing out as well.", "In sequence again. Turn the outsides round, and you’ve got the Allemande.", TURN),
      ],
    },
    {
      id: "left-square-thru", name: "Left Square Thru", tell: "Left Square Thru. It’s the same trip, starting with the left hand. What changes is which hand is free after it.",
      ways: [
        way([], c("left-square-thru", "heads", 4), "All four.", "Their corners, in sequence, just like the right-hand one. But they finish on a right hand, so the Allemande Left flows!", LEFT),
        way([], c("left-square-thru", "heads", 2), "And just two.", "The same as a Square Thru 2, out of sequence. But it’s the left hand that’s free now, so a Left Swing Thru flows.", c("left-swing-thru")),
      ],
    },
  ],
};

const LINES: Chapter = {
  name: "Lines, wheels and tags",
  moves: [
    {
      id: "veer-left", name: "Veer Left", tell: "Veer Left. It’s how you get into two-faced lines, and those lead everywhere: Ferris Wheel, Wheel and Deal, Bend the Line.",
      ways: [
        way([TWO], VEER, "Two hands, and then to the left.", "Right-hand two-faced lines. Couples Circulate, Wheel and Deal, and it’s your Allemande.", c("circulate", "couples"), WHEEL),
        way([TWO], c("veer-right"), "Now to the right.", "Left-hand lines this time. A left-hand Ferris Wheel is rarer, so your dancers will have to listen."),
        way([TWO, VEER], c("veer-right"), "Left and then right. Try it.", "The two together are a Pass Thru! So a Trade By’s next.", BY, THRU),
      ],
    },
    {
      id: "bend-the-line", name: "Bend the Line", tell: "Bend the Line. It turns any line to face the other one. It’s your way back to facing lines.",
      ways: [
        way([TWO, VEER], c("bend-the-line"), "From two-faced lines.", "Facing lines. Square Thru 3, Wheel and Deal, Centers Square Thru 3, Allemande.", THREE, WHEEL, CENTERS3),
        way([TWO, SLIDE, PASS], c("bend-the-line"), "And from lines facing out.", "In sequence, with their right-hand girl. Square Thru 4 and a Trade By gets the Allemande.", ALL4, BY),
      ],
    },
    {
      id: "ferris-wheel", name: "Ferris Wheel", tell: "Ferris Wheel. From two-faced lines to two couples in the middle and two behind. So it’s Centers after it.",
      ways: [
        way([TWO, VEER], FERRIS, "Square Thru 2, Veer Left, and now this.", "Everybody’s in sequence. Double Pass Thru, Outsides California Twirl, Allemande Left.", DOUBLE, TURN),
        way([FOUR, VEER], FERRIS, "The same thing from four hands.", "Out of sequence this time. But Centers Pass Thru, Square Thru 2, and it’s an Allemande.", c("pass-thru", "centers"), THRU),
      ],
    },
    {
      id: "couples-trade", name: "Couples Trade", tell: "Couples Trade. In two-faced lines, two couples in each line swap. It keeps the couples and changes where they are.",
      ways: [
        way([TWO, VEER], c("couples-trade"), "Two-faced lines first.", "Still right-hand two-faced lines. Ferris Wheel, Centers Square Thru 3, Allemande. That’s a classic.", FERRIS, CENTERS3),
        way([TWO, VEER], c("couples-hinge"), "A Couples Hinge is half of that.", "One long line across the set. Bend the Line gets you out of it.", c("bend-the-line"), PASS, BY),
      ],
    },
    {
      id: "chain-down-the-line", name: "Chain Down the Line", tell: "Chain Down the Line. The girls in the middle trade, and the boys turn them. It goes straight from two-faced lines to facing lines.",
      ways: [
        way([TWO, VEER], c("chain-down-the-line"), "The girls are in the middle, so it’s ready.", "Facing lines, with their right-hand girl, out of sequence. Square Thru 2, Trade By, Allemande.", THRU, BY),
      ],
    },
    {
      id: "tag-the-line", name: "Tag the Line", tell: "Tag the Line. You say how far they go: a quarter, half, three quarters, or all the way. Then you can say which way to face.",
      ways: [
        way([TWO, SLIDE, PASS], c("tag-the-line", "all", undefined, { face: "in" }), "All the way, and face in.", "Facing lines, half-sashayed. Star Thru, Trade By, Allemande Left.", c("star-thru"), BY),
        way([TWO, VEER], c("half-tag"), "Halfway, from two-faced lines.", "Right-hand waves, boys facing in and girls facing out. You could Scoot Back or Hinge from there.", c("scoot-back")),
        way([TWO, VEER], c("quarter-tag"), "A quarter: just the middle meets.", "A wave in the middle, and a couple each side. Extend, and you’ve got waves.", c("extend")),
        way([TWO, VEER], c("three-quarter-tag"), "Three quarters.", "The wave’s in the middle again, with the others facing out. After an Extend, they all are.", c("extend")),
      ],
    },
    {
      id: "centers-in", name: "Centers In", tell: "Centers In. The outsides move apart and the centers step up between them. You’ll nearly always follow it with a Cast Off 3/4.",
      ways: [
        way([STAR, DOUBLE], c("centers-in"), "They’re facing out, one couple behind another.", "One line each side, facing out. Now Cast Off 3/4 turns them in.", c("cast-off-three-quarters")),
        way([STAR, DOUBLE, c("centers-in")], c("cast-off-three-quarters"), "And there’s the Cast Off.", "Facing lines. Star Thru, Double Pass Thru, Outsides California Twirl, Allemande Left.", c("star-thru"), DOUBLE, TURN),
        way([TWO, SLIDE, PASS], c("cast-off-three-quarters"), "Cast Off works on its own, from lines facing out.", "It’s a Bend the Line the long way round. Square Thru 4, Trade By, Allemande.", ALL4, BY),
      ],
    },
  ],
};

const WAVES: Chapter = {
  name: "Waves",
  moves: [
    {
      id: "ocean-wave", name: "Step to a Wave", tell: "Step to a Wave. Half of modern calling starts here. Look at who’s on the ends and who’s in the middle.",
      ways: [
        way([TWO], WAVE, "From two hands.", "Right-hand waves, boys on the ends. Circulate, Right and Left Thru, Allemande Left. Remember that one!", ON, FIX),
        way([TWO], c("single-circle-to-a-wave"), "Single Circle to a Wave goes half round first.", "Waves again, but the girls are on the ends now. A Swing Thru uses that right hand.", SWING),
        way([TWO, SLIDE], c("pass-the-ocean"), "From lines, you Pass the Ocean.", "Right-hand waves, in sequence. Extend, Trade By, and it’s your Allemande.", c("extend"), BY),
      ],
    },
    {
      id: "swing-thru", name: "Swing Thru", tell: "Swing Thru. By the right, then the centers by the left. It puts the boys in the middle from a normal wave.",
      ways: [
        way([TWO, WAVE], SWING, "They’re in normal waves.", "Boys in the middle. That’s why Boys Run is what you hear next.", c("run", "boys"), FERRIS, CENTERS3),
        way([FOUR, WAVE], SWING, "Now start from four hands.", "Swing Thru again, then Right and Left Thru, and it’s an Allemande. Two in a row is good dancing.", SWING, FIX),
        way([TWO], c("left-swing-thru"), "A Left Swing Thru starts with the left.", "Left-hand waves. It’s the mirror: good for a change, and slower to dance.", c("run", "centers"), FERRIS, CENTERS3),
      ],
    },
    {
      id: "circulate", name: "Circulate", tell: "Circulate. Everybody moves up one place. Say who, and it becomes a tool: it changes who they’re with, and not the sequence.",
      ways: [
        way([TWO, WAVE], ON, "All eight, from waves.", "That took them from their right-hand girl to their corner. Right and Left Thru, Allemande Left.", FIX),
        way([TWO, WAVE], c("circulate", "girls"), "Now only the girls.", "Halfway there: everybody’s with their opposite. Send the boys round too, then Right and Left Thru, Allemande.", c("circulate", "boys"), FIX),
        way([TWO, VEER], c("circulate", "couples"), "Couples, in two-faced lines.", "Wheel and Deal, and it’s an Allemande. Without that Circulate, it isn’t.", WHEEL),
      ],
    },
    {
      id: "trade", name: "Trade", tell: "Trade. Two people swap places. Name anybody: boys, girls, centers, ends.",
      ways: [
        way([TWO, WAVE], c("trade", "girls"), "The girls are in the middle.", "Only the girls’ order changed, so half of it’s fixed: girls in sequence, boys out."),
        way([TWO, WAVE, SWING], c("trade", "boys"), "After a Swing Thru, the boys are.", "They’re all out of sequence, with their right-hand girl, as they were before the Swing Thru. But now the boys are in the middle."),
        way([TWO, WAVE], c("trade", "centers"), "Say Centers, and you needn’t look.", "The same as Girls Trade, because the girls were the centers. It’s handy when you’ve lost track of who’s where."),
      ],
    },
    {
      id: "run", name: "Run", tell: "Run. Somebody goes around the one beside them. It turns waves into two-faced lines, and columns into couples.",
      ways: [
        way([TWO, WAVE, SWING], c("run", "boys"), "Swing Thru, and the boys are ready to run.", "Two-faced lines, girls in the middle. Ferris Wheel, Centers Square Thru 3, Allemande Left.", FERRIS, CENTERS3),
        way([TWO, WAVE], c("run", "girls"), "The girls can run from the middle too.", "Two-faced lines, but half-sashayed. Bend the Line, Star Thru, Trade By, and you can Allemande.", c("bend-the-line"), c("star-thru"), BY),
        way([TWO, SLIDE, TOUCH], c("run", "boys"), "And from columns.", "Couples again. Trade By, Square Thru 2, Allemande.", BY, THRU),
        way([TWO, WAVE], c("cross-run", "centers"), "A Cross Run goes to the far end.", "The girls are on the ends now, in left-hand waves. A Recycle gets you out.", RECYCLE),
      ],
    },
    {
      id: "recycle", name: "Recycle", tell: "Recycle. From a wave back to couples facing. It’s the quickest way out.",
      ways: [
        way([TWO, WAVE], RECYCLE, "From normal waves.", "Couples facing, boys in sequence, girls out. Only the girls are wrong, so think of a Ladies Chain.", CHAIN),
        way([c("pass-the-ocean", "heads")], c("recycle", "centers"), "Just the wave in the middle.", "Everybody’s with their partner. Centers Star Thru and a Head Ladies Chain, and you’re home.", c("star-thru", "centers"), c("ladies-chain", "heads")),
      ],
    },
    {
      id: "pass-the-ocean", name: "Pass the Ocean", tell: "Pass the Ocean. Straight to a wave. With only the heads, it sets up a wave in the middle.",
      ways: [
        way([], c("pass-the-ocean", "heads"), "Right from home.", "A wave in the middle with the sides watching. Extend, Circulate, Right and Left Thru, Allemande!", c("extend"), ON, FIX),
        way([TWO, SLIDE], c("pass-the-ocean"), "And from lines.", "Two waves, in sequence. Extend, Trade By, Allemande Left.", c("extend"), BY),
      ],
    },
    {
      id: "extend", name: "Extend", tell: "Extend. Everybody goes ahead to the next hand. It’s how a wave in the middle meets the couples outside.",
      ways: [
        way([c("pass-the-ocean", "heads")], c("extend"), "The heads made a wave.", "Two right-hand waves. It’s just where Square Thru 2 and a Step to a Wave would put them.", ON, FIX),
        way([TWO, SLIDE, c("pass-the-ocean")], c("extend"), "Now from two waves.", "A wave in the middle, and the others facing out. So Trade By works, and then you can Allemande.", BY),
      ],
    },
    {
      id: "touch-a-quarter", name: "Touch a Quarter", tell: "Touch a Quarter. A wave where the boys face one way and the girls the other. That sets up Scoot Back, Hinge and Run.",
      ways: [
        way([TWO], TOUCH, "From two hands.", "Right-hand waves, boys facing in, girls facing out. A Scoot Back or a Hinge fits right here.", c("scoot-back")),
        way([TWO, SLIDE], TOUCH, "From lines, it makes columns.", "Two columns. Boys Run is what everybody’s waiting for: then Trade By, Square Thru 2, Allemande.", c("run", "boys"), BY, THRU),
      ],
    },
    {
      id: "scoot-back", name: "Scoot Back", tell: "Scoot Back. The ones facing in turn thru, and the ones facing out run into their places.",
      ways: [
        way([TWO, TOUCH], c("scoot-back"), "Touch a Quarter first, so the boys scoot.", "Now the girls are facing in, and nobody changed who they’re with. A second Scoot Back would put them back.", c("scoot-back")),
        way([TWO, WAVE], c("scoot-back"), "From a normal wave.", "The girls are on the ends now, so look before you call. Swing Thru and a Recycle will get them out.", SWING, RECYCLE),
      ],
    },
    {
      id: "single-hinge", name: "Hinge", tell: "Hinge. It’s half of a trade. Two of them make a whole one.",
      ways: [
        way([TWO, WAVE], c("single-hinge"), "From normal waves.", "Boys facing in, girls facing out. That’s a Touch a Quarter from two hands, exactly.", c("single-hinge")),
        way([TWO, SLIDE, TOUCH], c("single-hinge"), "And from columns.", "One long wave right across the set. Plus dancers do a lot from here."),
        way([TWO, WAVE], c("cast-off-three-quarters"), "Cast Off 3/4 goes the rest of the way.", "The girls are facing in this time, and the boys out. Three hinges, or one and a whole trade."),
      ],
    },
    {
      id: "spin-the-top", name: "Spin the Top", tell: "Spin the Top. From two waves it makes one long one, and from one long one it makes two.",
      ways: [
        way([TWO, WAVE], c("spin-the-top"), "From two waves.", "One tidal wave, and the boys are in the middle. Boys Run, Wheel and Deal gets you lines.", c("run", "boys"), WHEEL, ALL4, BY),
        way([TWO, SLIDE], c("spin-the-top"), "From lines, everybody steps up first.", "Two waves. Swing Thru, Extend, Trade By, Allemande Left.", SWING, c("extend"), BY),
      ],
    },
    {
      id: "fold", name: "Fold", tell: "Fold. Somebody steps in front of, or behind, the one beside them. A Cross Fold goes to the far one.",
      ways: [
        way([TWO, SLIDE, PASS], c("fold", "centers"), "They’re in lines facing out. Fold the centers.", "Couples facing, in sequence, with their right-hand girl. Pass Thru, Trade By, Allemande.", PASS, BY),
        way([TWO, WAVE], c("fold", "centers"), "From waves.", "Columns. Boys Run gets you couples again.", c("run", "boys")),
        way([TWO, WAVE], c("cross-fold", "centers"), "And a Cross Fold.", "Couples facing. The girls are in sequence, and the boys aren’t."),
      ],
    },
  ],
};
export const MAINSTREAM: readonly Chapter[] = [RING, COUPLES, LINES, WAVES];
