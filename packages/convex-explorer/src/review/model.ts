import type { InspectedRunSummary, InspectedToolStep } from "../EvalRunPage";
export type Scenario = NonNullable<InspectedRunSummary["cases"]>[number];
export const holdout = "e2db2134b1ef9d622e146b0a83ec334ef839d66d3c364fea9e1212f199deab30";
export const dev = "62ce620f3567e3d07125afbb2eacc8c33535afcb28687e1627e9902b11104db1";
export const plans = "74b4e53f97974c4382efa1a6ebf5083447b59096b605ed9612ce9155d173eebd";
export const runUrl = (key: string) => "/review/" + key;
export function caseUrl(path: string, id: string, arm?: string, compare?: string) {
  const q = new URLSearchParams({ case: id });
  if (arm) q.set("arm", arm);
  if (compare) q.set("compare", compare);
  return path + "?" + q;
}
export const metrics = { overallPass: "Overall", answerPass: "Reasoning", citationPass: "Sources" };
export type Metric = keyof typeof metrics;
export const label = (arm: string) =>
  new Map([
    ["bare", "No tools"],
    ["paper-rag", "Papers"],
    ["entities", "Entities"],
    ["full-graph", "Graph"],
    ["guided-graph", "Guided"],
  ]).get(arm) ?? arm;
export const date = (at: string) =>
  new Date(at).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
export function totals(cases: Scenario[], arm: string, metric: Metric) {
  const scores = cases
    .flatMap((c) => c.arms.filter((a) => a.arm === arm).map((a) => a[metric]))
    .filter((v) => typeof v === "boolean");
  return scores.length ? scores.filter(Boolean).length + "/" + scores.length : "—";
}
export function citedLines(answer: string, ids: number[]) {
  const lines = answer
    .split(/\r?\n/)
    .map((x) => x.trim())
    .filter(Boolean);
  // The judge often cites a single GFM table row. Restore its column names
  // for context without including any uncited data rows or renumbering evidence.
  const divider = /^\|?\s*:?-+:?\s*(?:\|\s*:?-+:?\s*)+\|?$/;
  return ids.flatMap((n) => {
    const text = lines[n - 1];
    if (!text) return [];
    if (text.includes("|")) {
      for (let i = n - 2; i > 0 && lines[i]?.includes("|"); i--) {
        if (divider.test(lines[i]!) && lines[i - 1]?.includes("|")) {
          // Keep words separated when the safe renderer drops inline HTML.
          const row = text.replace(/<br\s*\/?>/gi, " ");
          return [{ n, text: [lines[i - 1], lines[i], row].join("\n") }];
        }
      }
    }
    return [{ n, text }];
  });
}
export function targetHref(t: InspectedToolStep["target"]) {
  if (!t) return;
  const { sliceId, modelId, claimId } = t;
  if (sliceId && modelId)
    return (
      "/slices/" +
      encodeURIComponent(sliceId) +
      "?kind=decision-model&decision=" +
      encodeURIComponent(modelId)
    );
  if (claimId) return "/claims?" + new URLSearchParams({ claimId, ...(sliceId ? { sliceId } : {}) });
  const id = t.pmid || t.entityId || t.query;
  if (id) return "/catalog?q=" + encodeURIComponent(id);
}
