/** 🧪 Square dancing on the player's phone (Ryan, 2026-12-30, exploratory): asking the others along, and their dance card. */
import { useState } from "react";
import { getNpcById } from "../config/npcs";
import { isAsleep } from "../services/npc-sleep";
import type { Card } from "./card";
import { DanceCard } from "./DanceCard";
import { allHere, ask, everybody, FOLK, NAMES, saysTo, type Folk, type Gather } from "./gather";

export function DanceApp({ gather, card, onGather, onCard, onFindRyan, onGo, onBack }: {
  readonly gather: Gather; readonly card: Card; readonly onGather: (g: Gather) => void; readonly onCard: (c: Card) => void;
  readonly onFindRyan: () => void; readonly onGo: () => void; readonly onBack: () => void;
}) {
  const [said, setSaid] = useState<{ readonly who: Folk; readonly text: string } | null>(null);
  const [first] = gather.coming;
  const invite = (who: Folk) => { const next = ask(gather, who); setSaid({ who, text: saysTo(next, who, isAsleep(who)) }); onGather(next); };
  return (
    <div className="dance-app">
      <h2>Square dance</h2>
      {!gather.asked ? <><p>NPC Ryan teaches square dancing. Go and ask him!</p><button onClick={onFindRyan}>Find NPC Ryan</button></>
        : <>
          <p role="status">{said !== null ? <><b>{NAMES[said.who]}:</b> {said.text}</> : allHere(gather) ? "Everybody’s on their way to the dance floor." : first === undefined ? "You need three more people. Who’ll you ask first?" : "One more, and you’ve got a square of four."}</p>
          {gather.danced && gather.coming.length === 0 && <button onClick={() => { onGather(everybody(gather)); onGo(); }}>Get everybody back together</button>}
          <ul>{FOLK.map((f) => (
            <li key={f}><span aria-hidden="true" style={{ flex: "none", fontSize: 22 }}>{getNpcById(f)?.emoji}</span><span>{NAMES[f]}{gather.coming.includes(f) && <small>{f === gather.coming[1] && gather.coming.length === 2 ? `${NAMES[first ?? f]}’s gone to get them` : "Coming"}</small>}</span>
              {!gather.coming.includes(f) && <button onClick={() => { invite(f); }}>Ask</button>}</li>
          ))}</ul>
          {allHere(gather) && <button onClick={onGo}>Go to the dance floor</button>}
        </>}
      <h2>Your dance card</h2>
      <p>Pick what you’d like to learn. Four people can dance the first lists. When you know yours, four more will come for the rest.</p>
      <DanceCard card={card} onChange={onCard} />
      <button className="is-quiet" onClick={onBack}>Back</button>
    </div>
  );
}
