/**
 * 🧪 **What a class of dancers learns, and in what order** (2026-12-31, exploratory). Each move has the calls that get the dancers to where it can be danced, all of them taught before it, and what
 * NPC Ryan says about dancing it. Two couples can do the first lot of each level by themselves, from `START`; the rest want a square, from home. `class-list.test.ts` holds it all to square-one. Pure.
 */
import { SQUARED_SET, type Danced, type SquareCall, type SquareCallId, type SquareSet } from "square-one";
import { isLike } from "../guide/moves";
import { c } from "../guide/way";
import { offersFrom } from "../dance/offers";
import { levelOf, type Level } from "../levels/levels";
import { START } from "./start";

/** `call` is one way of calling it that's sure to be there after `setup`, and not the only one. */
interface Taught { readonly line: string; readonly setup: readonly SquareCall[]; readonly call: SquareCall }
export interface ClassMove extends Taught { readonly id: SquareCallId; readonly level: Level; readonly people: 4 | 8 }
/** The last of the calls is the move itself. */
function m(line: string, ...calls: readonly [...SquareCall[], SquareCall]): Taught {
  const call = calls.at(-1);
  if (call === undefined) throw new RangeError("class-list: a move without a call");
  return { line, setup: calls.slice(0, -1), call };
}

/** The first two are what everybody starts with. */
const FOUR_MAINSTREAM: readonly Taught[] = [
  m("Walk ahead past the one you’re facing, right shoulder to right shoulder, and stay facing that way.", c("pass-thru")),
  m("Turn round on your own spot, in toward your partner.", c("u-turn-back")),
  m("Boy’s right hand, girl’s left. She goes under, he goes round, and you end up side by side.", c("star-thru")),
  m("Pull by with the right, then a courtesy turn, and you’re facing back in.", c("right-and-left-thru")),
  m("Turn half by the right. Then whoever’s in the middle turns half by the left.", c("swing-thru")),
  m("Walk round each other, back to back, and never turn while you do it.", c("dosado")),
  m("Join hands and walk round to the left. Count the places, so you know when to stop.", c("circle-left", "all", 2)),
  m("The same circle, going to the right.", c("circle-right", "all", 2)),
  m("Up to the middle for four beats, and back for four. That’s one for the music.", c("star-thru"), c("forward-and-back")),
  m("Right hands in the middle, and walk forward round it.", c("right-hand-star", "all", 2)),
  m("Left hands in the middle, and you’ll go round the other way.", c("left-hand-star", "all", 2)),
  m("Take the arm I say, and walk round each other as far as I say.", c("swing-thru"), c("arm-turn", "all", 2, { way: "right" })),
  m("Step in close and swing. Finish with the girl on the boy’s right.", c("swing")),
  m("Slide across and trade places with your partner. You’ll both still face the same way.", c("half-sashay")),
  m("Like a Half Sashay, but one of you rolls across in front of the other.", c("rollaway")),
  m("Join inside hands. She goes under, he goes round, and you’ve turned your couple about.", c("california-twirl")),
  m("You and the one beside you turn about and trade places, right shoulders passing.", c("partner-trade")),
  m("Left hands joined, his right hand behind her, and turn together as a couple. He backs up.", c("courtesy-turn")),
  m("Ladies pull by with the right across the middle. Boys, be ready to courtesy turn the one who comes.", c("ladies-chain")),
  m("Right hand pull by, turn a quarter, left hand pull by. Count your hands, and don’t turn after the last one.", c("square-thru", "all", 2)),
  m("A Square Thru that starts with the left. Everything after that swaps hands as well.", c("left-square-thru", "all", 2)),
  m("Turn half round as a couple. The one on the left backs up.", c("wheel-around", "centers")),
  m("The same as a couple, the other way. This time the one on the right backs up.", c("reverse-wheel-around", "centers")),
  m("As a couple, go ahead and slide to the left, until you’re beside the other two.", c("veer-left")),
  m("As a couple, go ahead and slide to the right.", c("veer-right")),
  m("Stay with your partner, and trade places with the couple beside you.", c("veer-left"), c("couples-trade")),
  m("Each couple wheels in to face the other way. From a line of four, one couple ends up behind the other or facing them.", c("veer-left"), c("wheel-and-deal")),
  m("Let go in the middle of the line. The middles back up, the ends come forward, and you’re facing.", c("star-thru"), c("bend-the-line")),
  m("Right hands. She goes under, he goes round, and you’ve swapped places, still facing.", c("box-the-gnat")),
  m("Pass thru. Then boys turn right and girls turn left, with no hands.", c("slide-thru")),
  m("One couple makes an arch and the other dives under. If you’re facing out after it, California Twirl.", c("dive-thru")),
  m("Ladies go into the middle by the right, pick up the opposite boy, and take him home with you.", c("flutterwheel")),
  m("The boys lead this one, by the left, and pick up the opposite girl.", c("reverse-flutterwheel")),
  m("Keep going the way you’re already turning, a quarter more, with the couple you’re facing.", c("flutterwheel"), c("sweep-a-quarter", "all", undefined, { way: "left" })),
  m("Step up and take right hands. Now you’re in a wave, and your neighbors face the other way.", c("ocean-wave")),
  m("Dosado, and go on a little further, until you’re in a wave with right hands.", c("dosado-to-a-wave")),
  m("A Swing Thru that starts with the left. The middles turn by the right.", c("left-swing-thru")),
  m("In your wave, step forward and touch, then back and touch.", c("ocean-wave"), c("balance")),
  m("Trade places with the one I call you to. You’ll finish facing the other way.", c("ocean-wave"), c("trade", "boys")),
  m("Runners go round the one beside them, into that place. If somebody’s running round you, slide over into theirs.", c("star-thru"), c("run", "boys")),
  m("Move up one place, along the path you’re on.", c("veer-left"), c("circulate")),
  m("Pass thru, turn to face your partner, and step to a wave.", c("star-thru"), c("pass-the-ocean")),
  m("Touch right hands, and turn a quarter by the right.", c("touch-a-quarter")),
  m("Let go, step ahead, and take the next hand.", c("touch-a-quarter"), c("extend")),
  m("If you’re facing in, step in, turn by the hand and step back out. If you’re facing out, run into the empty place.", c("touch-a-quarter"), c("scoot-back")),
  m("Half of a Trade. Turn a quarter with the one whose hand you’ve got.", c("ocean-wave"), c("single-hinge")),
  m("Ends cross fold. Middles fold in behind them, and follow them round. You finish as couples, facing.", c("ocean-wave"), c("recycle")),
  m("Turn half. The new middles turn three quarters, while the ends move up a quarter round the outside.", c("spin-the-top")),
  m("Half of a Couples Trade, staying with your partner.", c("veer-left"), c("couples-hinge")),
  m("Hold on to the one beside you, and turn three quarters.", c("star-thru"), c("cast-off-three-quarters")),
  m("From a left-hand wave or a two-faced line, the middles trade, and then it’s a courtesy turn.", c("left-swing-thru"), c("chain-down-the-line")),
  m("Runners cross to the far place on the other side. If you’re not running, slide over to make room.", c("ocean-wave"), c("cross-run", "boys")),
  m("Step out and turn in, to face the one beside you, or their back.", c("square-thru", "all", 2), c("fold", "boys")),
  m("Like a Fold, but you go to the farther one.", c("ocean-wave"), c("cross-fold", "boys")),
  m("Face the middle of the line and walk past everybody, right shoulders. Then turn the way I say.", c("ocean-wave"), c("tag-the-line")),
  m("Tag the Line, and stop halfway, when you’ve got a right hand.", c("ocean-wave"), c("half-tag")),
  m("Tag the Line, and stop as the first ones meet in the middle.", c("ocean-wave"), c("quarter-tag")),
  m("Tag the Line, and stop when the last ones meet in the middle.", c("ocean-wave"), c("three-quarter-tag")),
  m("Leaders go out, round and back in behind. If you’re the one behind, just walk up.", c("dive-thru"), c("zoom")),
  m("Go between the two you’re facing. They step apart for you.", c("split-two", "centers")),
  m("The outside couple steps apart, and the couple behind walks up between them.", c("centers-in")),
  m("Both hands with the one you’re facing, circle left halfway, and step to a wave.", c("single-circle-to-a-wave")),
];
/** The rest of the square turns up for these. */
const EIGHT_MAINSTREAM: readonly Taught[] = [
  m("Your corner, by the left. Turn, and come back looking for your partner.", c("allemande-left")),
  m("Right hand to your partner and pull by. Then left, right, left, all round the ring.", c("right-and-left-grand")),
  m("Side by side with your partner, and walk round the set together.", c("promenade")),
  m("As a couple, turn and go to the couple on your right.", c("lead-right", "heads")),
  m("As a couple, turn and go to the couple on your left.", c("lead-left", "heads")),
  m("A Right and Left Grand with no hands.", c("weave-the-ring")),
  m("Turn your back on your partner, and go round the outside, past as many as I say.", c("separate", "heads", 1)),
  m("Sides face, and count four steps at a time. Turn on every fourth, until I say reverse.", c("grand-square", "heads")),
  m("Keep walking until you’ve passed two people, right shoulders.", c("star-thru", "heads"), c("double-pass-thru")),
  m("If you’re facing somebody, pass thru. If you’re facing out, trade with your partner.", c("pass-thru", "heads"), c("star-thru", "sides"), c("trade-by")),
  m("First couple goes left and the next goes right, and you come back to make lines.", c("pass-thru", "heads"), c("square-thru", "sides", 2), c("first-couple-go-left", "all", undefined, { way: "left" })),
  m("Couples facing out wheel round, and couples facing in walk into the middle.", c("square-thru", "heads", 2), c("veer-left"), c("ferris-wheel")),
  m("Allemande Left, but hang on, and give your right to your partner. That’s a ring of eight.", c("alamo-style")),
  m("The same as an Allemande Left, by the right.", c("allemande-left"), c("allemande-right")),
  m("One behind the other, walking round the ring.", c("single-file-promenade")),
  m("Turn round, and walk back the way you came.", c("promenade", "all", undefined, { into: "walking" }), c("backtrack", "boys")),
  m("A Promenade that goes round the other way.", c("wrong-way-promenade")),
  m("A Right and Left Grand, going the other way round.", c("arm-turn", "all", undefined, { way: "right", with: "partner" }), c("wrong-way-grand")),
  m("In a circle, some step in and back while the others slide past behind them. I’ll say who.", c("circle-left", "all", 1), c("ladies-in-men-sashay", "boys")),
  m("Stay in the star, and pick up a partner with your other arm.", c("left-hand-star", "boys", 3), c("star-promenade", "boys")),
];
const FOUR_PLUS: readonly Taught[] = [
  m("Step ahead out of the wave, turn in to face your partner, and pull by with the right.", c("ocean-wave"), c("explode-the-wave")),
  m("Trade with the one in your wave who’s facing the way you are.", c("ocean-wave"), c("trade-the-wave")),
  m("Hinge, fold in behind, go past each other, and peel to the right, or left from a left-hand wave.", c("ocean-wave"), c("linear-cycle")),
  m("The middles turn three quarters, while the ends move up a quarter round the outside.", c("fan-the-top")),
  m("On the right, go round to your right, to where the couple behind you is. On the left, run into the place they left.", c("square-thru", "all", 2), c("chase-right")),
  m("If you’re facing in, step in and turn three quarters by the hand. If you’re facing out, fold, follow, and roll into the wave.", c("touch-a-quarter"), c("follow-your-neighbor")),
  m("Leaders turn away and make a line. If you’re behind them, step up and turn away as well.", c("touch-a-quarter"), c("peel-off")),
  m("Leaders peel off while the others step ahead. Then everybody fans the top.", c("touch-a-quarter"), c("peel-the-top")),
  m("Step ahead, and turn a quarter in to face your partner. Then listen for the next bit.", c("ocean-wave"), c("explode-and")),
  m("The middles trade as the ends cross fold. Then the middles step ahead, and you’re in columns.", c("veer-left"), c("crossfire")),
  m("Move up to the next point of your diamond. If you were a center you’ll be a point, and the other way round.", c("veer-left"), c("single-hinge", "girls"), c("diamond-circulate")),
  m("Points flip over into the middle, while the centers move up to the next point.", c("veer-left"), c("single-hinge", "girls"), c("flip-the-diamond")),
  m("Points slide together and trade, while the centers move up to the next point.", c("veer-left"), c("single-hinge", "girls"), c("cut-the-diamond")),
  m("Whichever way you were turning, turn a quarter more on your spot.", c("star-thru"), c("and-roll", "all", undefined, { rolls: "rlrlrlrl" })),
  m("Slide apart, and let the ones behind you step up in between.", c("star-thru"), c("and-spread")),
];
const EIGHT_PLUS: readonly Taught[] = [
  m("Middles trade. Ends circulate.", c("square-thru", "heads", 2), c("ocean-wave"), c("acey-deucey")),
  m("A Swing Thru in one long wave. Everybody who can turns by the right, and then by the left.", c("separate", "heads", 1), c("grand-swing-thru")),
  m("All in columns: step in, turn by the hand, and step out. The two on the ends facing out run in behind.", c("separate", "heads", 1), c("touch-a-quarter"), c("triple-scoot")),
  m("Two tracks, back past the other four. One side goes round the outside, the other goes inside, to a wave.", c("pass-thru", "heads"), c("square-thru", "sides", 2), c("track-2")),
  m("Ends pass three people, right shoulders, and turn in. Middles pass, turn away, trade and pass.", c("separate", "heads", 1), c("load-the-boat")),
  m("Circulate one and a half. The middle six trade, and then the lonesome ones move up to the end.", c("separate", "heads", 1), c("touch-a-quarter"), c("coordinate")),
  m("Right, left, right, for three hands, and then you’ll find your corner.", c("star-thru", "heads"), c("dixie-grand")),
  m("In the wave, step out and turn about as a couple. If you’re outside, step in and make the wave.", c("pass-the-ocean", "heads"), c("ping-pong-circulate")),
  m("Turn half and three quarters, over and over, and take your turn on the outside. Remember who you are at the start.", c("square-thru", "heads", 2), c("relay-the-deucey")),
  m("Turn half, the middles turn three quarters and trade, and then fours make stars and turn them three quarters.", c("square-thru", "heads", 2), c("spin-chain-the-gears")),
  m("Like Spin Chain the Gears, but one of you leads your star across to the other side.", c("square-thru", "heads", 2), c("spin-chain-and-exchange-the-gears")),
  m("Ladies, two of you star in the middle while two turn with a boy. Then swap. Boys, turn whoever comes.", c("teacup-chain", "heads")),
];
/** Not in the Mainstream of 2026, but Plus dancers know them. */
const FOUR_OLDER: readonly Taught[] = [
  m("Circle left halfway. Then one lets go, and you spread out into a line.", c("circle-to-a-line")),
  m("Turn half by the right with the one you’re facing, let go, and step past.", c("turn-thru")),
  m("A Turn Thru by the left.", c("left-turn-thru")),
  m("Walkers go straight ahead. Dodgers slide over into the empty place.", c("walk-and-dodge", "boys")),
  m("The ones in front pull by with the right. Then touch a quarter by the left, to a wave.", c("dixie-style")),
];
/** All 8 Spin the Top is a Plus call, but it starts from a thar, and those are older. */
const EIGHT_OLDER: readonly Taught[] = [
  m("Partner by the left, corner by the right, and back to your partner for a courtesy turn.", c("do-paso")),
  m("Go all the way round your corner, and keep looking at them.", c("walk-around-the-corner")),
  m("Go round your partner, left shoulders.", c("allemande-left"), c("see-saw")),
  m("If you’re facing out, go out and round to the back of the next couple. The rest of you follow.", c("pass-thru", "heads"), c("cloverleaf", "heads")),
  m("Right hand pull by, and a left or a courtesy turn. I’ll say how many hands.", c("square-thru", "heads", 2), c("eight-chain-thru", "all", 2)),
  m("Pass thru. If you’re facing out after it, trade with your partner.", c("square-thru", "heads", 2), c("pass-to-the-center")),
  m("Turn half, middles turn three quarters, the new middles trade, and three quarters again. Ends, wait for them.", c("square-thru", "heads", 2), c("spin-chain-thru")),
  m("Left to your corner, right to your partner, on to the next by the left, and the boys back up in a star.", c("allemande-thar")),
  m("A thar that turns the other way.", c("wrong-way-thar")),
  m("Let go of the one beside you. Everybody moves ahead, to the next one.", c("allemande-thar"), c("slip-the-clutch")),
  m("Break the star, and turn half with the one you’ve got.", c("allemande-thar"), c("shoot-the-star")),
  m("Break the star, and go all the way round with the one you’ve got.", c("allemande-thar"), c("shoot-the-star-full-around")),
  m("From a thar, turn half. The ones in the middle star three quarters while the others move up.", c("allemande-thar"), c("all-8-spin-the-top")),
];

const withPeople = (people: 4 | 8, moves: readonly Taught[]): readonly ClassMove[] => moves.map((t) => ({ ...t, id: t.call.call, level: levelOf(t.call.call), people }));
export const CLASS_LIST: readonly ClassMove[] = [
  ...withPeople(4, FOUR_MAINSTREAM), ...withPeople(8, EIGHT_MAINSTREAM), ...withPeople(4, FOUR_PLUS), ...withPeople(8, EIGHT_PLUS), ...withPeople(4, FOUR_OLDER), ...withPeople(8, EIGHT_OLDER),
];
export const taughtAs = (id: string): ClassMove | null => CLASS_LIST.find((x) => x.id === id) ?? null;
/** The first they haven't been taught, that this many people can dance; `taught` is a class's own, from `classes.ts`. */
export const nextToLearn = (taught: Readonly<Record<string, unknown>>, people: 4 | 8): ClassMove | null => CLASS_LIST.find((x) => x.people <= people && taught[x.id] === undefined) ?? null;

/** Where they stand for it, and the call from there. */
export function demoOf({ people, setup, call }: ClassMove): { readonly before: readonly Danced[]; readonly at: SquareSet; readonly danced: Danced } {
  const find = (at: SquareSet, want: SquareCall): Danced => {
    const d = offersFrom(at).find((o) => isLike(o.call, want));
    if (d === undefined) throw new RangeError(`class-list: ${want.call} isn't there to call`);
    return d;
  };
  let at = people === 4 ? START : SQUARED_SET;
  const before = setup.map((k) => { const d = find(at, k); at = d.after; return d; });
  return { before, at, danced: find(at, call) };
}
