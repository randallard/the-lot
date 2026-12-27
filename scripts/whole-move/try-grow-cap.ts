/**
 * 🧪 How much torso does a Star Thru need? (2026-12-26, Ryan: *"the torsos are probably skewed twice
 * as much as they need to be"*.) Solves a couple with each dancer's change of height capped at a
 * share of what the uncapped solve took, and prints what each cap costs. Writes nothing.
 *
 *   npx vite-node scripts/whole-move/try-grow-cap.ts <beau> <belle> [--tries=4] [--caps=1,0.75,0.5,0.25]
 */
import { getBodyShape } from "../../src/services/body-shapes";
import { REVIEW2_SIZING } from "../../src/dance/baked-tracks";
import { figurePaths } from "../../src/dance/engine-paths";
import { steadyHold } from "../../src/dance/steady-hold";
import { bodyOf, metrics, solveBest, WEIGHTS, type GrowRoom } from "../../src/dance/whole-move";
import { starThruMove } from "../../src/dance/whole-move-star-thru";

const args = process.argv.slice(2);
const [a, b] = args.filter((x) => !x.startsWith("--"));
if (a === undefined || b === undefined) throw new Error("usage: try-grow-cap.ts <beau> <belle>");
const flag = (name: string) => args.find((x) => x.startsWith(`--${name}=`))?.slice(name.length + 3);
const tries = Number(flag("tries") ?? 4);
const caps = (flag("caps") ?? "1,0.75,0.5,0.25").split(",").map(Number);
const shapes = [getBodyShape(a), getBodyShape(b)] as const;
const bodies = [bodyOf(shapes[0]), bodyOf(shapes[1])] as [ReturnType<typeof bodyOf>, ReturnType<typeof bodyOf>];
const weights = { ...WEIGHTS, margin: 0.06 };
const paths = figurePaths("star-thru", "pair", shapes, REVIEW2_SIZING);
const { move, path, start } = starThruMove(paths, bodies, []);
let took: readonly [number, number] | undefined;
for (const cap of [1, ...caps.filter((c) => c !== 1)]) {
  const room = (g: GrowRoom, k: 0 | 1): GrowRoom => {
    const most = took === undefined ? Infinity : Math.abs(took[k]) * cap;
    return { ...g, min: Math.max(g.min, -most), max: Math.min(g.max, most) };
  };
  const m0 = { ...move, frames: start, ...(move.grow === undefined ? {} : { grow: [room(move.grow[0], 0), room(move.grow[1], 1)] as [GrowRoom, GrowRoom] }) };
  const r = solveBest(m0, { weights }, tries);
  const joined = move.holds.find((h) => (h.weight ?? 1) >= 1);
  const m = metrics(m0, joined === undefined ? r.frames : steadyHold(r.frames, bodies, joined), path);
  took ??= m.grow;
  console.log(`${`${a}-${b}`.padEnd(14)} cap ${cap.toFixed(2)}  cost ${r.cost.toFixed(0).padStart(5)}  clip ${(m.clip * 100).toFixed(1)}  hands ${(m.holdGap * 100).toFixed(1).padStart(4)}  stretch ${m.stretch.toFixed(2)}  jump ${m.jump.toFixed(0).padStart(3)}  grow ${(m.grow[0] * 100).toFixed(0)}/${(m.grow[1] * 100).toFixed(0)}  heights ${(bodies[0].rise.height * 100).toFixed(0)}/${(bodies[1].rise.height * 100).toFixed(0)}`);
}
