"use client";

import { useEffect, useState } from "react";

// Prefer the live list. Label the snapshot if GitHub is unreachable or rate-limits the request.
export type Queued = { branch: string; why: string; pr: string; preview: string; files: number; proposed: string; state: string };

const API = "https://api.github.com/repos/judegomila/OnCo/pulls?state=open&per_page=100";

type Pull = { number: number; title: string; html_url: string; created_at: string; changed_files?: number; head: { ref: string } };

/** The optional review script uses product/ branches. Direct releases do not enter this list. */
const isProduct = (p: Pull) => p.head.ref.startsWith("product/");

function fromPull(p: Pull, built: Queued[]): Queued {
  const known = built.find((b) => b.pr.endsWith(`/${p.number}`) || b.branch === p.head.ref);
  return {
    branch: p.head.ref,
    why: p.title.replace(/^Product change:\s*/i, ""),
    pr: p.html_url,
    preview: known?.preview ?? "",
    files: p.changed_files ?? known?.files ?? 0,
    proposed: p.created_at.slice(0, 10),
    state: "waiting",
  };
}

export function ProductQueue({ built }: { built: Queued[] }) {
  const [rows, setRows] = useState<Queued[]>(built);
  const [source, setSource] = useState<"built" | "github" | "failed">("built");

  useEffect(() => {
    let live = true;
    fetch(API, { cache: "no-store", headers: { accept: "application/vnd.github+json" } })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((pulls: Pull[]) => {
        if (!live) return;
        setRows(pulls.filter(isProduct).map((p) => fromPull(p, built)));
        setSource("github");
      })
      .catch(() => { if (live) setSource("failed"); });
    return () => { live = false; };
  }, [built]);

  const note = source === "github"
    ? "Read from GitHub when you opened this page."
    : source === "failed"
      ? "GitHub could not be reached. This list comes from the last build and may be out of date."
      : rows.length ? "Showing the last build while checking GitHub…" : "Checking GitHub for proposals…";

  return (
    <>
      <h2 className="text-2xl font-semibold tracking-tight mt-10 mb-1">
        {source !== "github" ? "Proposals" : rows.length === 1 ? "1 open proposal" : `${rows.length} open proposals`}
      </h2>
      <p className="text-xs text-muted mb-4">{note}</p>

      {rows.length === 0 ? (
        source === "failed" && <p className="text-sm text-muted">The last build listed no proposals.</p>
      ) : (
        <ul className="space-y-3">
          {rows.map((c) => (
            <li key={c.branch} className="card p-4">
              <p className="font-medium">{c.why}</p>
              <p className="mt-1 text-xs text-muted">
                {c.files > 0 && <>{c.files} file{c.files === 1 ? "" : "s"} · </>}proposed {c.proposed} · <code>{c.branch}</code>
              </p>
              <p className="mt-2 flex flex-wrap gap-3 text-sm">
                {c.pr && <a className="underline" href={c.pr} rel="noopener">Read the pull request</a>}
                {c.preview && <a className="underline" href={c.preview} rel="noopener">Open preview</a>}
              </p>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
