import type { InspectedRunSummary, InspectedToolStep } from "../EvalRunPage";
import { claimHref, decisionHref, entitiesHref, entityHref } from "../evidence/links";
export type Scenario = NonNullable<InspectedRunSummary["cases"]>[number];
export const holdout = "e2db2134b1ef9d622e146b0a83ec334ef839d66d3c364fea9e1212f199deab30";
export const dev = "62ce620f3567e3d07125afbb2eacc8c33535afcb28687e1627e9902b11104db1";
export const plans = "74b4e53f97974c4382efa1a6ebf5083447b59096b605ed9612ce9155d173eebd";
export const runUrl = (key: string) => "/evals/" + key;

const READER_QUERY_KEYS = ["case", "arm", "compare", "view"] as const;

/** Maps legacy /review/*, /evals/runs/:key, /evals/reports*, and /evals?suite=...&run=... URLs to canonical /evals paths. */
export function resolveLegacyEvalRedirect(rawUrl: string): string | null {
  const url = new URL(rawUrl, "https://onco.jlast.io");
  const clean = url.pathname.replace(/\/+$/, "") || "/";
  const kept = new URLSearchParams();
  for (const k of READER_QUERY_KEYS) {
    const v = url.searchParams.get(k);
    if (v && !(k === "view" && v === "history")) kept.set(k, v);
  }
  const suffix = kept.size ? "?" + kept.toString() : "";

  if (clean === "/review") return "/evals" + suffix;
  if (clean === "/review/runs") return "/evals/runs";
  if (clean.startsWith("/review/")) return "/evals/" + clean.slice("/review/".length) + suffix;
  if (clean.startsWith("/evals/runs/")) return "/evals/" + clean.slice("/evals/runs/".length) + suffix;
  if (clean === "/evals/reports" || clean.startsWith("/evals/reports/")) return "/evals";

  if (clean === "/evals") {
    const run = url.searchParams.get("run")?.trim();
    if (run) return "/evals/" + encodeURIComponent(run) + suffix;
    if (url.searchParams.get("view") === "history") return "/evals/runs";
    const set = url.searchParams.get("set")?.trim();
    if (set) {
      if (set === "complex") return "/evals/" + dev + suffix;
      if (set === "plans") return "/evals/" + plans + suffix;
      if (set === "holdout") return "/evals" + suffix;
      return kept.size ? "/evals" + suffix : "/evals/runs";
    }
    if (url.searchParams.has("suite") || url.searchParams.has("grade")) {
      return "/evals" + suffix;
    }
  }
  return null;
}
export function caseUrl(path: string, id: string, arm?: string, compare?: string) {
  const q = new URLSearchParams({ case: id });
  if (arm) q.set("arm", arm);
  if (compare) q.set("compare", compare);
  return path + "?" + q;
}
// In old paired runs the skill-enabled answer is the Graph result.
// Never merge arms or fill missing guided answers with an unguided score.
export function visibleArms<T extends { arm: string }>(arms: T[], includeLegacy = false) {
  if (includeLegacy || !arms.some((a) => a.arm === "guided-graph")) return arms;
  return arms.filter((a) => a.arm !== "full-graph");
}
export function armInfo(arm: string, graphSkill = false, paired = false): [string, string] {
  switch (arm) {
    case "bare":
      return ["No tools", "The model answers from the question and its own knowledge."];
    case "paper-rag":
      return ["Papers", "The model can search papers and read excerpts."];
    case "entities":
      return ["Entities", "The model can look up studies, trials and extracted results in the catalog."];
    case "read-graph":
      return ["Graph", "Graph research with the same skill and read-only access to existing claims and decisions."];
    case "full-graph":
      if (paired) return ["Drafts", "Graph research plus private claims and decision drafts. Each reply gets a separate copy of the original graph."];
      return graphSkill
        ? armInfo("guided-graph")
        : ["Unguided", "Archived graph access without the research skill."];
    case "guided-graph":
      return [
        "Graph",
        "The model uses the research skill to follow claims, check objections and connect studies to decisions.",
      ];
    default:
      return [arm, arm];
  }
}
export const label = (arm: string, skill = false, paired = false) => armInfo(arm, skill, paired)[0]!;
export const date = (at: string) =>
  new Date(at).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
export function totals(cases: Scenario[], arm: string) {
  const scores = cases
    .flatMap((c) => c.arms.filter((a) => a.arm === arm).map((a) => a.overallPass))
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
export function entityRecordHref(raw: string): string {
  const clean = raw.trim().replace(/^PMID\s*/i, "");
  if (/^\d+$/.test(clean)) return entityHref(clean, "paper");
  return entityHref(clean);
}
export function targetHref(t: InspectedToolStep["target"]) {
  if (!t) return;
  const { sliceId, modelId, claimId } = t;
  if (sliceId && modelId) return decisionHref(sliceId, modelId);
  if (claimId) return claimHref({ claimId, sliceId });
  if (t.pmid) return entityRecordHref(t.pmid);
  if (t.entityId) return entityRecordHref(t.entityId);
  if (t.query) return entitiesHref("", { q: t.query });
}
