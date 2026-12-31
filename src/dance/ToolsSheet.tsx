/** 🧪 Everything there is besides calling a dance (2026-12-30): somewhere to practice, the music, a caller's own voice, and the dances they've kept. */
import { useEffect, useRef } from "react";
import "./tools-sheet.css";

export interface Tool { readonly name: string; readonly what: string; /** Another page, in a tab of its own, so the floor's still here to come back to. */ readonly href?: string; /** Nothing, when it can't be used yet. */ readonly go?: () => void }

export function ToolsSheet({ tools, onClose }: { readonly tools: readonly { readonly group: string; readonly of: readonly Tool[] }[]; readonly onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => { closeRef.current?.focus(); }, []);
  return (
    <div className="r2p squares tools-sheet" role="dialog" aria-label="Tools" onKeyDown={(e) => { if (e.key === "Escape") onClose(); }}>
      <header><h2>Tools</h2><button ref={closeRef} onClick={onClose}>Done</button></header>
      <div className="tools-list">
        {tools.map(({ group, of }) => (
          <section key={group} aria-label={group}>
            <h3>{group}</h3>
            {of.map(({ name, what, href, go }) => {
              const says = <><b>{name}</b><small>{what}</small></>;
              return href === undefined ? <button key={name} disabled={go === undefined} onClick={() => { onClose(); go?.(); }}>{says}</button> : <a key={name} href={href} target="_blank" rel="noreferrer" onClick={() => { onClose(); go?.(); }}>{says}</a>;
            })}
          </section>
        ))}
      </div>
    </div>
  );
}
