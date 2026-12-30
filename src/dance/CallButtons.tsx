/**
 * 🧪 The calls that fit, as buttons (`#squares`). A circle goes by quarters, and four buttons each way was too many for Ryan (2026-12-29): there's
 * one each way, which asks how far. A star's the same, and an Eight Chain Thru asks how many hands.
 */
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Danced } from "square-one";
import { callName, saying } from "./called";
import { byHands, byQuarters, isPart, muchOf } from "./offers";

const FAR = ["A quarter", "Halfway", "Three quarters", "All the way"] as const;
const HANDS = ["One", "Two", "Three", "Four", "Five", "Six", "Seven", "All eight"] as const;
/** What there's one button for: a call, and by which hand if it's an Arm Turn. */
const kindOf = ({ call: { call, way } }: Danced): string => [call, way].join(" ");
const asks = (d: Danced): boolean => byQuarters(d) || byHands(d);

export function CallButtons({ fits, who, onCall, foot }: { readonly fits: readonly Danced[]; /** Whose to show. */ readonly who: Danced["call"]["who"] | undefined; readonly onCall: (d: Danced) => void; /** After the last of them. */ readonly foot?: ReactNode }) {
  const [asked, setAsked] = useState<{ readonly fits: readonly Danced[]; readonly who: typeof who; readonly call: string } | null>(null);
  const firstRef = useRef<HTMLButtonElement>(null);
  const calls = fits.filter((d) => d.call.who === who);
  // Once they'll be somewhere else, or it's for somebody else, it's another question.
  const old = asked !== null && (asked.fits !== fits || asked.who !== who);
  if (old) setAsked(null);
  const asking = asked !== null && !old ? asked.call : null;
  useEffect(() => { if (asking !== null) firstRef.current?.focus({ preventScroll: true }); }, [asking]);
  const style = { flex: "1 1 auto", minHeight: 44, padding: "0 7px", fontSize: 13, whiteSpace: "nowrap", outlineOffset: -3 } as const;
  const each = calls.filter((d) => kindOf(d) === asking).sort((a, b) => muchOf(a) - muchOf(b));
  const first = each[0];
  const box = { display: "flex", flexWrap: "wrap", alignContent: "flex-start", gap: 6, height: 172, overflowY: "auto" } as const;
  if (first !== undefined) return (
    <div role="group" aria-label="Call" style={box} onKeyDown={(e) => { if (e.key === "Escape") setAsked(null); }}>
      <p style={{ flex: "1 0 100%", margin: 0, fontSize: 14, lineHeight: "22px" }}><b>{callName({ ...first.call, count: byHands(first) ? 8 : 4 })}</b>: {byHands(first) ? "how many hands?" : "how far?"}</p>
      {each.map((d, i) => <button key={muchOf(d)} ref={i === 0 ? firstRef : undefined} style={{ ...style, flexBasis: "40%" }} onClick={() => { setAsked(null); onCall(d); }}>{(byHands(d) ? HANDS : FAR)[muchOf(d) - 1]}</button>)}
      <button style={{ ...style, flexBasis: "100%" }} onClick={() => { setAsked(null); }}>Other calls</button>
    </div>
  );
  return (
    <div role="group" aria-label="Call" style={box}>
      {calls.filter((d) => !isPart(d)).map((d) => <button key={saying(d.call)} aria-haspopup={asks(d) ? true : undefined} style={style} onClick={() => { if (asks(d)) setAsked({ fits, who, call: kindOf(d) }); else onCall(d); }}>{callName(d.call)}{asks(d) ? "…" : ""}</button>)}
      {foot}
    </div>
  );
}
