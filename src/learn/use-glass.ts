/** 🧪 Thumbs on the glass while the band plays, and what each of them has been doing (2026-12-30, exploratory). */
import { useRef, useState, type PointerEvent, type RefObject } from "react";
import type { Spot } from "../dance/square-set";
import { MIDDLE, NO_LENS, traceOf, traceOn, type Glass, type Lens } from "./glass";
import type { Side } from "./thumbs";

/** `startsAt` is where a path that's drawn on the floor begins, if that's what's wanted on this beat. */
export function useGlass(band: { readonly beat: () => number | null }, page: RefObject<HTMLElement | null>, startsAt: (beat: number) => Spot | undefined) {
  const glassRef = useRef<Glass>({ strokes: new Map(), done: [], beat: null });
  const lens = useRef<Lens>(NO_LENS);
  const [onLens] = useState(() => (l: Lens): void => { lens.current = l; });
  const trail = useRef<SVGPolylineElement>(null);
  const [down, setDown] = useState<readonly Side[]>([]);
  const isDown = () => { setDown([...glassRef.current.strokes.values()].map((s) => s.side)); };
  const press = (e: PointerEvent<HTMLDivElement>) => {
    const beat = band.beat();
    if (beat === null) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const box = e.currentTarget.getBoundingClientRect();
    const side: Side = e.clientX < box.left + box.width / 2 ? "left" : "right";
    glassRef.current.strokes.set(e.pointerId, { side, points: [{ x: e.clientX, y: e.clientY, beat }], up: null, trace: traceOf(page.current, e, beat, lens.current, startsAt(beat) ?? MIDDLE) });
    isDown();
  };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const stroke = glassRef.current.strokes.get(e.pointerId);
    const beat = band.beat();
    if (stroke === undefined || beat === null) return;
    stroke.points.push({ x: e.clientX, y: e.clientY, beat });
    traceOn(page.current, stroke.trace, e, beat, lens.current);
    trail.current?.setAttribute("points", stroke.points.slice(-60).map((p) => `${String(p.x)},${String(p.y)}`).join(" "));
  };
  const lift = (e: PointerEvent<HTMLDivElement>) => {
    const { strokes, done } = glassRef.current;
    const stroke = strokes.get(e.pointerId);
    if (stroke === undefined) return;
    strokes.delete(e.pointerId);
    done.push({ ...stroke, up: band.beat() ?? stroke.points.at(-1)?.beat ?? 0 });
    trail.current?.setAttribute("points", "");
    isDown();
  };
  const letGo = () => { glassRef.current.strokes.clear(); setDown([]); };
  return { glassRef, onLens, down, trail, letGo, touch: { onPointerDown: press, onPointerMove: move, onPointerUp: lift, onPointerCancel: lift } };
}
