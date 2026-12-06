"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { loadTableFile, TABLE_PAGE, type MoreRows } from "@/lib/static-tables";
import { STATE_META } from "@/lib/modular-formats";
import type { StoppedRow } from "@/lib/tables/engine";
import { MoreFoot } from "./filters/ResultsTable";

const n = (x: number) => x.toLocaleString("en-GB");
/** The anchor of one reason, as the page's address carries it; undefined for any other hash. */
const reasonFromHash = (hash: string): string | undefined => { const id = decodeURIComponent(hash.replace(/^#/, "")); return id.startsWith("stopped-") ? id : undefined; };

/**
 * The "Stopped, and why" list of one engine format (/pipeline/engine/<format>/). The page's HTML carries the first
 * TABLE_PAGE reasons, rendered on the server too; every reason lives in /api/v1/tables/engine-stopped-<format>.json
 * (src/lib/tables/engine.ts engineStoppedRows), fetched when the reader presses "Show 30 more" or follows a link to a
 * reason beyond the first page (`#stopped-<medicine>-<record>`), which is then shown and scrolled to. The list sits
 * in the middle of the page, above the proposals and the unplaced medicines, so it grows only when asked: there is no
 * scroll sentinel here, unlike the tables that end their page. Props are plain data.
 */
export function EngineStopped({ rows, more }: { rows: StoppedRow[]; more?: MoreRows }) {
  /** The whole file once fetched; `failed` when it could not be. */
  const [full, setFull] = useState<StoppedRow[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [wanted, setWanted] = useState(false);
  const [shown, setShown] = useState(TABLE_PAGE);
  /** A reason the address names that the first page does not hold. */
  const [target, setTarget] = useState<string | null>(null);
  const src = more?.src;
  const loading = !!src && wanted && !full && !failed;

  useEffect(() => {
    if (!loading || !src) return;
    let stale = false;
    void loadTableFile<StoppedRow>(src).then((list) => { if (stale) return; if (list) setFull(list); else setFailed(true); });
    return () => { stale = true; };
  }, [loading, src]);

  // A link to one reason: when it is past the first page, fetch the file. Read after mount, the way the other URL-backed views do it.
  useEffect(() => {
    if (!src) return;
    const read = () => {
      const id = reasonFromHash(window.location.hash);
      if (!id || rows.some((r) => r.id === id)) return;
      setTarget(id);
      setWanted(true);
    };
    const raf = requestAnimationFrame(read);
    window.addEventListener("hashchange", read);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("hashchange", read); };
  }, [rows, src]);

  // Once the file is here, show the list as far as the linked reason and scroll to it.
  useEffect(() => {
    if (!target || !full) return;
    const at = full.findIndex((r) => r.id === target);
    if (at < 0) return;
    const raf = requestAnimationFrame(() => {
      setShown((s) => Math.max(s, (Math.floor(at / TABLE_PAGE) + 1) * TABLE_PAGE));
      // Jump, do not glide: a smooth scroll passes the grid table's own "Show more" sentinel on the way down, which
      // loads its rows and pushes this list away from where the scroll ends.
      requestAnimationFrame(() => { document.getElementById(target)?.scrollIntoView({ behavior: "instant", block: "start" }); setTarget(null); });
    });
    return () => cancelAnimationFrame(raf);
  }, [target, full]);

  const total = more?.total ?? rows.length;
  const visible = (full ?? rows).slice(0, shown);
  const remaining = total - visible.length;
  const load = () => { setWanted(true); setShown((s) => s + TABLE_PAGE); };

  return (
    <>
      <ol className="grid gap-3 md:grid-cols-2">
        {visible.map((r) => (
          <li key={r.id} id={r.id} className="card p-4 text-sm scroll-mt-24">
            <div className="flex flex-wrap items-center gap-2 mb-1.5">
              <Link href={r.drugHref} className="font-medium hover:underline">{r.drug}</Link>
              <span className={`chip ${STATE_META[r.state].chip} text-xs`} title={STATE_META[r.state].tip}>{STATE_META[r.state].label}</span>
            </div>
            <blockquote className="text-muted leading-relaxed border-s-2 border-border ps-3">{r.quote}</blockquote>
            <p className="text-xs mt-2">{r.ext ? <a href={r.href} rel="noopener" className="underline">{r.label}</a> : <Link href={r.href} className="underline">{r.label}</Link>}{r.note ? <span className="text-muted"> · {r.note}</span> : null}</p>
          </li>
        ))}
      </ol>
      {remaining > 0 && !failed && <div className="card mt-3"><MoreFoot total={total} shown={visible.length} step={TABLE_PAGE} load={load} loading={loading} /></div>}
      {failed && remaining > 0 && <p className="text-xs text-muted mt-2">Only the first {n(visible.length)} of {n(total)} reasons could be shown: the full list did not load. Check your connection and reload.</p>}
      {src && <p className="text-xs text-muted mt-2"><a href={src} className="underline hover:text-foreground">All {n(total)} recorded reasons as JSON</a></p>}
    </>
  );
}
