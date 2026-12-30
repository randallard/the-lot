import { formationOf, SQUARED_SET, type Danced, type SquareSet as Placements } from "square-one";
import { expect, it } from "vitest";
import { samplePair } from "./body-sample";
import { beatsOf, called, saying } from "./called";
import { drawnFrom, goesOn, movedIn, outTo, type In } from "./get-in";
import { offersFrom } from "./offers";
import { allStanding, squareOf } from "./square-set";

const lots = Array.from({ length: 4 }, (_, i) => squareOf([0, 1, 2, 3].flatMap((c) => samplePair(9700 + 4 * i + c).shapes)));
/** Everything heads or sides can go straight on to from the middle, once from each kind of square. */
const ways: { at: Placements; now: In; next: Danced }[] = [];
const seen = new Set<string>();
const circles = offersFrom(SQUARED_SET).filter((d) => d.call.call === "circle-left" || d.call.call === "circle-right").map((d) => d.after);
const waiting: { at: Placements; now: In | null }[] = [{ at: SQUARED_SET, now: null }, ...circles.map((at) => ({ at, now: null }))];
for (const { at, now } of waiting) for (const d of offersFrom(at)) {
  if (now !== null && goesOn(now, d)) ways.push({ at, now, next: d });
  const { left } = drawnFrom(at, d, now !== null && goesOn(now, d) ? now : null);
  const key = `${saying(d.call)} ${d.formation} ${String(now)}`;
  if (left !== null && !seen.has(key) && waiting.length < 90) { seen.add(key); waiting.push({ at: d.after, now: left }); }
}
const worst = (from: Placements, d: Danced, n: number) => {
  const s = lots[n % lots.length] ?? squareOf([]);
  const c = called(s, from, d);
  let step = 0;
  for (let i = 0; i < 8; i++) for (let b = 0; b < c.beats; b += 0.1) { const [p, q] = [c.spot(i, b), c.spot(i, Math.min(c.beats, b + 0.1))]; step = Math.max(step, Math.hypot(p.x - q.x, p.z - q.z)); }
  const off = (spots: readonly { x: number; z: number }[], beat: number) => Math.max(...spots.map((p, i) => { const q = c.spot(i, beat); return Math.hypot(p.x - q.x, p.z - q.z); }));
  return { short: c.short, step, starts: off(allStanding(s, from), 0), ends: off(allStanding(s, d.after), c.beats) };
};

it("goes straight on from the middle, with room, without a jump, and from where they're standing to where they'll stand", { timeout: 60000 }, () => {
  const wrong = new Set<string>();
  ways.forEach(({ at, now, next }, n) => {
    const { from, danced } = drawnFrom(at, next, now);
    const w = worst(from, danced, n);
    if (w.short > 0.06 || w.step > 0.3 || w.starts > 0.01 || w.ends > 0.01) wrong.add(`${saying(next.call)} from ${formationOf(at) ?? ""}: ${JSON.stringify(w, (_, v: unknown) => (typeof v === "number" ? Math.round(100 * v) / 100 : v))}`);
  });
  expect(ways.length).toBeGreaterThan(100);
  expect([...wrong]).toEqual([]);
});
it("stays in after a call that would have them back out, and takes the two beats off", () => {
  const box = offersFrom(SQUARED_SET).find((d) => d.call.call === "box-the-gnat" && d.call.who === "sides");
  if (box === undefined) throw new Error("no Box the Gnat");
  const one = drawnFrom(SQUARED_SET, box, null);
  expect(one.left).toBe("sides");
  expect(beatsOf(one.from, one.danced)).toBe(beatsOf(SQUARED_SET, box) - 2);
  const then = (call: string) => { const d = offersFrom(box.after).find((o) => o.call.call === call && o.call.who === "sides"); if (d === undefined) throw new Error(call); return d; };
  const two = drawnFrom(box.after, then("slide-thru"), one.left);
  expect(two.from).toBe(one.danced.after);
  expect(two.left).toBeNull();
  // A Star Thru has no walk in from home.
  const star = drawnFrom(box.after, then("star-thru"), one.left);
  expect(beatsOf(star.from, star.danced)).toBeLessThan(beatsOf(box.after, then("star-thru")));
});
it("backs out to their own spots", () => {
  const { from, danced } = outTo(SQUARED_SET, "heads");
  expect(from).toBe(movedIn(SQUARED_SET, "heads"));
  const w = worst(from, danced, 0);
  expect(w.starts).toBeLessThan(0.01);
  expect(w.ends).toBeLessThan(0.01);
  expect(w.step).toBeLessThan(0.3);
});
it("stays in from a circle too, as from the square it would make", () => {
  expect(circles).toHaveLength(8);
  for (const at of circles) for (const who of ["heads", "sides"] as const) {
    const pass = offersFrom(at).find((d) => d.call.call === "pass-thru" && d.call.who === who);
    if (pass === undefined) throw new Error("no Pass Thru");
    const one = drawnFrom(at, pass, null);
    expect(one.left).toBe(who);
    const w = worst(one.from, one.danced, 1);
    expect([w.short <= 0.06, w.step <= 0.3, w.starts <= 0.01, w.ends <= 0.01], JSON.stringify(w)).toEqual([true, true, true, true]);
  }
});
