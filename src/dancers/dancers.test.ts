import { callsNow, SQUARED_SET, type SquareSet as Placements } from "square-one";
import * as THREE from "three";
import { afterEach, describe, expect, it } from "vitest";
import { samplePair } from "../dance/body-sample";
import { called, drawn, saying } from "../dance/called";
import { eyesOf } from "../dance/dancer-eyes";
import { newParty } from "../dance/party";
import { COLORS } from "../dance/set-colors";
import { squareOf } from "../dance/square-set";
import { wear } from "../dance/wear";
import { castFor } from "../learn/glass";
import { computePositions, lateralClearance, NPC_BODY_CENTER_Y, rigidParts } from "../services/body-shapes";
import { castOf, wornIn } from "./cast";
import { alike, isPale } from "./color";
import { keepDancers, keptDancers } from "./kept-dancers";
import { isHis } from "./own-eyes";
import { EYES, HEADS, IRISES, LOOKS, shapeOf, surprise, SWATCHES, USUAL, type Mine, type Part, type Recipe } from "./recipe";

const made = (part: Part, id: number, more: Partial<Recipe> = {}): Mine => ({ ...USUAL, color: SWATCHES[id % SWATCHES.length] ?? "#000000", ...more, id, part });
const ENDS = [0, 1].flatMap((tall) => [0, 1].flatMap((wide) => [0, 1].map((arms): Recipe => ({ ...USUAL, tall, wide, arms, size: tall }))));

describe("a dancer's body", () => {
  it("is a real one at every end of the sliders, standing between the smallest and the biggest who've danced", () => {
    for (const r of [...ENDS, ...LOOKS]) for (const head of HEADS) for (const eye of EYES) for (const cut of [true, false]) {
      const s = shapeOf({ ...r, head, eye, cut }), at = computePositions(s, NPC_BODY_CENTER_Y);
      expect(s.body.height).toBeGreaterThan(0.09);
      expect(at.shoulderY).toBeGreaterThanOrEqual(0.75 - 1e-9);
      expect(at.shoulderY).toBeLessThanOrEqual(1.43 + 1e-9);
      expect(at.handCenterY, "a hand off the floor").toBeGreaterThan(s.hand.open.radius);
      expect(eyesOf(s).getAttribute("position").count).toBeGreaterThan(0);
    }
  });
  it("stands on the floor, and still does when a call makes them taller", () => {
    for (const r of ENDS) {
      const s = shapeOf(r), top = computePositions(s, NPC_BODY_CENTER_Y).shoulderY;
      const rig = new THREE.Group(), torso = new THREE.Mesh(new THREE.CapsuleGeometry(s.body.radius, top - 2 * s.body.radius));
      torso.name = "torso"; torso.position.y = top / 2; rig.add(torso);
      for (const by of [0, 0.15, -0.1]) {
        wear(rig, s, by); rig.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(torso);
        expect(box.min.y).toBeCloseTo(0, 6);
        expect(box.max.y).toBeCloseTo(top + by, 6);
      }
    }
  });
});

describe("squares of the smallest and the biggest together", () => {
  const squares = [0, 3, 5].map((k) => squareOf(Array.from({ length: 8 }, (_, i) => shapeOf(ENDS[(i * (k + 1) + k) % ENDS.length] ?? USUAL))));
  it.each([0, 1, 2])("never walk anyone through anyone (%i)", (q) => {
    const s = squares[q];
    if (s === undefined) throw new Error("no square");
    const parts = s.shapes.map((b) => rigidParts(b));
    let from: Placements = SQUARED_SET, r = 17 * q + 3;
    for (let n = 0; n < 40; n++) {
      const can = callsNow(from).filter((d) => drawn(d.call));
      r = (r * 1103515245 + 12345) % 2147483648;
      const d = can[Math.floor(r / 65536) % can.length];
      if (d === undefined) throw new Error("nothing to call");
      const c = called(s, from, d);
      for (let i = 0; i < 8; i++) for (let j = i + 1; j < 8; j++) {
        const [a, b] = [parts[i], parts[j]];
        if (a === undefined || b === undefined || c.stars.some(({ pair }) => pair.includes(i) && pair.includes(j))) continue;
        const away = (beat: number) => { const [p, o] = [c.spot(i, beat), c.spot(j, beat)]; return Math.hypot(p.x - o.x, p.z - o.z); };
        const room = Math.min(lateralClearance(a, b), away(0), away(c.beats)) - (d.call.call === "ladies-chain" ? 0.06 : 0.01);
        for (let beat = 0; beat < c.beats; beat += 0.2) expect(away(beat), `${saying(d.call)}, ${String(i)} and ${String(j)} at ${beat.toFixed(1)}`).toBeGreaterThan(room);
      }
      from = d.after;
    }
  });
});

describe("NPC Ryan's eyes", () => {
  it("are nobody's in the hall, dancing or watching, and nobody else's change", () => {
    let given = 0;
    for (const first of [9000, 9200, 12000]) {
      const { sets, watchers } = newParty(5, first, 3.8);
      const made = sets.flatMap((_, k) => [0, 1, 2, 3].flatMap((c) => samplePair(first + 4 * k + c).shapes));
      sets.flatMap((s) => s.shapes).forEach((s, i) => {
        const was = made[i];
        if (was === undefined) throw new Error("nobody");
        expect(isHis(s.eyes.right)).toBe(false);
        if (isHis(was.eyes.right)) { given++; expect({ ...s, eyes: was.eyes }).toEqual(was); } else expect(s).toEqual(was);
      });
      expect(watchers.some((s) => isHis(s.eyes.right))).toBe(false);
    }
    expect(given).toBeGreaterThan(0);
  });
  it("aren't anybody's in the lessons", () => { for (const role of ["boy", "girl"] as const) expect(castFor(role).set.shapes.some((s) => isHis(s.eyes.right))).toBe(false); });
  it("can't be made, and one kept with his color gets another", () => {
    for (const eye of EYES) for (const iris of IRISES) expect(isHis(shapeOf({ ...USUAL, eye, iris }).eyes.right)).toBe(false);
    keepDancers([made("boy", 1, { iris: "#554bdd" })]);
    expect(keptDancers()).toEqual([made("boy", 1, { iris: IRISES[1] })]);
    localStorage.clear();
  });
});

describe("who dances where", () => {
  const colors = (mine: readonly Mine[]) => castOf(mine).map((s) => s?.bodyColor);
  it("puts boys on the boys' side, girls on the girls', and whoever dances either where there's room", () => {
    const [b, g, e] = [made("boy", 1), made("girl", 2), made("either", 3)];
    expect(colors([b, g, e])).toEqual([b.color, g.color, e.color, undefined, undefined, undefined, undefined, undefined]);
    expect(colors([e, g]).slice(0, 2)).toEqual([e.color, g.color]);
  });
  it("sends a fifth boy to the next square, and loses nobody", () => {
    const mine = [1, 2, 3, 4, 5].map((id) => made("boy", id));
    expect(colors(mine)[8]).toBe(mine[4]?.color);
    const lots = Array.from({ length: 23 }, (_, i) => made((["boy", "either", "girl", "boy"] as const)[i % 4] ?? "either", i, { tall: i / 23 }));
    expect(castOf(lots).filter((s) => s !== undefined)).toHaveLength(23);
  });
  it("brings them to the dance, with made-up dancers in the places left", () => {
    const mine = [made("girl", 1)], cast = castOf(mine), party = newParty(2, 9000, 3.8, cast), without = newParty(2, 9000, 3.8);
    expect(party.sets[0]?.shapes[1]).toBe(cast[1]);
    expect(party.sets[0]?.shapes[0]).toEqual(without.sets[0]?.shapes[0]);
    expect(party.sets[1]?.shapes).toEqual(without.sets[1]?.shapes);
  });
});

describe("what they wear", () => {
  it("is the colours by place when nobody's been made", () => { expect(wornIn([], 0)).toEqual(COLORS); });
  it("keeps made-up dancers out of a made one's colour", () => {
    // In the first girl's place, wearing the first boy's colour.
    const worn = wornIn(castOf([made("girl", 1, { color: COLORS[0] })]), 0);
    expect(worn[1]).toBe(COLORS[0]);
    for (let i = 0; i < 8; i++) for (let j = i + 1; j < 8; j++) expect(alike(worn[i] ?? "", worn[j] ?? ""), `${String(i)} and ${String(j)}`).toBe(false);
  });
  it("puts the numbers on checkers as they were", () => { expect(COLORS.map(isPale)).toEqual([true, true, true, true, false, false, false, true]); });
});

describe("keeping them", () => {
  afterEach(() => { localStorage.clear(); });
  it("gives back what was kept, and leaves out what isn't a dancer", () => {
    const all = [made("boy", 1), made("either", 2)];
    keepDancers(all);
    expect(keptDancers()).toEqual(all);
    localStorage.setItem("square-dance-dancers", JSON.stringify([all[0], { ...all[1], tall: 4 }, { ...all[1], color: "red" }, null]));
    expect(keptDancers()).toEqual([all[0]]);
    localStorage.setItem("square-dance-dancers", "{");
    expect(keptDancers()).toEqual([]);
  });
  it("can keep anybody a surprise makes", () => {
    let n = 5;
    const all = Array.from({ length: 30 }, (_, id): Mine => ({ ...surprise(() => { n = (n * 48271) % 2147483647; return n / 2147483647; }), id, part: "either" }));
    keepDancers(all);
    expect(keptDancers()).toHaveLength(30);
  });
});

