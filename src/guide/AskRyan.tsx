/**
 * 🧪 A question for NPC Ryan (2026-12-30, exploratory), over the squares page and the music page. He says the answer, as he does everything else, and what was asked before stays underneath.
 * The box is near the top, where a phone's keyboard doesn't cover it.
 */
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { answeredIt, askRyan, howMany, isShut, leaveForHim, leftForHim, LONGEST, mayAsk, moreToday, SORRY, sayYes, TRY, type Asked, type Here, type Reply } from "./ask";
import { Ryan, type Doing } from "./Ryan";
import "./ask.css";

export function AskRyan({ here, onClose }: { readonly here: Here; readonly onClose: () => void }) {
  const [may, setMay] = useState(mayAsk);
  const [question, setQuestion] = useState("");
  const [asked, setAsked] = useState<readonly Asked[]>([]);
  /** What's being asked now, and how the last one went if he'd no answer. */
  const [waiting, setWaiting] = useState<string | null>(null);
  const [last, setLast] = useState<Reply | null>(null);
  /** The one they've left for tomorrow. */
  const [later, setLater] = useState(leftForHim);
  const doing = useRef<Doing>({ point: null, wave: false, talk: false, lively: 0, look: 0.35 });
  const sheet = useRef<HTMLDivElement>(null);
  const gone = useRef(false);
  useEffect(() => { gone.current = false; sheet.current?.focus({ preventScroll: true }); return () => { gone.current = true; }; }, []);
  useEffect(() => { doing.current = { ...doing.current, look: waiting === null ? 0.35 : -0.3 }; }, [waiting]);
  const ask = (q: string) => {
    if (q === "" || waiting !== null) return;
    setWaiting(q);
    void askRyan(q, here, asked).then((r) => {
      if (gone.current) return;
      setWaiting(null);
      setLast((was) => ({ ...r, left: r.left ?? was?.left ?? null }));
      if (r.answer === null) return;
      setAsked((all) => [...all, { q, a: r.answer ?? "" }]);
      if (q === later) { answeredIt(); setLater(null); } else setQuestion("");
      doing.current = { ...doing.current, talk: true };
      setTimeout(() => { doing.current = { ...doing.current, talk: false }; }, 1800);
    });
  };
  // If there's one from another day, he answers it as soon as he can.
  const first = useEffectEvent((r: Reply) => { setLast((was) => was ?? r); if (later !== null && r.why === null && r.left !== null && r.left > 0 && last === null) ask(later); });
  useEffect(() => {
    if (!may) return;
    void howMany().then((r) => { if (!gone.current) first(r); });
  }, [may]);
  const leave = () => { const q = question.trim(); if (q === "") return; leaveForHim(q); setLater(q); setQuestion(""); };
  const why = last?.why ?? null;
  const now = asked.at(-1);
  const shut = isShut(why);
  /** Today's are used up. */
  const spent = why === "day" || (why === null && last?.left === 0);
  const more = may && waiting === null && why === null && now !== undefined ? moreToday(last?.left ?? null) : null;
  const says = !may ? "Ask me anything about calling, or about this page! A computer program called Claude writes my answers, and it can get things wrong."
    : waiting !== null ? "Let me think…" : why !== null ? SORRY[why] : now?.a ?? "What would you like to know?";
  const before = why !== null || waiting !== null ? asked : asked.slice(0, -1);
  return (
    <div className="ask" role="dialog" aria-modal="true" aria-label="Ask NPC Ryan" tabIndex={-1} ref={sheet} onKeyDown={(e) => { if (e.key === "Escape") onClose(); }}>
      <div className="ask-top">
        <div className="ask-him" aria-hidden="true"><Ryan doing={doing} /></div>
        <div className="ask-says">
          {may && waiting === null && why === null && now !== undefined && <q>{now.q}</q>}
          {waiting !== null && <q>{waiting}</q>}
          <p role="status">{says}{more !== null && <b className="ask-more">{more}</b>}</p>
        </div>
      </div>
      {!may ? <div className="ask-may">
        <p>Your question and the calls on your page go to Anthropic, who make Claude. We don’t keep your questions, only a count of them for a day or two. Please don’t put anything private in one.</p>
        <button className="ask-go" onClick={() => { sayYes(); setMay(true); }}>OK, I’ll ask</button>
      </div> : spent ? later !== null ? <p className="ask-left"><small>For tomorrow</small>{later} <button onClick={() => { setQuestion(later); answeredIt(); setLater(null); }}>Change it</button></p>
      : <form onSubmit={(e) => { e.preventDefault(); leave(); }}>
        <textarea aria-label="Your question for tomorrow" rows={2} maxLength={LONGEST} value={question} placeholder="A question for tomorrow" onChange={(e) => { setQuestion(e.target.value); }} />
        <button className="ask-go" disabled={question.trim() === ""}>Leave it</button>
      </form> : !shut && <form onSubmit={(e) => { e.preventDefault(); ask(question.trim()); }}>
        <textarea aria-label="Your question" rows={2} maxLength={LONGEST} enterKeyHint="send" value={question} placeholder="Type a question" onChange={(e) => { setQuestion(e.target.value); }}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); ask(question.trim()); } }} />
        <button className="ask-go" disabled={question.trim() === "" || waiting !== null}>Ask</button>
      </form>}
      <div className="ask-rest">
        {may && !shut && !spent && asked.length === 0 && waiting === null && <ul className="ask-try" aria-label="You could ask">{TRY[here.page].map((q) => <li key={q}><button onClick={() => { ask(q); }}>{q}</button></li>)}</ul>}
        {before.length > 0 && <dl aria-label="Asked before">{before.map(({ q, a }, i) => ({ q, a, i })).reverse().map(({ q, a, i }) => <div key={i}><dt>{q}</dt><dd>{a}</dd></div>)}</dl>}
      </div>
      <footer>
        {may && !shut && !spent && last !== null && last.left !== null && <span>{last.left} {last.left === 1 ? "question" : "questions"} left today</span>}
        <button onClick={onClose}>{may ? "Done" : "Not now"}</button>
      </footer>
    </div>
  );
}
