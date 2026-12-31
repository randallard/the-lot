import { dance, DANCERS, formationOf, SQUARED_SET, startOf, type SquareCall, type SquareSet } from "square-one";
import { beforeAll, expect, it } from "vitest";
import { called, GRANDS, saying } from "../dance/called";
import { offersFrom } from "../dance/offers";
import { newParty } from "../dance/party";
import { CLASS_LIST, demoOf, taughtAs } from "./class-list";
import { US } from "./start";
import type { Point, Stroke } from "./thumbs";
import { askedOf, howTo, inShort, judge, type Asked, type Want } from "./wants";

/** Degrees, more than nothing to the left, from one beat to another. */
function turnedIn(spot: (beat: number) => { readonly yaw: number }, from: number, to: number): number {
  let sum = 0;
  for (let b = from; b < to - 0.01; b += 0.05) { const by = spot(b + 0.05).yaw - spot(b).yaw; sum += Math.atan2(Math.sin(by), Math.cos(by)); }
  return (sum * 180) / Math.PI;
}
interface One { readonly name: string; readonly id: string; readonly asked: readonly Asked[]; readonly beats: number; readonly drawn: readonly (readonly ("left" | "right")[])[]; readonly aside: number; /** From before it to after it, for a call with one part. */ readonly ahead: number }
const all: One[] = [];
/** A walk through what there is to call, a few of each formation, as every dancer sees it. */
beforeAll(() => {
  const set = newParty(1, 1, 3.8).sets[0];
  if (set === undefined) throw new Error("nobody came");
  const key = (s: SquareSet) => DANCERS.map((k) => `${s[k].x.toFixed(1)},${s[k].y.toFixed(1)},${String(s[k].facing)}`).join("|");
  const seen = new Set([key(SQUARED_SET)]);
  const per = new Map<string, number>();
  const queue: SquareSet[] = [SQUARED_SET];
  for (const at of queue) {
    const said = new Set<string>();
    for (const d of offersFrom(at)) {
      const say = saying(d.call);
      if (said.has(say)) continue;
      said.add(say);
      const c = called(set, at, d);
      DANCERS.forEach((me, n) => {
        const asked = askedOf(at, d, me);
        const [a, b] = [startOf(at, d.call)[me], d.after[me]];
        const [x, y, r] = [b.x - a.x, b.y - a.y, (a.facing * Math.PI) / 180];
        all.push({
          name: `${say} from ${String(formationOf(at))}, ${me}`, id: d.call.call, asked, beats: c.beats, aside: y * Math.cos(r) - x * Math.sin(r), ahead: x * Math.cos(r) + y * Math.sin(r),
          drawn: asked.map((p) => [...new Set((c.uses[n] ?? []).filter((u) => Math.min(u.to, p.to) - Math.max(u.from, p.from) > 0.6).map((u) => (u.side === 0 ? "left" as const : "right" as const)))]),
        });
      });
      const [k, f] = [key(d.after), String(formationOf(d.after))];
      if (!seen.has(k) && (per.get(f) ?? 0) < 2) { seen.add(k); per.set(f, (per.get(f) ?? 0) + 1); queue.push(d.after); }
    }
  }
}, 60000);
const wrong = (is: (o: One) => boolean): readonly string[] => [...new Set(all.filter(is).map((o) => o.name))].slice(0, 12);

it("sees every call there is, near enough", () => { expect(new Set(all.map((o) => o.id)).size).toBeGreaterThanOrEqual(120); });
it("asks for something from the first beat to the last, without a gap", () => {
  expect(wrong(({ asked, beats }) => asked[0]?.from !== 0 || Math.abs((asked.at(-1)?.to ?? 0) - beats) > 0.01 || asked.some((p, k) => k > 0 && p.from !== asked[k - 1]?.to))).toEqual([]);
});
it("never asks for one hand while they're drawn giving only the other", () => {
  expect(wrong(({ asked, drawn }) => asked.some(({ want: { hands } }, k) => { const [hand, up] = [hands[0], drawn[k] ?? []]; return hands.length === 1 && hand !== undefined && up.length === 1 && !up.includes(hand); }))).toEqual([]);
});
it("says slide for whoever goes sideways without turning, the way they go, and never walk ahead", () => {
  const slides = all.filter(({ id, asked }) => !id.startsWith("circle-") && asked.length === 1 && asked[0]?.want.act === "slide");
  expect(new Set(slides.map((o) => o.id))).toEqual(new Set(["half-sashay", "rollaway", "ladies-in-men-sashay", "run", "cross-run", "walk-and-dodge", "and-spread", "veer-left", "veer-right"]));
  expect(slides.filter(({ asked, aside }) => (asked[0]?.want.way === "left") !== aside > 0).map((o) => o.name)).toEqual([]);
});
it("goes left in a Circle Left, and right in a Circle Right", () => {
  for (const [id, way] of [["circle-left", "left"], ["circle-right", "right"], ["single-circle-to-a-wave", "left"]] as const) {
    const round = all.filter((o) => o.id === id).flatMap(({ asked }) => asked.map((p) => p.want)).filter(({ act }) => act === "slide");
    expect(round.length).toBeGreaterThan(0);
    expect(round.every((w) => w.way === way && !w.half)).toBe(true);
  }
});
it("doesn't ask for the same thing twice over", () => {
  expect(wrong(({ asked }) => asked.some(({ want }, k) => { const was = asked[k - 1]?.want; return was !== undefined && want.act === was.act && ["wait", "ahead"].includes(want.act); }))).toEqual([]);
});
it("leaves time for each, but for the last steps of a tag", () => {
  expect([...new Set(all.filter(({ asked }) => asked.some((p) => p.want.act !== "wait" && p.to - p.from < 2)).map((o) => o.id))].sort()).toEqual(["half-tag", "quarter-tag", "tag-the-line", "three-quarter-tag"]);
});

/** A thumb doing what it's asked, or its opposite. */
function thumb(want: Want, flip = false): Stroke {
  const way = (want.way === "right") !== flip ? 1 : -1;
  const up = (want.act === "back") !== flip ? 1 : -1;
  const at = (u: number): Omit<Point, "beat"> => {
    if (want.act === "give") return { x: 100, y: 300 };
    if (want.act === "ahead" || want.act === "back") return { x: 100, y: 300 + 80 * up * u };
    if (!want.half) return { x: 100 + 70 * way * u, y: 300 };
    const a = (u * 170 * Math.PI) / 180;
    return { x: 100 + 50 * way * (1 - Math.cos(a)), y: 300 - 50 * Math.sin(a) };
  };
  return { side: want.hands[0] ?? "right", up: 1, points: Array.from({ length: 25 }, (_, k) => ({ ...at(k / 24), beat: (0.6 * k) / 24 })) };
}
it("asks for nothing a thumb can't do, and can tell it from the opposite", () => {
  const wants = new Map(all.flatMap(({ asked }) => asked.map(({ want }) => [`${howTo(want)} ${want.hands.join()}`, want] as const)));
  expect(wants.size).toBeGreaterThan(15);
  for (const [name, want] of wants) {
    if (want.act === "wait") continue;
    expect(judge(want, [thumb(want)], 0, 0, 3, 1).done, name).not.toBeNull();
    if (want.act !== "give") expect(judge(want, [thumb(want, true)], 0, 0, 3, 1).done, name).toBeNull();
  }
});
it("asks for a turn the way they're drawn turning, and doesn't call a half a quarter", () => {
  const set = newParty(1, 1, 3.8).sets[0];
  if (set === undefined) throw new Error("nobody came");
  const off: string[] = [];
  for (const move of CLASS_LIST) {
    // They turn out and then back in, going round: it's the first of it that's asked for. In a Teacup Chain he's faced her already.
    if (["separate", "grand-square", "teacup-chain", "courtesy-turn"].includes(move.id)) continue;
    const { at, danced } = demoOf(move);
    const c = called(set, at, danced);
    for (const me of move.people === 4 ? US : DANCERS) for (const { from, to, want } of askedOf(at, danced, me)) {
      if (want.act !== "turn") continue;
      const drawn = turnedIn((b) => c.spot(DANCERS.indexOf(me), b), from, to) * (want.way === "left" ? 1 : -1);
      if (drawn < 40 || (!want.half && drawn > 135)) off.push(`${move.id} ${me} ${howTo(want)}: ${drawn.toFixed(0)}`);
    }
  }
  expect(off).toEqual([]);
});
it("goes right, left, right, left in a Grand, and only walks in a promenade", () => {
  const asks = (id: string) => { const move = taughtAs(id); if (move === null) throw new Error(id); const { at, danced } = demoOf(move); return new Set(DANCERS.map((k) => askedOf(at, danced, k).map(({ want }) => inShort(want)).join(", "))); };
  for (const id of ["right-and-left-grand", "wrong-way-grand"]) expect(asks(id)).toEqual(new Set(["Right hand, Left hand, Right hand, Left hand"]));
  // From wherever it's called. While half of them promenade, the others step in and back out.
  expect([...new Set(all.filter((o) => o.id === "promenade" || o.id === "wrong-way-promenade").flatMap(({ asked }) => asked.map(({ want }) => inShort(want))))]).toEqual(["Walk ahead"]);
  for (const id of ["promenade", "wrong-way-promenade", "single-file-promenade", "weave-the-ring", "star-promenade"]) expect(asks(id)).toEqual(new Set(["Walk ahead"]));
});
it.each<[string, readonly SquareCall[]]>([
  ["eight-chain-thru", [{ call: "half-sashay", who: "all" }, { call: "square-thru", who: "heads", count: 2 }]],
  ["rh-parallel-waves", [{ call: "square-thru", who: "heads", count: 2 }, { call: "swing-thru", who: "all" }]],
  ["trade-by", [{ call: "square-thru", who: "heads", count: 2 }, { call: "u-turn-back", who: "all" }]],
  ["lines-facing-out", [{ call: "separate", who: "heads", count: 1 }, { call: "u-turn-back", who: "all" }]],
])("only ever asks for hands in a Grand from %s, though the first takes some of them well round the ring", (from, way) => {
  const at = way.reduce((set, call) => { const d = dance(set, call); if (d === null) throw new Error(call.call); return d.after; }, SQUARED_SET);
  expect(formationOf(at)).toBe(from);
  const grands = offersFrom(at).filter((d) => GRANDS.has(d.call.call));
  expect(grands).not.toEqual([]);
  for (const d of grands) for (const me of DANCERS) expect(askedOf(at, d, me).filter(({ want }) => want.act === "turn")).toEqual([]);
});
