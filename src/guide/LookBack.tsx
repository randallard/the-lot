/** 🧪 The dance NPC Ryan's looking back at with them (2026-12-30), drawn as it is in their chains, with what he's talking about in view and the rest faded. */
import { useEffect, useMemo, useRef } from "react";
import type { SquareCall } from "square-one";
import { CallList } from "../chains/CallList";
import "../chains/chains.css";
import { lookOver } from "./look";

export function LookBack({ calls, lit }: { readonly calls: readonly SquareCall[]; readonly lit: readonly number[] }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const looked = useMemo(() => lookOver(calls), [calls]);
  const first = lit[0] ?? null;
  useEffect(() => {
    const box = boxRef.current;
    const row = first === null ? null : box?.querySelectorAll("li")[first];
    // The box only: the page itself never scrolls. The call before it stays in view, since it's what the mark's about.
    box?.scrollTo({ top: row === null || row === undefined ? 0 : row.offsetTop - box.offsetTop - row.offsetHeight, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, [first, calls]);
  return <div className="guide-look" ref={boxRef} tabIndex={0} role="group" aria-label="The dance, call by call">{looked !== null && <CallList calls={calls} all={looked.all} lit={lit} />}</div>;
}
