/** 🧪 The dance card's list (2026-12-30, exploratory): what they'd like to learn, in the order a class comes to it. On the phone in townage, and in the room before the music starts. */
import type { SquareCallId } from "square-one";
import { callName } from "../dance/called";
import { CLASS_LIST } from "../learn/class-list";
import type { Role } from "../learn/lesson";
import { BY_HEART, picked, type Card } from "./card";
import "./dance-card.css";

const GROUPS = [["mainstream", 4, "Mainstream, for four"], ["mainstream", 8, "Mainstream, for eight"], ["plus", 4, "Plus, for four"], ["plus", 8, "Plus, for eight"], ["older", 4, "Older calls, for four"], ["older", 8, "Older calls, for eight"]] as const;
const plain = (id: SquareCallId): string => callName({ call: id, who: "all" });
/** How well they know it: the better of the two parts. */
const best = ({ known }: Card, id: SquareCallId): number => Math.min(BY_HEART, Math.max(known.boy[id] ?? 0, known.girl[id] ?? 0));

export function DanceCard({ card, role, onChange }: { readonly card: Card; readonly role?: Role; readonly onChange: (c: Card) => void }) {
  return (
    <div className="card">
      {GROUPS.map(([level, people, name]) => {
        const moves = CLASS_LIST.filter((m) => m.level === level && m.people === people);
        const on = moves.filter((m) => card.wants.includes(m.id)).length;
        return moves.length === 0 ? null : (
          <details key={name} open={on > 0 || (level === "mainstream" && people === 4)}>
            <summary>{name}<span>{on === 0 ? "" : `${String(on)} picked`}</span></summary>
            {moves.map((m) => {
              const n = role === undefined ? best(card, m.id) : Math.min(BY_HEART, card.known[role][m.id] ?? 0);
              return (
                <label key={m.id}>
                  <input type="checkbox" checked={card.wants.includes(m.id)} onChange={(e) => { onChange(picked(card, m.id, e.target.checked)); }} />
                  <span><b>{plain(m.id)}</b><small>{m.line}</small></span>
                  <i role="img" aria-label={n >= BY_HEART ? "You know it by heart" : `${String(n)} of ${String(BY_HEART)} stars`}>{"★".repeat(n)}<s>{"★".repeat(BY_HEART - n)}</s></i>
                </label>
              );
            })}
          </details>
        );
      })}
    </div>
  );
}
