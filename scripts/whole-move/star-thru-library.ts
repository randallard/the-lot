/**
 * 🧪 The solved couples `star-thru-quick.ts` starts from (2026-12-28): `samplePair` 0 to 324, the 25 stock pairings
 * first. Solve in parts, side by side, then pack them. About 5 minutes on 24 processes.
 *
 *   for i in $(seq 0 23); do npx vite-node scripts/whole-move/star-thru-library.ts solve $i 24 <dir> & done; wait
 *   npx vite-node scripts/whole-move/star-thru-library.ts pack <dir>
 */
import { appendFileSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { isNumber, isRecord } from "../../src/services/json-guards";
import { samplePair } from "../../src/dance/body-sample";
import { packLibrary } from "../../src/dance/star-thru-quick";
import { SOLVE_WEIGHTS, starThruProblem } from "../../src/dance/star-thru-solve";
import { features } from "../../src/dance/twirl-model";
import { solveBest, solveUntwisted, untwist } from "../../src/dance/whole-move";

const COUPLES = 325;
const problem = (k: number) => starThruProblem({ pairing: `s${String(k)}`, shapes: samplePair(k).shapes, steers: [] });
const [mode, ...rest] = process.argv.slice(2);

if (mode === "solve") {
  const [part = "0", parts = "1", dir = "."] = rest;
  for (let k = Number(part); k < COUPLES; k += Number(parts)) {
    const r = solveBest(problem(k).move, { weights: SOLVE_WEIGHTS }, 2, solveUntwisted);
    appendFileSync(join(dir, `${part}.jsonl`), JSON.stringify({ k, v: Array.from(untwist(r.v)) }) + "\n");
  }
} else if (mode === "pack") {
  const [dir = "."] = rest;
  const rows = readdirSync(dir).filter((f) => f.endsWith(".jsonl")).flatMap((f) => readFileSync(join(dir, f), "utf8").trim().split("\n"))
    .flatMap((line) => {
      const r: unknown = JSON.parse(line);
      return isRecord(r) && isNumber(r.k) && r.k < COUPLES && Array.isArray(r.v) ? [{ k: r.k, v: Float64Array.from(r.v.filter(isNumber)) }] : [];
    })
    .sort((a, b) => a.k - b.k);
  if (rows.length !== COUPLES) throw new Error(`${String(rows.length)} couples solved, not ${String(COUPLES)}`);
  const packed = packLibrary(rows.map(({ k, v }) => { const p = problem(k); return { x: features(p.bodies, p.paths), v }; }));
  writeFileSync(join(import.meta.dirname, "../../src/dance/library/star-thru.json"), JSON.stringify(packed) + "\n");
  console.log(`${String(rows.length)} couples packed`);
} else throw new Error("usage: star-thru-library.ts solve <part> <parts> <dir> | pack <dir>");
