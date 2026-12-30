import { DANCERS, formationOf, partsIn, SQUARED_SET, turnedBy, type Danced, type SquareSet as Placements } from "square-one";
import { expect, it } from "vitest";
import { samplePair } from "./body-sample";
import { called, saying, type Called } from "./called";
import { offersFrom } from "./offers";
import { squareOf } from "./square-set";

const lots = Array.from({ length: 5 }, (_, i) => squareOf([0, 1, 2, 3].flatMap((c) => samplePair(9500 + 4 * i + c).shapes)));
/** How far this dancer's drawn turning over all of a call, more than nothing to the left (degrees). */
function drawnTurn(c: Called, d: number): number {
  let by = 0;
  for (let b = 0; b < c.beats; b += 0.1) { const t = c.spot(d, Math.min(c.beats, b + 0.1)).yaw - c.spot(d, b).yaw; by += Math.atan2(Math.sin(t), Math.cos(t)); }
  return Math.round((by * 180) / Math.PI) + 0;
}

it("turns everybody the way square-one says the definitions do, and as far", { timeout: 60000 }, () => {
  const seen = new Set<string>();
  const waiting: Placements[] = [SQUARED_SET];
  const danced: [Placements, Danced][] = [];
  // A few of each call from each formation.
  const times = new Map<string, number>();
  for (const at of waiting) {
    if (waiting.length > 3000) break;
    for (const d of offersFrom(at)) {
      const name = `${saying(d.call)} from ${formationOf(at) ?? ""}`;
      const n = times.get(name) ?? 0;
      times.set(name, n + 1);
      if (n < 2) danced.push([at, d]);
      const key = DANCERS.map((k) => [d.after[k].x, d.after[k].y, d.after[k].facing % 360].join()).join(" ") + (d.sweeps ? "~" : "");
      if (!seen.has(key)) { seen.add(key); waiting.push(d.after); }
    }
  }
  const wrong: string[] = [];
  danced.forEach(([at, d], n) => {
    const s = lots[n % lots.length];
    if (s === undefined) return;
    const c = called(s, at, d);
    DANCERS.forEach((k, i) => {
      const parts = partsIn(at, d, k);
      if (parts.some(({ open }) => open?.includes("turns") === true)) return;
      const [is, says] = [drawnTurn(c, i), turnedBy(parts)];
      // On the ring, facing each other or one behind another, square-one has them facing one of eight ways, and they're drawn facing along it, which is up to 22.5 degrees from that.
      // From the ring to the ring that's twice.
      const ends = [formationOf(at), d.formation].filter((f) => f === "rlg-circle" || f === "single-file-promenade" || f === "reverse-single-file-promenade").length;
      // And the heads or the sides straighten up out of a circle, a sixteenth of a turn, which is no part of the call.
      const square = formationOf(at) === "circle" && d.call.who !== "all";
      const ring = square ? 24 : ends === 2 ? 46 : ends === 1 || d.call.call === "right-and-left-grand" ? 23 : 1;
      if (Math.abs(is - says) > ring) wrong.push(`${saying(d.call)} from ${formationOf(at) ?? ""}: ${k} drawn ${String(is)}, not ${String(says)}`);
    });
  });
  expect(times.size).toBeGreaterThan(300);
  expect(wrong).toEqual([]);
});
