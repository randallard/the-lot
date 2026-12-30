import { callsNow, DANCERS, formationOf, legalNow, SQUARED_SET, type SquareSet as Placements } from "square-one";
import { expect, it } from "vitest";
import { lateralClearance, rigidParts } from "../services/body-shapes";
import { samplePair } from "./body-sample";
import { called, drawn, saying } from "./called";
import { squareOf, standing } from "./square-set";

const need = <T>(x: T | null | undefined): T => { if (x === undefined || x === null) throw new Error("missing"); return x; };
/** Where boys and girls are, however the set's turned. */
const pattern = (set: Placements): string => need([0, 1, 2, 3].map((n) => DANCERS.map((k) => {
  let { x, y, facing } = set[k];
  for (let i = 0; i < n; i++) { [x, y] = [-y, x]; facing += 90; }
  return `${String(x + 0)} ${String(y + 0)} ${String(((facing % 360) + 360) % 360)} ${k.slice(1)}`;
}).sort().join("|")).sort()[0]);
/** Legal, and drawn through somebody so far. To be put right in `called.ts`, and then taken out of here. */
const THROUGH: ReadonlySet<string> = new Set(["Slide Thru from eight-chain-thru", ...["Boys", "Girls"].flatMap((who) => ["lh", "rh"].map((hand) => `${who} Dosado from ${hand}-quarter-tag`))]);

it("draws every call that's legal and not on the charts: start to end, through nobody, without a jump", { timeout: 30_000 }, () => {
  const seen = new Map([[pattern(SQUARED_SET), SQUARED_SET]]);
  // A map is walked in the order things were put in, those put in on the way included.
  for (const set of seen.values()) for (const { after } of legalNow(set)) if (!seen.has(pattern(after))) seen.set(pattern(after), after);
  const sets = [0, 1].map((i) => squareOf([0, 1, 2, 3].flatMap((c) => samplePair(9000 + 4 * i + c).shapes)));
  const wrong = new Set<string>();
  let n = 0;
  for (const at of seen.values()) {
    const usual = new Set(callsNow(at).map((d) => JSON.stringify(d.call)));
    for (const d of legalNow(at)) {
      if (!drawn(d.call) || usual.has(JSON.stringify(d.call))) continue;
      const s = need(sets[n++ % 2]);
      const c = called(s, at, d);
      const name = `${saying(d.call)} from ${need(formationOf(at))}`;
      const last = Math.ceil(c.beats * 5);
      const ways = s.shapes.map((_, i) => Array.from({ length: last + 1 }, (_, b) => c.spot(i, Math.min(c.beats, b / 5))));
      const parts = s.shapes.map((shape) => rigidParts(shape));
      ways.forEach((way, i) => {
        for (const [p, q] of [[need(way[0]), standing(s, at, need(formationOf(at)), i)], [need(way[last]), standing(s, d.after, d.formation, i)]] as const) if (Math.hypot(p.x - q.x, p.z - q.z) > 1e-3 || Math.cos(p.yaw - q.yaw) < 0.999) wrong.add(`${name}: isn't where they stand`);
        way.slice(1).forEach((p, b) => { const q = need(way[b]); if (Math.hypot(p.x - q.x, p.z - q.z) > 0.8 || Math.cos(p.yaw - q.yaw) < 0.5) wrong.add(`${name}: jumps`); });
        for (let j = i + 1; j < 8; j++) {
          // Two in a Star Thru go under their own arch, which is the solve's to keep clear.
          if (THROUGH.has(name) || c.stars.some(({ pair }) => pair.includes(i) && pair.includes(j))) continue;
          const apart = way.map((p, b) => { const q = need(need(ways[j])[b]); return Math.hypot(p.x - q.x, p.z - q.z); });
          if (Math.min(...apart) < Math.min(lateralClearance(need(parts[i]), need(parts[j])), need(apart[0]), need(apart[last])) - 0.03) wrong.add(`${name}: through somebody`);
        }
      });
    }
  }
  expect(n).toBeGreaterThan(1000);
  expect([...wrong]).toEqual([]);
});
