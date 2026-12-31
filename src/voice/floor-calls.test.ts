import * as fc from "fast-check";
import { SQUARED_SET, type Danced, type SquareSet } from "square-one";
import { describe, expect, it } from "vitest";
import { saying } from "../dance/called";
import { offersFrom } from "../dance/offers";
import { quartersTo, waitsFor } from "../dance/star-on";
import { calling, NOT_CALLING, pending, type Calling, type CallingAction } from "./calling-session";
import { asCall, hearForFloor, leftover, nameOf, onOffer, type Offers } from "./floor-calls";

const known = new WeakMap<SquareSet, readonly Danced[]>();
/** Worked out once for each set: the tests that say every call ask for the same ones over and over. */
const offers: Offers = (at) => { const list = known.get(at) ?? offersFrom(at); known.set(at, list); return list; };
const step = calling({ offers });
const hear = (text: string, at: SquareSet = SQUARED_SET) => hearForFloor(text, at, offers).map((h) => { const c = asCall(h); return c === null ? nameOf(h.id) : saying(c); });
/** Says something in one go, and gives the calls the floor takes. */
const take = (text: string, at: SquareSet = SQUARED_SET) => step(step(NOT_CALLING, { type: "start" }), { type: "heard", text, final: true, at: 0, stand: at });
const names = (taken: readonly Danced[]) => taken.map((d) => saying(d.call));
const after = (...texts: string[]) => texts.reduce<SquareSet>((at, t) => take(t, at).taken.at(-1)?.after ?? at, SQUARED_SET);
const waves = after("heads square thru two", "step to a wave");

describe("hearForFloor", () => {
  it("hears who, the call and how many hands, one after another", () => {
    expect(hear("heads square thru two step to a wave boys run couples circulate")).toEqual(["Heads Square Thru 2", "Step to a Wave", "Boys Run", "Couples Circulate"]);
    expect(names(take("heads square thru two step to a wave boys run couples circulate").taken)).toHaveLength(4);
  });
  it("hears All Eight Circulate as everybody's", () => {
    for (const said of ["all eight circulate", "all 8 circulate", "everybody circulate", "circulate"]) expect(names(take(said, waves).taken), said).toEqual(["Circulate"]);
  });
  it("hears numbers written as other words", () => {
    for (const [said, n] of [["heads square through for", 4], ["heads square thru to", 2], ["heads square through too", 2], ["heads square thru three", 3], ["heads square through", 4]] as const) expect(hear(said), said).toEqual([`Heads Square Thru ${String(n)}`]);
  });
  it("hears what phones wrote in October", () => {
    expect(hear("Ed's pass through")).toEqual(["Heads Pass Thru"]);
    expect(hear("sides squared through four")).toEqual(["Sides Square Thru 4"]);
    expect(hear("Allaman left right and left grand")).toEqual(["Allemande Left", "Right and Left Grand"]);
    expect(hear("touch quarter")).toEqual(["Touch a Quarter"]);
  });
  it("hears what a phone wrote over music", () => {
    expect(hear("Swing through Allaman left square through four")).toEqual(["Swing Thru", "Allemande Left", "Square Thru 4"]);
    expect(hear("Hellman left square through four")).toEqual(["Allemande Left", "Square Thru 4"]);
    expect(hear("on a man left square through four")).toEqual(["Allemande Left", "Square Thru 4"]);
    expect(hear("left square through four")).toEqual(["Left Square Thru 4"]);
    expect(hear("Starred through swinging through")).toEqual(["Star Thru", "Swing Thru"]);
    expect(hear("bend the line right through")).toEqual(["Bend the Line", "Right and Left Thru"]);
    expect(hear("right now through and the line")).toEqual(["Right and Left Thru", "Bend the Line"]);
    expect(hear("swing through in the line")).toEqual(["Swing Thru", "Bend the Line"]);
    expect(hear("Brighten left through")).toEqual(["Right and Left Thru"]);
    expect(hear("has the ocean beer left veer lift")).toEqual(["Pass the Ocean", "Veer Left", "Veer Left"]);
  });
  it("hears the thru in a square 23", () => {
    const doublePass = after("heads star thru");
    expect(names(take("Center Square 23", doublePass).taken)).toEqual(["Centers Square Thru 3"]);
    expect(names(take("centers square 2 3", doublePass).taken)).toEqual(["Centers Square Thru 3"]);
    expect(hear("Ed's square 24")).toEqual(["Heads Square Thru 4"]);
    expect(hear("heads square thru two three")).toEqual(["Heads Square Thru 2"]);
    expect(hear("heads square thru 2 swing thru", SQUARED_SET)).toEqual(["Heads Square Thru 2", "Swing Thru"]);
  });
  it("hears the centers' calls between two couples, and what follows them", () => {
    const doublePass = after("heads star thru");
    expect(names(take("centers swing through extend double pass through", doublePass).taken)).toEqual(["Centers Swing Thru", "Extend"]);
    expect(names(take("center step to a wave extend extend extend", doublePass).taken)).toEqual(["Centers Step to a Wave", "Extend", "Extend", "Extend"]);
    expect(names(take("double pass through", doublePass).taken)).toEqual(["Double Pass Thru"]);
    expect(names(take("centers pass through", doublePass).taken)).toEqual(["Centers Pass Thru"]);
  });
  it("hears the calls from couples, and says which it can't dance yet", () => {
    const eight = after("heads square through four");
    for (const [said, calls] of [
      ["veer left couples trade veer right", ["Veer Left", "Couples Trade", "Veer Right"]], ["veer left ferris wheel", ["Veer Left", "Ferris Wheel"]], ["pass through trade by", ["Pass Thru", "Trade By"]],
      ["pass to the center", ["Pass to the Center"]], ["slide through pass the ocean", ["Slide Thru", "Pass the Ocean"]], ["left square through four", ["Left Square Thru 4"]], ["left square thru 3", ["Left Square Thru 3"]],
      ["left swing through", ["Left Swing Thru"]], ["square through four", ["Square Thru 4"]],
    ] as const) expect(names(take(said, eight).taken), said).toEqual(calls);
    for (const [said, call] of [["heads lead right", "Heads Lead Right"], ["sides lead left", "Sides Lead Left"], ["heads pass the ocean", "Heads Pass the Ocean"], ["half sashay", "Half Sashay"], ["rollaway", "Rollaway"], ["heads you turn back", "Heads U-Turn Back"]] as const) expect(names(take(said).taken), said).toEqual([call]);
    for (const [said, call] of [["dive through", "Dive Thru"], ["box the nat", "Box the Gnat"], ["box the gnat", "Box the Gnat"]] as const) expect(names(take(said, eight).taken), said).toEqual([call]);
    expect(take("backtrack", eight).note).toMatchObject({ kind: "not-here" });
  });
  it("hears what's done with a partner and a corner round the edge of the set", () => {
    for (const [said, calls] of [["do paso", ["Do Paso"]], ["walk around your corner see saw your partner", ["Walk Around the Corner", "See Saw"]], ["all around the left hand lady see saw your taw", ["Walk Around the Corner", "See Saw"]], ["walk around the corner", ["Walk Around the Corner"]]] as const) expect(names(take(said).taken), said).toEqual(calls);
  });
  it("hears a promenade that keeps walking, only when that's said straight after it, and what's called to people who are", () => {
    for (const [said, calls] of [
      ["promenade keep walking", ["Promenade, Keep Walking"]], ["promenade don't stop", ["Promenade, Keep Walking"]], ["promenade don't stop don't slow down wheel around", ["Promenade, Keep Walking", "Wheel Around"]], ["promenade don't you dare stop", ["Promenade, Keep Walking"]],
      ["wrong way promenade keep walking promenade", ["Wrong Way Promenade, Keep Walking"]], ["promenade keep moving promenade home", ["Promenade, Keep Walking", "Promenade Home"]],
      ["single file promenade keep walking backtrack back track single file promenade home", ["Single File Promenade, Keep Walking", "Backtrack", "Backtrack", "Single File Promenade"]],
      ["allemande left promenade don't stop you turn back", ["Allemande Left", "Promenade, Keep Walking", "U-Turn Back"]],
      ["promenade keep walking girls backtrack", ["Promenade, Keep Walking", "Girls Backtrack"]], ["promenade don't stop ladies backtrack swing", ["Promenade, Keep Walking", "Girls Backtrack", "Swing"]], ["wrong way promenade keep walking men back track", ["Wrong Way Promenade, Keep Walking", "Boys Backtrack"]],
      ["promenade", ["Promenade Home"]], ["promenade home", ["Promenade Home"]], ["keep walking", []], ["don't stop", []], ["don't slow down", []], ["single file promenade", ["Single File Promenade"]],
    ] as const) expect(names(take(said).taken), said).toEqual(calls);
  });
  it("takes home as part of any promenade", () => {
    for (const said of ["wrong way promenade home", "single file promenade home", "promenade home"]) { const [only, ...more] = hearForFloor(said, SQUARED_SET, offersFrom); expect(only?.ends, said).toBe(said.split(" ").length); expect(more).toEqual([]); }
  });
  it("hears the Plus calls", () => {
    for (const [said, from, calls] of [
      ["acey deucey", waves, ["Acey Deucey"]], ["ac deucy", waves, ["Acey Deucey"]], ["explode the wave", waves, ["Explode the Wave"]], ["trade the wave", waves, ["Trade the Wave"]], ["fan the top", waves, ["Fan the Top"]],
      ["explode the wave chase right", waves, ["Explode the Wave", "Chase Right"]], ["trade the wave acey deucey explode the wave", waves, ["Trade the Wave", "Acey Deucey", "Explode the Wave"]],
      ["swing thru trade the wave acey deucey", waves, ["Swing Thru", "Trade the Wave", "Acey Deucey"]],
      // Not taken for what's in the middle of their names.
      ["swing thru centers trade", waves, ["Swing Thru", "Centers Trade"]], ["spin the top", waves, ["Spin the Top"]],
    ] as const) expect(names(take(said, from).taken), said).toEqual(calls);
  });
  it("hears seven more of them from where they start", () => {
    const lines = after("heads square through four", "slide through");
    const out = after("heads star through", "double pass through");
    for (const [said, from, calls] of [
      ["step to a wave grand swing through", lines, ["Step to a Wave", "Grand Swing Thru"]], ["grand left swing thru", lines, ["Grand Left Swing Thru"]], ["touch a quarter triple scoot", lines, ["Touch a Quarter", "Triple Scoot"]],
      ["follow your neighbor", waves, ["Follow Your Neighbor"]], ["follow your neighbour and roll", waves, ["Follow Your Neighbor", "& Roll"]], ["linear cycle", waves, ["Linear Cycle"]], ["peel the top", waves, ["Peel the Top"]], ["peel off", waves, ["Peel Off"]],
      ["explode and star through", waves, ["Explode and", "Star Thru"]], ["explode the wave", waves, ["Explode the Wave"]], ["explode and load the boat", waves, ["Explode and", "Load the Boat"]], ["swing thru boys run crossfire", waves, ["Swing Thru", "Boys Run", "Crossfire"]], ["load the boat", lines, ["Load the Boat"]], ["touch a quarter coordinate", lines, ["Touch a Quarter", "Coordinate"]], ["left touch a quarter co ordinate and roll", lines, ["Left Touch a Quarter", "Coordinate"]],
      ["track two", out, ["Track 2"]], ["ferris wheel and spread", after("heads square through four", "veer left"), ["Ferris Wheel", "& Spread"]], ["follow your neighbor and spread", waves, ["Follow Your Neighbor", "& Spread"]], ["dixie grand allemande left", after("heads star through"), ["Dixie Grand", "Allemande Left"]],
      ["track to swing through", out, ["Track 2", "Swing Thru"]], ["peel off", out, ["Peel Off"]],
    ] as const) expect(names(take(said, from).taken), said).toEqual(calls);
  });
  it("hears All 8 Spin the Top, and a Ping Pong Circulate", () => {
    const thar = after("allemande thar");
    for (const said of ["all 8 spin the top", "all eight spin the top"]) expect(names(take(said, thar).taken), said).toEqual(["All 8 Spin the Top"]);
    expect(names(take("all eight spin the top shoot the star", thar).taken)).toEqual(["All 8 Spin the Top", "Shoot the Star"]);
    expect(names(take("spin the top", waves).taken)).toEqual(["Spin the Top"]);
    const tag = after("heads pass the ocean");
    expect(names(take("ping pong circulate extend", tag).taken)).toEqual(["Ping Pong Circulate", "Extend"]);
  });
  it("hears the long ones", () => {
    for (const [said, calls] of [["relay the deucey", ["Relay the Deucey"]], ["relay the deucey swing through", ["Relay the Deucey", "Swing Thru"]], ["spin chain the gears", ["Spin Chain the Gears"]], ["spin chain and exchange the gears", ["Spin Chain and Exchange the Gears"]], ["spin chain exchange the gears", ["Spin Chain and Exchange the Gears"]], ["spin chain through", ["Spin Chain Thru"]]] as const) expect(names(take(said, waves).taken), said).toEqual(calls);
    for (const said of ["head ladies center for a teacup chain", "head ladies center teacup chain", "heads teacup chain"]) expect(names(take(said).taken), said).toEqual(["Head Ladies Center, Teacup Chain"]);
    expect(names(take("side ladies center for a teacup chain").taken)).toEqual(["Side Ladies Center, Teacup Chain"]);
  });
  it("hears the way into diamonds, and what there is to do there", () => {
    const lines = after("heads square through four", "veer left");
    for (const [said, calls] of [["girls hinge flip the diamond", ["Girls Hinge", "Flip the Diamond"]], ["girls hinge diamond circulate flip the diamond", ["Girls Hinge", "Diamond Circulate", "Flip the Diamond"]], ["centers hinge cut the diamond", ["Centers Hinge", "Cut the Diamond"]], ["girls hinge girls hinge", ["Girls Hinge", "Girls Hinge"]]] as const) expect(names(take(said, lines).taken), said).toEqual(calls);
  });
  it("hears & Roll after a call that anybody's turning at the end of, and not after one they're not", () => {
    const box = after("heads square through four");
    for (const [said, calls] of [["touch a quarter and roll", ["Touch a Quarter", "& Roll"]], ["slide through and roll", ["Slide Thru", "& Roll"]], ["touch a quarter & roll", ["Touch a Quarter", "& Roll"]], ["pass through and roll", ["Pass Thru"]], ["touch a quarter and roll star through", ["Touch a Quarter", "& Roll", "Star Thru"]], ["rollaway", ["Rollaway"]], ["touch a quarter and roll and roll", ["Touch a Quarter", "& Roll"]]] as const) expect(names(take(said, box).taken), said).toEqual(calls);
  });
  it("hears a thar, and the ways on from one", () => {
    for (const [said, calls] of [
      ["allemande left to an allemande thar", ["Allemande Thar"]], ["allemande thar slip the clutch allemande left", ["Allemande Thar", "Slip the Clutch", "Allemande Left"]],
      ["allemande thar shoot the star", ["Allemande Thar", "Shoot the Star"]], ["allemande thar shoot that star full around", ["Allemande Thar", "Shoot the Star, Full Around"]],
      ["wrong way thar shoot the star", ["Wrong Way Thar", "Shoot the Star"]],
    ] as const) expect(names(take(said).taken), said).toEqual(calls);
  });
  it("hears the older calls, with who walks and how many hands", () => {
    // Couples who are normal once they've pulled by, as an Eight Chain Thru needs.
    const box = after("heads square through four");
    const lines = after("heads square through four slide through");
    for (const [said, calls] of [
      ["turn through", ["Turn Thru"]], ["left turn through", ["Left Turn Thru"]], ["spin chain through", ["Spin Chain Thru"]], ["dixie style to a wave", ["Dixie Style to a Wave"]], ["dixie style", ["Dixie Style to a Wave"]],
      ["eight chain through", ["Eight Chain Thru"]], ["eight chain four", ["Eight Chain Four"]], ["eight chain two", ["Eight Chain Two"]], ["eight chain six", ["Eight Chain Six"]], ["step to a wave walk and dodge", ["Step to a Wave", "Walk and Dodge"]],
    ] as const) expect(names(take(said, box).taken), said).toEqual(calls);
    for (const [said, call] of [["boys walk girls dodge", "Boys Walk, Girls Dodge"], ["ladies walk men dodge", "Girls Walk, Boys Dodge"], ["boys walk and dodge", "Boys Walk, Girls Dodge"]] as const) expect(names(take(said, lines).taken), said).toEqual([call]);
    expect(take("walk and dodge", lines).note).toMatchObject({ kind: "who" });
    expect(names(take("heads turn through").taken)).toEqual(["Heads Turn Thru"]);
  });
  it("hears where a Separate goes, which way the first couple does, and whose chain it is", () => {
    const out = after("heads pass thru");
    for (const [said, call] of [
      ["heads separate around one to a line", "Heads Separate, Around 1 to a Line"], ["heads separate go around two to a line", "Heads Separate, Around 2 to a Line"], ["heads separate go around one into the middle", "Heads Separate, Around 1 to the Middle"],
      ["heads separate around two come into the middle", "Heads Separate, Around 2 to the Middle"], ["heads separate", "Heads Separate, Around 1 to a Line"], ["heads cloverleaf", "Heads Cloverleaf"], ["heads wheel around", "Heads Wheel Around"],
    ] as const) expect(names(take(said, out).taken), said).toEqual([call]);
    expect(names(take("centers reverse wheel around", after("heads star thru")).taken)).toEqual(["Centers Reverse Wheel Around"]);
    const done = after("heads star thru double pass thru");
    for (const [said, call] of [["first couple go left next couple go right", "First Couple Go Left, Next Go Right"], ["first couple left next right", "First Couple Go Left, Next Go Right"], ["first couple go right next couple go left", "First Couple Go Right, Next Go Left"]] as const) {
      expect(names(take(said, done).taken), said).toEqual([call]);
      expect(leftover(said, hearForFloor(said, done, offers)), said).toBe("");
    }
    for (const [said, call] of [["four ladies chain", "Four Ladies Chain"], ["heads ladies chain", "Heads Ladies Chain"], ["sides two ladies chain", "Sides Ladies Chain"]] as const) expect(names(take(said).taken), said).toEqual([call]);
  });
  it("hears the calls from waves and lines", () => {
    const boysOut = after("heads square thru four step to a wave");
    for (const [said, calls] of [
      ["hinge", ["Hinge"]], ["single hinge", ["Hinge"]], ["ends fold", ["Ends Fold"]], ["boys fold", ["Boys Fold"]], ["centers cross run", ["Centers Cross Run"]], ["centers cross fold", ["Centers Cross Fold"]], ["cast off three quarters", ["Cast Off 3/4"]], ["cast off 3 quarters", ["Cast Off 3/4"]],
    ] as const) expect(names(take(said, said === "boys fold" ? after("heads square thru four swing thru swing thru") : boysOut).taken), said).toEqual(calls);
    expect(names(take("swing thru swing thru recycle", boysOut).taken)).toEqual(["Swing Thru", "Swing Thru", "Recycle"]);
    expect(names(take("swing thru spin the top right and left thru", boysOut).taken)).toEqual(["Swing Thru", "Spin the Top", "Right and Left Thru"]);
    expect(names(take("veer left couples hinge", after("heads square thru four")).taken)).toEqual(["Veer Left", "Couples Hinge"]);
    expect(names(take("centers in cast off three quarters", after("heads star thru double pass thru")).taken)).toEqual(["Centers In", "Cast Off 3/4"]);
    expect(names(take("scoot back", after("heads square thru four touch a quarter")).taken)).toEqual(["Scoot Back"]);
  });
  it("hears how far to tag the line, and which way to face after", () => {
    const lines = after("heads square thru four veer left");
    for (const [said, calls] of [
      ["tag the line", ["Tag the Line"]], ["tag the line face in", ["Tag the Line, Face In"]], ["tag the line right", ["Tag the Line, Face Right"]], ["tag the line everybody face left", ["Tag the Line, Face Left"]], ["tag the line out", ["Tag the Line, Face Out"]],
      ["half tag", ["Half Tag"]], ["quarter tag", ["Quarter Tag"]], ["1/4 tag", ["Quarter Tag"]], ["three quarter tag", ["Three-Quarter Tag"]], ["3/4 tag", ["Three-Quarter Tag"]],
      ["tag the line face in pass through", ["Tag the Line, Face In", "Pass Thru"]], ["half tag swing through", ["Half Tag", "Swing Thru"]],
    ] as const) expect(names(take(said, lines).taken), said).toEqual(calls);
    // The right belongs to the next call here, though that doesn't fit after it.
    expect(names(take("tag the line right and left through", lines).taken)).toEqual(["Tag the Line"]);
  });
  it("hears how far to circle, and what goes on from it", () => {
    for (const [said, calls] of [
      ["circle left", ["Circle Left"]], ["circle left halfway", ["Circle Left Halfway"]], ["circle left half way around", ["Circle Left Halfway"]], ["circle right a quarter", ["Circle Right a Quarter"]], ["circle left three quarters", ["Circle Left Three Quarters"]],
      ["circle left all the way around", ["Circle Left"]], ["circle left allemande left", ["Circle Left", "Allemande Left"]], ["circle left halfway heads square thru four", ["Circle Left Halfway", "Heads Square Thru 4"]],
    ] as const) expect(names(take(said, SQUARED_SET).taken), said).toEqual(calls);
  });
  it("hears an Allemande Left in the Alamo Style from a plain one, and a Balance that isn't a Step to a Wave", () => {
    for (const [said, calls] of [
      ["allemande left alamo style balance", ["Allemande Left, Alamo Style", "Balance"]], ["allemande left in the alamo style swing through", ["Allemande Left, Alamo Style", "Swing Thru"]], ["allemande left right and left grand", ["Allemande Left", "Right and Left Grand"]],
      ["heads square through four step to a wave balance", ["Heads Square Thru 4", "Step to a Wave", "Balance"]],
    ] as const) expect(names(take(said, SQUARED_SET).taken), said).toEqual(calls);
  });
  it("hears a star by either name, and how far to turn it", () => {
    for (const [said, calls] of [
      ["heads star right", ["Heads Right Hand Star"]], ["heads right hand star halfway", ["Heads Right Hand Star Halfway"]], ["four boys star left three quarters", ["Boys Left Hand Star Three Quarters"]], ["heads star left heads star thru", ["Heads Left Hand Star", "Heads Star Thru"]],
      ["heads square thru four star right halfway veer left", ["Heads Square Thru 4", "Right Hand Star Halfway", "Veer Left"]],
    ] as const) expect(names(take(said, SQUARED_SET).taken), said).toEqual(calls);
  });
  it("hears up to the middle and back, however it's put", () => {
    for (const [said, calls] of [
      ["heads go up to the middle and back", ["Heads Forward and Back"]], ["forward and back", ["Forward and Back"]], ["up to the middle and back heads square thru four", ["Forward and Back", "Heads Square Thru 4"]],
    ] as const) expect(names(take(said, SQUARED_SET).taken), said).toEqual(calls);
  });
  it("hears how far the heads or the sides promenade, four quarters and all", () => {
    for (const [said, calls] of [
      ["heads promenade", ["Heads Promenade"]], ["heads promenade a quarter", ["Heads Promenade a Quarter"]], ["sides promenade half", ["Sides Promenade Halfway"]], ["heads promenade halfway", ["Heads Promenade Halfway"]],
      ["sides promenade three quarters", ["Sides Promenade Three Quarters"]], ["heads promenade 3/4", ["Heads Promenade Three Quarters"]], ["heads promenade four quarters", ["Heads Promenade"]], ["heads promenade all the way around", ["Heads Promenade"]],
      ["heads promenade once around", ["Heads Promenade"]], ["heads promenade full", ["Heads Promenade"]], ["circle left four quarters", ["Circle Left"]], ["promenade", ["Promenade Home"]],
      ["heads promenade halfway sides square thru four", ["Heads Promenade Halfway", "Sides Square Thru 4"]],
    ] as const) expect(names(take(said, SQUARED_SET).taken), said).toEqual(calls);
  });
  it("hears the other promenades: the wrong way, single file, and on from a star", () => {
    for (const [said, calls] of [
      ["heads wrong way promenade half", ["Heads Wrong Way Promenade Halfway"]], ["wrong way promenade", ["Wrong Way Promenade"]], ["single file promenade", ["Single File Promenade"]], ["girls single file promenade", ["Girls Single File Promenade"]],
      ["four boys star left star promenade", ["Boys Left Hand Star", "Boys Star Promenade"]], ["four boys star left halfway star promenade", ["Boys Left Hand Star Halfway", "Boys Star Promenade"]], ["star promenade", []],
    ] as const) expect(names(take(said, SQUARED_SET).taken), said).toEqual(calls);
  });
  it("hears a Grand Square by who faces, a Swing from a Swing Thru, and the ways round the ring", () => {
    for (const [said, calls] of [
      ["sides face grand square", ["Sides Face, Grand Square"]], ["heads face grand square", ["Heads Face, Grand Square"]], ["grand square", ["Sides Face, Grand Square"]], ["swing your partner", ["Swing"]], ["swing", ["Swing"]], ["swing your corner", ["Swing Your Corner"]], ["swing your corner and promenade", ["Swing Your Corner", "Promenade Home"]], ["circle left swing your corner", ["Circle Left", "Swing Your Corner"]],
      // Facing her, it's her or nobody.
      ["allemande left swing your corner", ["Allemande Left"]], ["allemande left swing your partner", ["Allemande Left", "Swing"]], ["allemande left allemande right swing your corner", ["Allemande Left", "Allemande Right", "Swing Your Corner"]], ["allemande left allemande right swing your partner", ["Allemande Left", "Allemande Right"]],
      ["allemande left weave the ring", ["Allemande Left", "Weave the Ring"]], ["allemande left allemande right wrong way grand", ["Allemande Left", "Allemande Right", "Wrong Way Grand"]], ["heads square thru four swing thru", ["Heads Square Thru 4", "Swing Thru"]],
    ] as const) expect(names(take(said, SQUARED_SET).taken), said).toEqual(calls);
  });
  it("hears a turn by the arm, by which hand and how far, and who's in for a sashay", () => {
    for (const [said, calls] of [
      ["heads square thru four step to a wave turn by the right halfway", ["Heads Square Thru 4", "Step to a Wave", "Turn by the Right Halfway"]], ["heads square thru four step to a wave arm turn three quarters", ["Heads Square Thru 4", "Step to a Wave", "Turn by the Right Three Quarters"]],
      ["heads square thru four step to a wave centers turn by the left", ["Heads Square Thru 4", "Step to a Wave", "Centers Turn by the Left"]], // Only the centers have left hands there.
      ["heads square thru four step to a wave turn by the left", ["Heads Square Thru 4", "Step to a Wave", "Centers Turn by the Left"]],
      ["circle left ladies in men sashay", ["Circle Left", "Ladies In, Men Sashay"]], ["circle right men in ladies sashay", ["Circle Right", "Men In, Ladies Sashay"]],
    ] as const) expect(names(take(said, SQUARED_SET).taken), said).toEqual(calls);
  });
  it("hears the heads touch a quarter, and what goes on from there", () => {
    for (const [said, calls] of [
      ["heads touch a quarter boys run", ["Heads Touch a Quarter", "Boys Run"]],
      ["sides touch a quarter centers circulate girls run", ["Sides Touch a Quarter", "Centers Circulate", "Girls Run"]],
      ["heads touch a quarter centers scoot back boys run", ["Heads Touch a Quarter", "Centers Scoot Back", "Boys Run"]],
    ] as const) expect(names(take(said, SQUARED_SET).taken), said).toEqual(calls);
  });
  it("hears centers in and what goes on from it, and scoot back from a quarter tag", () => {
    for (const [said, calls] of [
      ["heads square thru four centers in cast off three quarters", ["Heads Square Thru 4", "Centers In", "Cast Off 3/4"]],
      ["heads square thru four centers in centers run", ["Heads Square Thru 4", "Centers In", "Centers Run"]],
      ["heads pass the ocean scoot back", ["Heads Pass the Ocean", "Scoot Back"]],
    ] as const) expect(names(take(said, SQUARED_SET).taken), said).toEqual(calls);
  });
  it("puts a call to the center wave of a tag when nobody's named", () => {
    for (const [said, calls] of [
      ["sides pass the ocean recycle", ["Sides Pass the Ocean", "Centers Recycle"]],
      ["heads pass the ocean left swing thru", ["Heads Pass the Ocean", "Centers Left Swing Thru"]],
      ["heads pass the ocean swing thru recycle", ["Heads Pass the Ocean", "Centers Swing Thru", "Centers Recycle"]],
      ["heads square thru four slide thru touch a quarter centers trade", ["Heads Square Thru 4", "Slide Thru", "Touch a Quarter", "Centers Trade"]],
    ] as const) expect(names(take(said, SQUARED_SET).taken), said).toEqual(calls);
  });
  it("hears the left-handed ones, and a dosado to a wave", () => {
    for (const [said, calls] of [
      ["heads square thru four left step to a wave", ["Heads Square Thru 4", "Left Step to a Wave"]], ["heads square thru four step to a left hand wave", ["Heads Square Thru 4", "Left Step to a Wave"]],
      ["heads square thru four left touch a quarter", ["Heads Square Thru 4", "Left Touch a Quarter"]], ["sides left touch a quarter boys run", ["Sides Left Touch a Quarter", "Boys Run"]],
      ["heads square thru four left dosado dosado", ["Heads Square Thru 4", "Left Dosado", "Dosado"]], ["heads square thru four dosado to a wave", ["Heads Square Thru 4", "Dosado to a Wave"]],
      // The left there is the Allemande's.
      ["allemande left touch a quarter", ["Allemande Left", "Touch a Quarter"]], ["heads square thru four step to a wave", ["Heads Square Thru 4", "Step to a Wave"]],
    ] as const) expect(names(take(said, SQUARED_SET).taken), said).toEqual(calls);
  });
  it("hears a circle four, and a partner or a corner turned by the arm", () => {
    for (const [said, calls] of [
      ["heads circle left three quarters", ["Heads Circle Left Three Quarters"]], ["heads circle four left halfway", ["Heads Circle Left Halfway"]], ["heads square thru four circle four to the right three quarters", ["Heads Square Thru 4", "Circle Right Three Quarters"]],
      ["circle left halfway", ["Circle Left Halfway"]], ["heads square thru four slide thru circle four left", ["Heads Square Thru 4", "Slide Thru"]],
      ["turn your partner by the right turn your corner by the left", ["Turn Your Partner by the Right", "Turn Your Corner by the Left"]], ["turn your partner by the right to your corner", ["Turn Your Partner by the Right"]],
      ["turn your corner by the right", ["Turn Your Corner by the Right"]], ["turn your partner by the left", []], ["turn by the right", []], ["allemande left turn your corner by the left", ["Allemande Left"]],
      ["heads square thru four swing your corner", ["Heads Square Thru 4", "Swing Your Corner"]], ["heads square thru four courtesy turn", ["Heads Square Thru 4", "Courtesy Turn"]],
      ["boys left hand star three quarters star promenade your corner", ["Boys Left Hand Star Three Quarters", "Boys Star Promenade"]],
    ] as const) expect(names(take(said, SQUARED_SET).taken), said).toEqual(calls);
  });
  it("never picks up or turns anybody but who's named", () => {
    for (const [said, calls] of [
      ["boys left hand star star promenade your partner", ["Boys Left Hand Star", "Boys Star Promenade"]], ["boys left hand star star promenade your corner", ["Boys Left Hand Star", "Boys Star Promenade"]],
      ["boys left hand star three quarters star promenade your partner", ["Boys Left Hand Star Three Quarters", "Boys Star Promenade"]], ["boys left hand star halfway star promenade your corner", ["Boys Left Hand Star Halfway", "Boys Star Promenade"]],
      ["four ladies star right star promenade your partner", ["Girls Right Hand Star", "Girls Star Promenade"]], ["girls right hand star three quarters star promenade your corner", ["Girls Right Hand Star Three Quarters", "Girls Star Promenade"]],
      ["four ladies star right three quarters star promenade your partner", ["Girls Right Hand Star Three Quarters", "Girls Star Promenade"]],
      ["boys left hand star halfway star promenade", ["Boys Left Hand Star Halfway", "Boys Star Promenade"]], ["boys left hand star halfway boys left hand star halfway star promenade your partner", ["Boys Left Hand Star Halfway", "Boys Left Hand Star Halfway", "Boys Star Promenade"]],
      // From here everybody has their corner by the right, in a wave.
      ["heads square thru four step to a wave turn your corner by the right halfway", ["Heads Square Thru 4", "Step to a Wave", "Turn by the Right Halfway"]], ["heads square thru four step to a wave turn your partner by the right halfway", ["Heads Square Thru 4", "Step to a Wave"]],
      ["circle left halfway rollaway", ["Circle Left Halfway", "Rollaway"]], ["heads pass the ocean turn by the right halfway", ["Heads Pass the Ocean", "Centers Turn by the Right Halfway"]],
    ] as const) expect(names(take(said, SQUARED_SET).taken), said).toEqual(calls);
  });
  it("has a Star Promenade with whoever's named, when the star comes to them", () => {
    for (const [star, whom, on] of [["boys left hand star", "partner", 0], ["boys left hand star", "corner", 3], ["boys left hand star three quarters", "partner", 1], ["four ladies star right halfway", "corner", 1]] as const) {
      const [first, then] = take(`${star} star promenade your ${whom}`).taken;
      expect(first && then && quartersTo(first.after, waitsFor(then) ?? first.after), `${star} ${whom}`).toBe(on);
      expect(then?.picksUp).toBe(whom);
    }
  });
  it("hears the ends trade, and the centers run in a tidal wave", () => {
    for (const [said, calls] of [
      ["heads square thru four step to a wave ends trade", ["Heads Square Thru 4", "Step to a Wave", "Ends Trade"]],
      ["heads square thru four slide thru step to a wave centers run", ["Heads Square Thru 4", "Slide Thru", "Step to a Wave", "Centers Run"]],
      ["heads square thru four slide thru cast off three quarters", ["Heads Square Thru 4", "Slide Thru", "Cast Off 3/4"]],
    ] as const) expect(names(take(said, SQUARED_SET).taken), said).toEqual(calls);
  });
  it("tells an Allemande Right from an Allemande Left, and hears a Single Circle to a Wave", () => {
    const circle = after("heads square thru four allemande left");
    expect(names(take("allemande right allemande left", circle).taken)).toEqual(["Allemande Right", "Allemande Left"]);
    const facing = after("heads square thru four");
    expect(names(take("single circle to a wave", facing).taken)).toEqual(["Single Circle to a Wave"]);
    expect(names(take("allemande left", facing).taken)).toEqual(["Allemande Left"]);
    // Their partners aren't who they're facing, so it doesn't fit, and it isn't taken for a left.
    expect(names(take("allemande right", facing).taken)).toEqual([]);
  });
  it("takes a Sweep a Quarter only straight after a call that's still turning", () => {
    expect(names(take("heads flutter wheel sweep a quarter").taken)).toEqual(["Heads Flutterwheel", "Heads Sweep a Quarter"]);
    expect(names(take("sweep a quarter more", after("heads reverse flutterwheel")).taken)).toEqual(["Heads Sweep a Quarter"]);
    expect(take("heads sweep a quarter").taken).toEqual([]);
    // Everybody's where they were after a Dosado, but nobody's still turning.
    const turned = after("heads flutter wheel");
    expect(names(take("heads dosado sweep a quarter", turned).taken)).toEqual(["Heads Dosado"]);
    expect(names(take("sweep a quarter", turned).taken)).toEqual(["Heads Sweep a Quarter"]);
  });
  it("never hears a Trade in a stray thru", () => {
    for (const said of ["Hellman left through four", "star through through", "through", "bend the line through"]) for (const at of [SQUARED_SET, waves]) expect(hear(said, at).join(", "), said).not.toContain("Trade");
    expect(names(take("girls trade", waves).taken)).toEqual(["Girls Trade"]);
    expect(names(take("girls traded", waves).taken)).toEqual(["Girls Trade"]);
  });
  it("tells long names from the short ones inside them", () => {
    expect(hear("swing through")).toEqual(["Swing Thru"]);
    expect(hear("left swing thru")).toEqual(["Left Swing Thru"]);
    expect(hear("double pass thru")).toEqual(["Double Pass Thru"]);
    expect(hear("right and left thru")).toEqual(["Right and Left Thru"]);
    expect(hear("heads right and left thru")).toEqual(["Heads Right and Left Thru"]);
    expect(hear("two ladies chain")).toEqual(["Ladies Chain"]);
  });
  it("leaves what isn't part of a call, for the page to show", () => {
    expect(leftover("heads square thru two and then boys", hearForFloor("heads square thru two and then boys", SQUARED_SET, offers))).toBe("then boys");
    expect(leftover("good evening", [])).toBe("good evening");
    expect(leftover("star thru", hearForFloor("star thru", SQUARED_SET, offers))).toBe("");
  });
  it("hears nothing in talk", () => {
    for (const talk of ["", "okay is everybody ready", "thank you all for coming tonight", "how was your weekend"]) expect(hear(talk), talk).toEqual([]);
  });
  it("hears every call on offer, said as the page says it, from anywhere the calls reach", { timeout: 60000 }, async () => {
    await fc.assert(fc.property(fc.array(fc.nat(), { maxLength: 8 }), (picks) => {
      let at = SQUARED_SET;
      for (const p of picks) { const now = offers(at); at = now[p % Math.max(1, now.length)]?.after ?? at; }
      for (const d of offers(at)) {
        const [heard, ...more] = hearForFloor(saying(d.call), at, offers);
        expect(more, saying(d.call)).toEqual([]);
        expect(heard === undefined ? null : onOffer(heard, offers(at))?.call, saying(d.call)).toEqual(d.call);
      }
    }), { numRuns: 30 });
  });
});

describe("calling", () => {
  const say = (s: Calling, text: string, final = false, at = 0, stand = s.taken.at(-1)?.after ?? SQUARED_SET) => step(s, { type: "heard", text, final, at, stand });
  const still = (s: Calling) => step(s, { type: "still", at: 0, stand: s.taken.at(-1)?.after ?? SQUARED_SET });
  const on = step(NOT_CALLING, { type: "start" });
  it("takes a call when another follows, or when the words stand still, and only once", () => {
    let s = say(on, "heads square thru two");
    expect(s.taken).toHaveLength(0);
    expect(pending(s)).toHaveLength(1);
    s = say(s, "heads square thru two step to a wave");
    expect(names(s.taken)).toEqual(["Heads Square Thru 2"]);
    s = still(s);
    expect(names(s.taken)).toEqual(["Heads Square Thru 2", "Step to a Wave"]);
    s = say(still(s), "Heads square through 2 step to a wave", true);
    expect(s.taken).toHaveLength(2);
    expect(s.now).toBeNull();
  });
  it("doesn't dance a call again when an early word changes later", () => {
    let s = still(say(on, "heads square thru two step to a wave"));
    s = still(say(s, "ads square two step to a wave boys run"));
    expect(names(s.taken)).toEqual(["Heads Square Thru 2", "Step to a Wave", "Boys Run"]);
  });
  it("still takes a call whose first word stood still by itself", () => {
    const s = step(say(step(NOT_CALLING, { type: "start" }), "swing", false, 0, waves), { type: "still", at: 0, stand: waves });
    expect(s.taken).toHaveLength(0);
    expect(names(step(step(s, { type: "heard", text: "swing thru", final: false, at: 1, stand: waves }), { type: "still", at: 0, stand: waves }).taken)).toEqual(["Swing Thru"]);
  });
  it("drops the last final sent again, and takes the same call said again", () => {
    const first = say(on, "sides star thru", true, 1000);
    const known = first.taken.length;
    expect(say(first, "sides star thru", true, 1300).taken).toHaveLength(known);
    const dosado = say(on, "heads dosado", true, 1000);
    expect(names(say(dosado, "heads dosado", true, 4000).taken)).toEqual(["Heads Dosado", "Heads Dosado"]);
  });
  it("says a Swing with the corner doesn't fit when he's facing his partner, and never takes it for one with her", () => {
    const said = take("allemande left swing your corner");
    expect(said.note).toMatchObject({ kind: "not-here", heard: { id: "swing", with: "corner" } });
  });
  it("says why it didn't take one", () => {
    expect(take("star thru", waves).note).toMatchObject({ kind: "not-here" });
    // Everything in the vocabulary is danced, so this one's only from what somebody's taught it.
    const [never] = hearForFloor("chain reaction", SQUARED_SET, offersFrom, [{ id: "chain-reaction", words: ["chain", "reaction"] }]);
    expect(never && asCall(never)).toBeNull();
    expect(nameOf("chain-reaction")).toBe("Chain-reaction");
    expect(take("slip the clutch").note).toMatchObject({ kind: "not-here" });
    expect(take("run", waves).note).toMatchObject({ kind: "who" });
    expect(take("good evening").note).toMatchObject({ kind: "no-call" });
  });
  it("only ever takes calls that can be danced one after another, and never takes one back", async () => {
    const words = fc.constantFrom("heads", "sides", "boys", "centers", "square thru", "two", "swing", "thru", "run", "step to a wave", "circulate", "trade", "star thru", "allemande left", "right and left grand", "hello", "bend the line", "pass thru");
    const action = fc.oneof(
      { weight: 5, arbitrary: fc.record({ type: fc.constant("heard" as const), text: fc.array(words, { maxLength: 7 }).map((w) => w.join(" ")), final: fc.boolean(), at: fc.nat(10_000) }) },
      { weight: 2, arbitrary: fc.constant({ type: "still" as const, at: 0 }) },
      { weight: 1, arbitrary: fc.constantFrom({ type: "start" as const }, { type: "stop" as const }) },
    );
    await fc.assert(fc.property(fc.array(action, { maxLength: 25 }), (actions) => {
      let s = on;
      let stand = SQUARED_SET;
      for (const a of actions) {
        const full: CallingAction = a.type === "heard" || a.type === "still" ? { ...a, stand } : a;
        const next = step(s, full);
        const fresh = a.type === "start" || a.type === "stop" ? [] : next.taken.slice(s.taken.length);
        if (a.type === "heard" || a.type === "still") expect(next.taken.slice(0, s.taken.length)).toEqual(s.taken);
        for (const d of fresh) {
          expect(offers(stand).map(({ call }) => call)).toContainEqual(d.call);
          stand = d.after;
        }
        expect(next.now === null || next.now.dealt <= next.now.calls.length).toBe(true);
        s = next;
      }
    }), { numRuns: 60 });
  });
});
