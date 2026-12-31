/** 🧪 Keeping what they've built safe (Ryan, 2026-12-31, exploratory), the way cycle-in does: once there's something to lose they're asked, how often is theirs to say, and it's never a pop-up. It's townage's own backup file (ADR-0007). */
import { useState } from "react";
import { importBackup, peekBackup, sendBackup } from "../services/backup";
import { backedUp, howManyBuilt, putOff, readMine, type Mine, type Plan, type Safe } from "./mine";

const PLANS: readonly (readonly [Plan, string, string])[] = [["daily", "Once a day", "On a day you’ve built something new."], ["weekly", "Once a week", "If you’ve built something new that week."], ["never", "Don’t remind me", "You can still save one here, any time."]];
const plural = (n: number): string => (n === 1 ? "1 move" : `${String(n)} moves`);

export function KeepSafe({ mine, safe, onSafe, onClose }: { readonly mine: Mine; readonly safe: Safe; readonly onSafe: (s: Safe) => void; readonly onClose: () => void }) {
  const [note, setNote] = useState<string | null>(null);
  const [found, setFound] = useState<{ readonly text: string; readonly says: string } | null>(null);
  const save = async () => {
    const how = await sendBackup();
    if (how === "cancelled") { setNote("Nothing was saved."); return; }
    onSafe(backedUp(safe, mine, Date.now()));
    setNote(how === "shared" ? "Done. Keep that file somewhere you can find it." : "It’s in your downloads. Move it somewhere safe, like an email to yourself.");
  };
  const look = async (file: File) => {
    const text = await file.text().catch(() => "");
    const it = peekBackup(text);
    if (it === null) { setFound(null); setNote("That isn’t a townage backup. Look for a file called townage-backup and a date."); return; }
    const n = howManyBuilt(readMine(it.data["townage-dance-moves"]));
    setNote(null);
    setFound({ text, says: `This one’s from ${new Date(it.timestamp).toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" })}, with ${n === 0 ? "none of your dance moves" : `${plural(n)} you built`} in it. It takes the place of your town and your dancing on this device.` });
  };
  const load = () => {
    if (found === null) return;
    const done = importBackup(found.text);
    if (done.ok) window.location.reload(); else { setFound(null); setNote(`It couldn’t be loaded. ${done.error}.`); }
  };
  const n = howManyBuilt(mine);
  return (
    <div className="learn-card learn-safe" role="dialog" aria-modal="true" aria-label="Keep your moves safe">
      <header><h2>Keep your moves safe</h2><button onClick={onClose}>Done</button></header>
      <div>
        <p>{n === 0 ? "The moves you build are kept in this browser, and nowhere else." : `You’ve built ${plural(n)}. ${n === 1 ? "It’s" : "They’re"} kept in this browser, and nowhere else.`} A backup is a file with those and your town in it.</p>
        <button className="is-main" onClick={() => { void save(); }}>Save a backup</button>
        <fieldset><legend>When should I remind you?</legend>
          {PLANS.map(([plan, name]) => <label key={plan}><input type="radio" name="plan" checked={safe.plan === plan} onChange={() => { onSafe({ ...safe, plan }); }} />{name}</label>)}
          <small>{PLANS.find(([plan]) => plan === safe.plan)?.[2]}</small>
        </fieldset>
        <label className="learn-load">Load a backup<input type="file" accept="application/json,.json" onChange={(e) => { const file = e.target.files?.[0]; e.target.value = ""; if (file !== undefined) void look(file); }} /></label>
        {found !== null && <div className="learn-found" role="alert"><p>{found.says}</p><button className="is-main" onClick={load}>Load it</button><button onClick={() => { setFound(null); }}>Keep what’s here</button></div>}
        {note !== null && <p role="status">{note}</p>}
      </div>
    </div>
  );
}
/** One line of asking, with the buttons for what's next. */
export function SafeLine({ mine, safe, onSafe, onOpen }: { readonly mine: Mine; readonly safe: Safe; readonly onSafe: (s: Safe) => void; readonly onOpen: () => void }) {
  return <p className="learn-ask-safe"><span>You’ve built {plural(howManyBuilt(mine))}, and {safe.last === null ? "they’re only in this browser" : "something’s new since your last backup"}.</span><button onClick={onOpen}>Keep them safe</button><button onClick={() => { onSafe(putOff(safe, Date.now())); }}>Not now</button></p>;
}
