/**
 * 🧪 **NPC Ryan over the page** (2026-12-30, exploratory): he floats, points, and talks in a bubble, and he can be dragged and thrown. What he says and
 * when is the page's to decide. He's moved from a frame loop, so that the page isn't drawn again for him.
 */
import { useEffect, useEffectEvent, useRef, useState, type PointerEvent, type RefObject } from "react";
import { fly, hang, still, type Body, type Spot } from "./fling";
import { Ryan, type Doing } from "./Ryan";
import "./guide.css";

export interface Say { readonly text: string; /** The first is the one that goes on. */ readonly picks: readonly { readonly name: string; readonly go: () => void }[] }
/** Peeking round the edge, up close in the middle, by the buttons, or off the page. */
export type Place = "peek" | "front" | "beside" | "away";
interface Held { readonly dx: number; readonly dy: number; readonly at: number; readonly x: number; readonly y: number; readonly vx: number; readonly vy: number; readonly moved: boolean }
/** Half of what can be touched of him, how near an edge he bounces, and how far his head and feet are from his middle. */
const WIDE = 58;
const HIGH = 82;
const R = 62;
const TALL = 74;
const BIG = 1.5;
const between = (low: number, x: number, high: number): number => Math.max(low, Math.min(high, x));

export function Guide({ place, say, side = false, spotRef, nextRef }: { readonly place: Place; /** What he says goes to the left of him, clear of what's above. */ readonly side?: boolean; readonly say: Say | null; /** Where he stands by the buttons. */ readonly spotRef: RefObject<HTMLElement | null>; /** What he points at. */ readonly nextRef: RefObject<HTMLElement | null> }) {
  const him = useRef<HTMLButtonElement>(null);
  const bubble = useRef<HTMLDivElement>(null);
  const doing = useRef<Doing>({ point: null, wave: false, talk: false, lively: 0, look: 0 });
  const body = useRef<Body | null>(null);
  const held = useRef<Held | null>(null);
  /** Where he was put, until he has something else to say. */
  const put = useRef<Spot | null>(null);
  const [poked, setPoked] = useState(false);
  const text = say?.text ?? null;
  useEffect(() => { put.current = null; }, [place, text]);
  useEffect(() => {
    if (!poked) return;
    const id = setTimeout(() => { setPoked(false); }, 1200);
    return () => { clearTimeout(id); };
  }, [poked]);

  const move = useEffectEvent((dt: number) => {
    const el = him.current;
    if (el === null) return;
    const [w, h] = [window.innerWidth, window.innerHeight];
    const big = place === "peek" || place === "front" ? BIG : 1;
    const spot = spotRef.current?.getBoundingClientRect();
    const next = place === "beside" ? nextRef.current?.getBoundingClientRect() : undefined;
    const usual: Spot = place === "peek" ? { x: w - 6, y: h * 0.5 } : place === "front" ? { x: w / 2, y: Math.max(h * 0.62, Math.min(h - TALL * BIG - 10, (bubble.current?.offsetHeight ?? 0) + TALL * BIG + 26)) }
      : place === "away" ? { x: w + 110, y: h * 0.62 } : spot === undefined ? { x: w - 80, y: h * 0.6 } : { x: spot.left + spot.width / 2, y: spot.top + spot.height / 2 };
    const goal = place === "front" || place === "beside" ? put.current ?? usual : usual;
    const was = body.current ?? { x: w + 110, y: h * 0.5, vx: 0, vy: 0, tilt: 0, spin: 0, squash: 0 };
    const holding = held.current;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // Coming in or going off he goes through the edge, and otherwise bounces off it.
    const inside = (place === "front" || place === "beside") && was.x < w - R * big + 2;
    const now = holding !== null ? hang(was, dt, holding.vx) : calm ? { ...was, ...goal, vx: 0, vy: 0, tilt: 0, spin: 0, squash: 0 } : still(was, goal) ? was : fly(was, dt, { w, h, r: inside ? R * big : null }, goal);
    body.current = now;
    const speed = holding === null ? Math.hypot(now.vx, now.vy) : Math.hypot(holding.vx, holding.vy);
    const settled = holding === null && speed < 60;
    el.style.transform = `translate(${String(now.x - WIDE)}px, ${String(now.y - HIGH)}px) rotate(${String(now.tilt - (place === "peek" ? 16 : 0))}deg) scale(${String(big * (1 + now.squash))}, ${String(big * (1 - now.squash))})`;
    const to = next === undefined || !settled ? null : { x: next.left + next.width / 2 - now.x, y: next.top + next.height / 2 - now.y };
    const aim = to === null ? null : (Math.atan2(to.x, to.y) * 180) / Math.PI;
    doing.current = { point: aim, wave: place === "front" && settled, talk: say !== null && settled, lively: speed, look: place === "peek" ? -0.5 : to === null ? 0 : between(-0.5, to.x / 200, 0.5) };
    const u = bubble.current;
    if (u === null) return;
    const { offsetWidth: bw, offsetHeight: bh } = u;
    // Dragged too far over for that, it goes where it does the rest of the time.
    const by = now.x - WIDE - bw - 10;
    if (side && by >= 4) {
      const top = between(8, now.y - TALL, h - bh - 8);
      u.style.transform = `translate(${String(by)}px, ${String(top)}px)`;
      u.dataset.below = "side";
      u.style.setProperty("--tail", `${String(between(22, now.y - 30 - top, bh - 22))}px`);
      u.dataset.shown = String(settled);
      return;
    }
    const left = between(12, now.x - bw * 0.62, w - bw - 12);
    const over = now.y - TALL * big - bh - 14;
    // By the buttons it goes under him, where it doesn't hide the dancers.
    const below = over < 10 || (big === 1 && (holding === null ? goal.y : now.y) + TALL + bh + 14 < h);
    u.style.transform = `translate(${String(left)}px, ${String(below ? Math.min(h - bh - 8, now.y + TALL * big + 8) : over)}px)`;
    u.dataset.below = String(below);
    u.style.setProperty("--tail", `${String(between(22, now.x - left, bw - 22))}px`);
    u.dataset.shown = String(settled);
  });
  useEffect(() => {
    let id = 0;
    let was = performance.now();
    const frame = (t: number) => { move(between(0, (t - was) / 1000, 0.032)); was = t; id = requestAnimationFrame(frame); };
    id = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(id); };
  }, []);

  const down = (e: PointerEvent<HTMLButtonElement>) => {
    const b = body.current;
    if (b === null || place === "peek" || place === "away") return;
    e.currentTarget.setPointerCapture(e.pointerId);
    held.current = { dx: b.x - e.clientX, dy: b.y - e.clientY, at: e.timeStamp, x: e.clientX, y: e.clientY, vx: 0, vy: 0, moved: false };
  };
  const drag = (e: PointerEvent) => {
    const [g, b] = [held.current, body.current];
    if (g === null || b === null) return;
    const dt = Math.max(1, e.timeStamp - g.at) / 1000;
    const k = Math.min(1, dt * 25);
    const [dx, dy] = [e.clientX - g.x, e.clientY - g.y];
    held.current = { ...g, at: e.timeStamp, x: e.clientX, y: e.clientY, vx: g.vx + (dx / dt - g.vx) * k, vy: g.vy + (dy / dt - g.vy) * k, moved: g.moved || Math.hypot(dx, dy) > 3 };
    body.current = { ...b, x: e.clientX + g.dx, y: e.clientY + g.dy };
  };
  const letGo = (e: PointerEvent) => {
    const [g, b] = [held.current, body.current];
    held.current = null;
    if (g === null || b === null) return;
    if (!g.moved) { poke(); return; }
    // Held still for a moment first, he's put down and not thrown.
    const [vx, vy] = e.timeStamp - g.at > 80 ? [0, 0] : [g.vx, g.vy];
    body.current = { ...b, vx, vy };
    // All of him stays on the page, and he's bigger when he says hello.
    const big = place === "front" ? BIG : 1;
    const [x, y] = [(R + 6) * big, (TALL + 4) * big];
    put.current = { x: between(x, b.x + vx * 0.25, window.innerWidth - x), y: between(y, b.y + vy * 0.25, window.innerHeight - y) };
  };
  const poke = () => { if (body.current !== null) body.current = { ...body.current, squash: 0.22 }; setPoked(true); };

  return (
    <div className="guide">
      {say !== null && (
        <div className={`guide-bubble${side ? " is-side" : ""}`} ref={bubble} role="group" aria-label="NPC Ryan says">
          <p role="status">{poked ? "Hey, that tickles!" : say.text}</p>
          {say.picks.length > 0 && <div className={say.picks.length > 4 ? "is-menu" : undefined}>{say.picks.map(({ name, go }, i) => <button key={name} className={i === 0 ? "is-main" : undefined} onClick={go}>{name}</button>)}</div>}
        </div>
      )}
      <button className="guide-him" ref={him} aria-label="NPC Ryan" tabIndex={place === "away" ? -1 : 0} onPointerDown={down} onPointerMove={drag} onPointerUp={letGo} onPointerCancel={letGo} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") poke(); }}><Ryan doing={doing} /></button>
    </div>
  );
}
