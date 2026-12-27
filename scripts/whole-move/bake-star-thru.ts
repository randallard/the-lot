/**
 * 🧪 Solve and bake one couple's Star Thru (2026-10-29): the man (beau) and woman (belle) of a facing
 * pair, on the engine's paths (`figurePaths` "star-thru"), from the arch's starting shape
 * (`starThruMove`). Held only: CALLERLAB's Star Thru has no break. Goes straight to
 * `src/dance/baked/star-thru.<beau>-<belle>.json`, which every floor then draws.
 *
 *   npx vite-node scripts/whole-move/bake-star-thru.ts <beau> <belle> [--tries=4] [--targets=<bundle>] [--target-weight=1] [--torso=100]
 *
 * Margin 6 cm, as the twirl's held bakes. Prints one line.
 *
 * `--targets` (2026-10-29, step 6): Ryan's keyframes, a `#review2` 📂 export. The `star-thru`
 * figure's timeline for this pairing is folded as `#review2` folds it (general, then the pairing's
 * own overrides), and each dial he **set** pulls the solve toward his value at that moment, as
 * `solve.ts` does for the twirl. A locked pairing's pull is 10×. Soft: clearance and held hands still
 * win. All 25 on one bundle:
 *
 *   for a in ember myco player ryan sprout; do for b in ember myco player ryan sprout; do
 *     npx vite-node scripts/whole-move/bake-star-thru.ts $a $b --targets=star-thru.keyframes.json; done; done
 *
 * `--torso` (12-26) holds each torso to that percentage of its free change, as `#review2`'s dial does.
 */

import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { getBodyShape } from "../../src/services/body-shapes";
import { isBakedTrack } from "../../src/dance/baked-tracks";
import { fromBundle, reduce, timelinesOf } from "../../src/dance/pose-events";
import { fullChange, SOLVE_WEIGHTS, starThruBake, starThruProblem, steering, type Steer } from "../../src/dance/star-thru-solve";
import { SCHEDULE, solveBest, solveUntwisted } from "../../src/dance/whole-move";

const args = process.argv.slice(2);
const [a, b] = args.filter((x) => !x.startsWith("--"));
if (a === undefined || b === undefined) throw new Error("usage: bake-star-thru.ts <beau> <belle> [--tries=4] [--targets=<bundle>] [--target-weight=1] [--torso=100]");
const flag = (name: string) => args.find((x) => x.startsWith(`--${name}=`))?.slice(name.length + 3);
const tries = Number(flag("tries") ?? SCHEDULE.tries);
const targetsFile = flag("targets");
const targetWeight = Number(flag("target-weight") ?? 1);
if (!Number.isFinite(targetWeight) || targetWeight < 0) throw new Error(`bad --target-weight: ${String(flag("target-weight"))}`);
const share = Number(flag("torso") ?? 100) / 100;
if (!(share >= 0 && share <= 1)) throw new Error(`bad --torso: ${String(flag("torso"))}`);
const shapes = [getBodyShape(a), getBodyShape(b)] as const;
const pairing = `${a}-${b}`;
const out = join(dirname(new URL(import.meta.url).pathname), "../../src/dance/baked", `star-thru.${pairing}.json`);

let steers: Steer[] = [];
if (targetsFile !== undefined) {
  const parsed = fromBundle(readFileSync(targetsFile, "utf8"));
  if ("error" in parsed) throw new Error(`${targetsFile}: ${parsed.error}`);
  steers = steering(timelinesOf(reduce(parsed.events), "star-thru"), pairing, targetWeight);
}
// A share is of the couple's free change, which the bake already there says.
const before: unknown = share < 1 && existsSync(out) ? JSON.parse(readFileSync(out, "utf8")) : undefined;
if (share < 1 && !isBakedTrack(before)) throw new Error(`--torso needs a bake to take a share of: solve ${pairing} without it first`);
const problem = starThruProblem({ pairing, shapes, steers, ...(isBakedTrack(before) ? { torso: { share, full: fullChange(before) } } : {}) });
const r = solveBest(problem.move, { weights: SOLVE_WEIGHTS }, tries, solveUntwisted);
const { bake, m } = starThruBake(problem, r, "bake-star-thru.ts");
writeFileSync(out, JSON.stringify(bake, null, 1) + "\n");
console.log(`${pairing.padEnd(14)} cost ${r.cost.toFixed(0).padStart(5)}  clip ${(m.clip * 100).toFixed(1)} cm (${m.clipAt})  hands ${(m.holdGap * 100).toFixed(1)} cm  stretch ${m.stretch.toFixed(2)}  jerk ${(m.jerk * 100).toFixed(1)} cm  jump ${m.jump.toFixed(0)}° (${m.jumpAt})  step ${(m.step * 100).toFixed(0)} cm  grow ${(m.grow[0] * 100).toFixed(0)}/${(m.grow[1] * 100).toFixed(0)} cm`);
if (problem.unused.length > 0) console.log(`  not solver variables, left out: ${problem.unused.join(", ")}`);
