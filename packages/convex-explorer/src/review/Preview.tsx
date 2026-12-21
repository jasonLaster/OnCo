import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { useQuery } from "convex/react";
import { api } from "../api";

export function Preview({
  children,
  content,
  href,
  className,
}: {
  children: ReactNode;
  content: ReactNode;
  href?: string;
  className?: string;
}) {
  const [open, set] = useState(false);
  const root = useRef<HTMLSpanElement>(null);
  const pop = useRef<HTMLSpanElement>(null);
  const touch = useRef(false);
  const id = useId();
  const leave = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(leave.current), []);
  useLayoutEffect(() => {
    if (!open) return;
    const tip = pop.current!;
    const trigger = root.current!.firstElementChild!;
    tip.showPopover?.();
    const place = () => {
      const box = trigger.getBoundingClientRect();
      const { width, height } = tip.getBoundingClientRect();
      const left = Math.max(10, Math.min(innerWidth - width - 10, box.left + (box.width - width) / 2));
      const top = box.bottom + height + 10 < innerHeight ? box.bottom + 6 : box.top - height - 6;
      tip.style.left = left + "px";
      tip.style.top = Math.max(8, Math.min(top, innerHeight - height - 8)) + "px";
    };
    place();
    const observer = new ResizeObserver(place);
    observer.observe(tip);
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", place, true);
      window.removeEventListener("resize", place);
    };
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") set(false);
    };
    const outside = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) set(false);
    };
    document.addEventListener("keydown", escape);
    document.addEventListener("pointerdown", outside);
    return () => {
      document.removeEventListener("keydown", escape);
      document.removeEventListener("pointerdown", outside);
    };
  }, [open]);
  const props = {
    className,
    "aria-describedby": open ? id : undefined,
    onFocus: () => {
      window.clearTimeout(leave.current);
      set(true);
    },
    onBlur: () => set(false),
  };
  return (
    <span
      className="preview"
      onPointerEnter={(e) => {
        window.clearTimeout(leave.current);
        if (e.pointerType === "mouse") set(true);
      }}
      onPointerLeave={(e) => {
        if (e.pointerType === "mouse") leave.current = window.setTimeout(() => set(false), 120);
      }}
      ref={root}
    >
      {href ? (
        <a
          {...props}
          href={href}
          onPointerDown={(e) => {
            touch.current = e.pointerType === "touch" && !open;
          }}
          onClick={(e) => {
            if (touch.current) {
              touch.current = false;
              e.preventDefault();
              set(true);
            }
          }}
        >
          {children}
        </a>
      ) : (
        <button type="button" {...props} onClick={() => set(true)}>
          {children}
        </button>
      )}
      {open && (
        <span ref={pop} className="tip" id={id} role="tooltip" popover="manual">
          {content}
        </span>
      )}
    </span>
  );
}

function RecordSummary({ id, claim, sliceId }: { id: string; claim?: boolean; sliceId?: string }) {
  const claims = useQuery(api.searchClaims, claim ? { claimId: id, sliceId, limit: 2 } : "skip");
  const records = useQuery(api.searchEntities, claim ? "skip" : { q: id, limit: 2 });
  if (claim) {
    if (!claims) return <>Loading claim…</>;
    const matches = claims.items.filter((c) => c.claimId === id && (!sliceId || c.sliceId === sliceId));
    const c = matches[0];
    if (!c || matches.length !== 1) return <>No unique claim available for {id}.</>;
    return (
      <>
        <small>Claim · {c.claimKind}</small>
        <strong>{c.statement}</strong>
        {c.paperTitle && <span>{c.paperTitle}</span>}
        <small>
          {c.pmid ? "PMID " + c.pmid + " · " : ""}
          {c.openDefeatersCount} open objections
        </small>
      </>
    );
  }
  if (!records) return <>Loading record…</>;
  const r = records.items.find((x) => [x.entityId, x.pmid, x.nctId].includes(id));
  if (!r) return <>No exact Explorer record for {id}.</>;
  return (
    <>
      <small>
        {[r.pmid ? "PMID " + r.pmid : r.nctId || r.kind, r.year, r.journal, r.phase && "Phase " + r.phase]
          .filter(Boolean)
          .join(" · ")}
      </small>
      <strong>{r.name}</strong>
      {r.tldr && <span>{r.tldr}</span>}
      <small>{r.resultCount} extracted results</small>
    </>
  );
}
export function RecordLink({
  id,
  claim,
  sliceId,
  href,
  children,
  className,
}: {
  id: string;
  claim?: boolean;
  sliceId?: string;
  href: string;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <Preview
      className={className}
      href={href}
      content={<RecordSummary id={id} claim={claim} sliceId={sliceId} />}
    >
      {children ?? id}
    </Preview>
  );
}

function LiveRecordMeta({ id, claim, sliceId }: { id: string; claim?: boolean; sliceId?: string }) {
  const claims = useQuery(api.searchClaims, claim ? { claimId: id, sliceId, limit: 2 } : "skip");
  const records = useQuery(api.searchEntities, claim ? "skip" : { q: id, limit: 2 });
  if (claim) {
    const matches = claims?.items.filter((c) => c.claimId === id && (!sliceId || c.sliceId === sliceId)) ?? [];
    const c = matches[0];
    if (!c || matches.length !== 1) return null;
    return (
      <div className="trace-inline-summary">
        <p>{c.statement}</p>
        {(c.paperTitle || c.openDefeatersCount > 0) && (
          <small>
            {[
              c.claimKind,
              c.paperTitle,
              c.openDefeatersCount > 0
                ? `${c.openDefeatersCount} open ${c.openDefeatersCount === 1 ? "objection" : "objections"}`
                : "",
            ]
              .filter(Boolean)
              .join(" · ")}
          </small>
        )}
      </div>
    );
  }
  const r = records?.items.find((x) => [x.entityId, x.pmid, x.nctId].includes(id));
  if (!r) return null;
  const meta = [r.journal, r.year, r.phase ? `Phase ${r.phase}` : "", r.resultCount ? `${r.resultCount} results` : ""]
    .filter(Boolean)
    .join(" · ");
  return (
    <div className="trace-inline-summary">
      <p>{r.name}</p>
      {meta && <small>{meta}</small>}
    </div>
  );
}

/** Client-only inline title/statement resolver so users don't have to hover to see what a claim or paper is. */
export function InlineRecordMeta({
  id,
  claim,
  sliceId,
  fallbackStatement,
  fallbackKind,
}: {
  id: string;
  claim?: boolean;
  sliceId?: string;
  fallbackStatement?: string;
  fallbackKind?: string;
}) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (fallbackStatement) {
    return (
      <div className="trace-inline-summary">
        <p>{fallbackStatement}</p>
        {fallbackKind && <small>{fallbackKind}</small>}
      </div>
    );
  }
  if (!mounted) return null;
  return <LiveRecordMeta id={id} claim={claim} sliceId={sliceId} />;
}
