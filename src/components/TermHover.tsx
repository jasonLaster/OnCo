"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { HIDE_LINKED_MS, placeNear, within } from "./Tip";
import { routeFor, type Kind } from "@/lib/kinds";
import { loadEntityRecord } from "@/lib/entity-client";

/**
 * What the page carries for each hover: enough to name the record and reach its page. `kind` is left out for a
 * glossary term, which most hovers are. The TL;DR is not here: it was repeated in the hydration payload of every
 * long page for readers who mostly never open it, so the popover reads it from the record's JSON when it opens.
 */
export type TermHoverRef = { id: string; name: string; kind?: Exclude<Kind, "term"> };

/**
 * A glossary term inside running text: dotted underline, popover with the TL;DR and a link. The popover follows
 * the pointer while it is over the term, then stays put and clickable while the pointer or keyboard focus is on
 * the popover itself, so the link can be reached (issue 37). Escape closes it.
 *
 * The TL;DR comes from /api/v1/entities/<id>.json, loaded when the popover first opens and shared through
 * `loadEntityRecord`, so a record is requested once a visit. If it cannot be loaded (offline), the popover says so,
 * keeps the link, and tries again the next time it opens.
 */
export function TermHover({ term, children }: { term: TermHoverRef; children: React.ReactNode }) {
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);
  const [tldr, setTldr] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const ref = useRef<HTMLSpanElement>(null);
  const pop = useRef<HTMLSpanElement>(null);
  const timer = useRef<number | null>(null);

  const clear = () => { if (timer.current) window.clearTimeout(timer.current); timer.current = null; };
  const load = () => {
    if (tldr !== null) return;
    setFailed(false);
    loadEntityRecord(term.id).then((r) => (r ? setTldr(r.entity.tldr) : setFailed(true)), () => setFailed(true));
  };
  const showAt = (x: number, y: number) => { clear(); timer.current = window.setTimeout(() => { setPos(placeNear(x, y)); load(); }, 120); };
  const move = (e: React.MouseEvent) => {
    if (within(pop.current, e.target)) { clear(); return; }
    if (pos) setPos(placeNear(e.clientX, e.clientY)); else showAt(e.clientX, e.clientY);
  };
  const hide = () => { clear(); timer.current = window.setTimeout(() => setPos(null), HIDE_LINKED_MS); };
  const leave = (e: React.MouseEvent) => { if (within(pop.current, e.relatedTarget)) return; hide(); };
  const focus = () => { if (pos) { clear(); return; } const r = ref.current?.getBoundingClientRect(); if (r) showAt(r.left, r.bottom); };
  const blur = (e: React.FocusEvent) => { if (within(ref.current, e.relatedTarget)) return; hide(); };
  const key = (e: React.KeyboardEvent) => { if (e.key === "Escape" && pos) { clear(); setPos(null); } };
  useEffect(() => () => clear(), []);

  return (
    <span ref={ref} onMouseEnter={move} onMouseMove={move} onMouseLeave={leave} onFocus={focus} onBlur={blur} onKeyDown={key}>
      <span tabIndex={0} role="button" aria-describedby={pos ? `term-${term.id}` : undefined} className="term-hover">{children}</span>
      {pos && (
        <span ref={pop} id={`term-${term.id}`} role="tooltip" style={{ left: pos.left, top: pos.top, width: 288 }} className="fixed z-[80] max-w-[85vw] card shadow-xl p-3 text-sm not-italic font-normal normal-case tracking-normal pointer-events-auto">
          <span className="block font-semibold mb-0.5">{term.name}</span>
          <span className="block text-muted leading-snug" aria-live="polite">{tldr ?? (failed ? "The summary could not be loaded. Open the page to read it." : "Loading…")}</span>
          <Link href={routeFor({ kind: term.kind ?? "term", id: term.id })} className="mt-1.5 inline-block text-xs underline">{term.kind ? "Open page →" : "Glossary page →"}</Link>
        </span>
      )}
    </span>
  );
}
