/**
 * 🧪 A class's teaching sheet (2026-12-29): every move, in order, with a box to tick and the day it was taught beside it. It opens where the
 * class has got to, so what was taught tonight is right there.
 */
import { useEffect, useRef, useState } from "react";
import { changed, chosen, dayOf, howMany, MOVES, ticked, withClass, without, type Class, type Lessons, type Move } from "./classes";
import { hasAny, LEVEL_NAMES, LEVELS, levelOf, type Level } from "../levels/levels";
import "./lessons.css";

const dayName = (day: string, today: string): string => (day === today ? "Today" : new Date(`${day}T12:00`).toLocaleDateString(undefined, { month: "short", day: "numeric", ...(day.slice(0, 4) === today.slice(0, 4) ? {} : { year: "numeric" }) }));

function NameForm({ name, does, onName, onCancel }: { readonly name: string; readonly does: string; readonly onName: (name: string) => void; readonly onCancel: (() => void) | null }) {
  const [text, setText] = useState(name);
  return (
    <form className="lessons-name" onSubmit={(e) => { e.preventDefault(); if (text.trim() !== "") onName(text.trim()); }}>
      <label>Name of the class<input autoFocus value={text} maxLength={40} placeholder="Tuesday beginners" onChange={(e) => { setText(e.target.value); }} /></label>
      <div><button className="lessons-go" disabled={text.trim() === ""}>{does}</button>{onCancel !== null && <button type="button" onClick={onCancel}>Cancel</button>}</div>
    </form>
  );
}

const movesAt = (level: Level): readonly Move[] => MOVES.filter((m) => levelOf(m.id) === level);
function Moves({ of, today, onChange }: { readonly of: Class; readonly today: string; readonly onChange: (next: Class) => void }) {
  /** As it was before a whole part was ticked, for as long as nothing else has been. */
  const [undo, setUndo] = useState<{ readonly part: Level; readonly was: Class; readonly now: Class } | null>(null);
  const nextRef = useRef<HTMLLIElement>(null);
  // Only when the sheet's opened, not at every tick.
  useEffect(() => { nextRef.current?.scrollIntoView({ block: "center" }); }, []);
  const [first] = useState(() => (howMany(of) === 0 ? undefined : LEVELS.flatMap(movesAt).find((m) => of.taught[m.id] === undefined)?.id));
  return LEVELS.filter(hasAny).map((part) => {
    const [name, moves] = [LEVEL_NAMES[part], movesAt(part)];
    const left = moves.filter((m) => of.taught[m.id] === undefined).map((m) => m.id);
    return (
      <section key={part} aria-label={name}>
        <div className="lessons-part">
          <h3>{name}</h3>
          {undo?.part === part && undo.now === of ? <button onClick={() => { onChange(undo.was); }}>Undo</button>
            : left.length > 0 && <button onClick={() => { const now = ticked(of, left, today); setUndo({ part, was: of, now }); onChange(now); }}>{left.length === moves.length ? "Tick all" : "Tick the rest"}</button>}
        </div>
        {part === "older" && <p className="lessons-older">Danced here, and not in CALLERLAB’s 2026 Mainstream.</p>}
        <ul>
          {moves.map((m) => {
            const day = of.taught[m.id];
            return (
              <li key={m.id} ref={m.id === first ? nextRef : undefined}>
                <label>
                  <input type="checkbox" checked={day !== undefined} onChange={(e) => { onChange(ticked(of, [m.id], e.target.checked ? today : null)); }} />
                  <span>{m.name}{!m.danced && <small>These dancers can’t do it yet</small>}</span>
                  {day !== undefined && <time dateTime={day} className={day === today ? "is-today" : undefined}>{dayName(day, today)}</time>}
                </label>
              </li>
            );
          })}
        </ul>
      </section>
    );
  });
}

export function LessonsSheet({ lessons, kept, onChange, onClose }: { readonly lessons: Lessons; /** Whether this device took the last change. */ readonly kept: boolean; readonly onChange: (next: Lessons) => void; readonly onClose: () => void }) {
  const [naming, setNaming] = useState<"new" | "again" | null>(null);
  const [sure, setSure] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const now = chosen(lessons);
  const { length } = lessons.classes;
  useEffect(() => { if (length > 0) closeRef.current?.focus({ preventScroll: true }); }, [length]);
  const today = dayOf(new Date());
  return (
    <div className="lessons" role="dialog" aria-modal="true" aria-label="Your classes" onKeyDown={(e) => { if (e.key === "Escape") onClose(); }}>
      {now === null || naming === "new" ? <>
        <h2>{now === null ? "Your first class" : "A new class"}</h2>
        <p>Tick off the moves as you teach them. While lessons mode is on, those are the only moves you’ll see.</p>
        <NameForm key="new" name="" does="Start the class" onName={(name) => { onChange(withClass(lessons, name)); setNaming(null); }} onCancel={now === null ? null : () => { setNaming(null); }} />
      </> : <>
        <header>
          <select aria-label="Class" value={now.id} onChange={(e) => { setSure(false); setNaming(null); onChange({ ...lessons, using: Number(e.target.value) }); }}>
            {lessons.classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <button onClick={() => { setSure(false); setNaming("new"); }}>New class</button>
        </header>
        <p>{howMany(now)} of {MOVES.length} moves taught</p>
        {!kept && <p role="alert">This device wouldn’t keep that, so it’ll be gone when the page closes.</p>}
        <div className="lessons-scroll" key={now.id}>
          <Moves of={now} today={today} onChange={(next) => { onChange(changed(lessons, next)); }} />
          {naming === "again" ? <NameForm name={now.name} does="Rename it" onName={(name) => { onChange(changed(lessons, { ...now, name })); setNaming(null); }} onCancel={() => { setNaming(null); }} />
            : <div className="lessons-class">
              <button onClick={() => { setNaming("again"); }}>Rename this class</button>
              <button onClick={() => { if (!sure) { setSure(true); return; } setSure(false); onChange(without(lessons, now.id)); }}>{sure ? "Tap again to delete it" : "Delete this class"}</button>
            </div>}
        </div>
      </>}
      <footer><button ref={closeRef} onClick={onClose}>{now === null ? "Not now" : "Done"}</button></footer>
    </div>
  );
}
