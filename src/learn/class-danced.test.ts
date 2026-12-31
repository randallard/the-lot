/** Every move a class learns, danced by somebody who does just what they're asked, a bit early or a bit late as people are, with a thumb for each hand. */
import { DANCERS, type SquareDancer } from "square-one";
import { expect, it } from "vitest";
import { CLASS_LIST, demoOf } from "./class-list";
import { howOf, newLesson, onBeat, type Lesson, type Round } from "./lesson";
import { US } from "./start";
import type { Point, Stroke } from "./thumbs";
import { askedOf, inShort, NOTHING, type Want } from "./wants";

const FPS = 1 / 25;
/** Down on the beat, moving over half a beat or a bit more, and up again before the next thing. */
function stroke(want: Want, from: number, to: number): Stroke | null {
  if (want.act === "wait") return null;
  const long = Math.min(0.7, 0.6 * (to - from));
  const s = want.way === "right" ? 1 : -1;
  const at = (u: number): Omit<Point, "beat"> => {
    if (want.act === "give") return { x: 100, y: 300 };
    if (want.act === "ahead" || want.act === "back") return { x: 100, y: 300 + (want.act === "back" ? 80 : -80) * u };
    if (!want.half) return { x: 100 + 70 * s * u, y: 300 };
    const a = (u * 170 * Math.PI) / 180;
    return { x: 100 + 50 * s * (1 - Math.cos(a)), y: 300 - 50 * Math.sin(a) };
  };
  return { side: want.hands[0] ?? "right", up: from + (want.act === "give" ? Math.max(long, 0.7 * (to - from)) : long + 0.1), points: Array.from({ length: 20 }, (_, k) => ({ ...at(k / 19), beat: from + (long * k) / 19 })) };
}
/** Worked out once for each move, and not for everybody in it. */
const DEMOS = CLASS_LIST.map((move) => ({ move, ...demoOf(move) }));
function danced({ move, at, danced: d }: (typeof DEMOS)[number], me: SquareDancer, off: number): string | null {
  const START = 16;
  const steps = askedOf(at, d, me).map((a) => ({ ...a, judged: NOTHING }));
  const beats = steps.at(-1)?.to ?? 0;
  const round: Round = { danced: d, start: START, steps, beats, words: ["go"] };
  const strokes = steps.flatMap(({ from, to, want }) => { const t = stroke(want, START + from + off, START + to + off); return t === null ? [] : [t]; });
  let s: Lesson = { ...newLesson("boy"), at, round };
  let last: Round = round;
  for (let now = START - 2; now < START + beats + 1 && s.round !== null; now += FPS) {
    s = onBeat(s, now, strokes.filter((t) => (t.points[0]?.beat ?? 0) <= now).map((t) => ({ ...t, up: t.up !== null && t.up <= now ? t.up : null, points: t.points.filter((p) => p.beat <= now) })), false);
    if (s.round !== null) last = s.round;
  }
  if (s.last?.how === "star") return null;
  return `${move.id} ${me}: ${last.steps.map((p) => `${inShort(p.want)} ${howOf(p, START)}${p.judged.wrong === null ? "" : ` (${p.judged.wrong})`}`).join(", ")}`;
}
it.each([["on the beat", 0], ["a bit early", -0.3], ["a bit late", 0.4]])("gives a star for every move, %s", (_, off) => {
  expect(DEMOS.flatMap((demo) => (demo.move.people === 4 ? US : DANCERS).flatMap((k) => danced(demo, k, off) ?? []))).toEqual([]);
});
