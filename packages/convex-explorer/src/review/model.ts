import type { InspectedRunSummary, InspectedToolStep } from "../EvalRunPage";
import type { Metric, Run } from "../evalData";
import { claimHref, decisionHref, entitiesHref, entityHref } from "../evidence/links";

export type Scenario = NonNullable<InspectedRunSummary["cases"]>[number];

export const holdout = "e2db2134b1ef9d622e146b0a83ec334ef839d66d3c364fea9e1212f199deab30";
export const dev = "62ce620f3567e3d07125afbb2eacc8c33535afcb28687e1627e9902b11104db1";
export const plans = "74b4e53f97974c4382efa1a6ebf5083447b59096b605ed9612ce9155d173eebd";
export const oneQuestionRun = "0921ae641f7fc1048fe5a763a44ef25889e8bb92132ce40ac22b4136f0cc4878";
export const oneQuestionEvidenceRun = "34157749e141ee2e1577738c67f879ba728b585217e2e7cfb35917a7b9d59b75";
export const opusEvidenceRun = "b5b450877d23be1d0e787e6998e113c96c6a39f326247b49ea3dee4766884282";
export const opusOpenResearchRun = "8ee51e5ae61769ea9944742b720d890b73e635f7c7ca90b65176fbfd02db8769";
export const opusNewStudiesRun = "7166b05f785eb1e1998e50d5ca84cfcfd0d36f8596461f76f26389d6e08ca05b";
export const opusPlansRun = "64a45b651409f8dcc6c0a5bafeb807f4002accb62bf0e93ba2a4ad0df0797b96";
export const opusJudgmentRun = "ccefc3bae00d79b01f477faddc24f1ff1e2ad420e64aaec1769334561b59e0ad";
export const opusComplexRun = "03afbdfd8c013e82bea85f75d7f1def34a3858863148279b225bc4fa47f94e94";

export const REPORT_01_SLUG = "complex-charts-graph-skill";
export const REPORT_02_SLUG = "one-question-blind-selection";
export const REPORT_03_SLUG = "opus-structured-benchmarks";
export const REPORT_04_SLUG = "one-question-evidence-grounding";

export const runUrl = (key: string) => "/evals/" + key;
export const reportUrl = (slug: string) => "/evals/reports/" + slug;

const READER_QUERY_KEYS = ["case", "arm", "compare", "view"] as const;

const LEGACY_REPORT_SLUGS: Record<string, string> = {
  "report-1": REPORT_01_SLUG,
  "report-01": REPORT_01_SLUG,
  "1": REPORT_01_SLUG,
};

/** Maps legacy /review/*, /evals/runs/:key, legacy report aliases, and /evals?suite=...&run=... URLs to canonical /evals paths. */
export function resolveLegacyEvalRedirect(rawUrl: string): string | null {
  const url = new URL(rawUrl, "https://onco.jlast.io");
  const clean = url.pathname.replace(/\/+$/, "") || "/";
  const kept = new URLSearchParams();
  for (const k of READER_QUERY_KEYS) {
    const v = url.searchParams.get(k);
    if (v && !(k === "view" && v === "history")) kept.set(k, v);
  }
  const suffix = kept.size ? "?" + kept.toString() : "";

  if (clean === "/review") {
    return kept.has("case") ? reportUrl(REPORT_01_SLUG) + suffix : "/evals";
  }
  if (clean === "/review/runs") return "/evals/runs";
  if (clean.startsWith("/review/")) return "/evals/" + clean.slice("/review/".length) + suffix;
  if (clean.startsWith("/evals/runs/")) return "/evals/" + clean.slice("/evals/runs/".length) + suffix;
  if (clean.startsWith("/evals/reports/")) {
    const slug = clean.slice("/evals/reports/".length);
    const canonical = LEGACY_REPORT_SLUGS[slug.toLowerCase()];
    if (canonical) return reportUrl(canonical) + suffix;
    return null;
  }

  if (clean === "/evals") {
    const run = url.searchParams.get("run")?.trim();
    if (run) return "/evals/" + encodeURIComponent(run) + suffix;
    if (url.searchParams.get("view") === "history") return "/evals/runs";
    const set = url.searchParams.get("set")?.trim();
    if (set) {
      if (set === "complex") return "/evals/" + dev + suffix;
      if (set === "plans") return "/evals/" + plans + suffix;
      if (set === "holdout") return reportUrl(REPORT_01_SLUG) + suffix;
      return kept.has("case") ? reportUrl(REPORT_01_SLUG) + suffix : "/evals/runs";
    }
    if (url.searchParams.has("suite") || url.searchParams.has("grade")) {
      return kept.has("case") ? reportUrl(REPORT_01_SLUG) + suffix : "/evals";
    }
    if (kept.has("case")) {
      return reportUrl(REPORT_01_SLUG) + suffix;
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
      if (paired)
        return [
          "Drafts",
          "Graph research plus private claims and decision drafts. Each reply gets a separate copy of the original graph.",
        ];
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

export type RunCategory =
  | "comparison"
  | "one-question"
  | "skill-ablation"
  | "session-draft"
  | "baseline"
  | "other";

export type RunFilterId = RunCategory | "all";

export type RunFilterOption = {
  id: RunFilterId;
  label: string;
  description: string;
};

export const DEFAULT_RUN_FILTER: RunFilterId = "comparison";

export const RUN_FILTERS: RunFilterOption[] = [
  {
    id: "comparison",
    label: "Top-line comparison",
    description:
      "Paired clinical case comparisons testing Graph + skill against Papers (RAG), Entities, and bare baselines.",
  },
  {
    id: "one-question",
    label: "One question",
    description:
      "One-question and decision-reversal runs measuring conditional decision sensitivity across paired continuations.",
  },
  {
    id: "skill-ablation",
    label: "Skill checks",
    description: "Two-arm ablations comparing Graph + research skill directly against unguided Graph.",
  },
  {
    id: "session-draft",
    label: "Session drafts",
    description: "Session-graph and private draft probes.",
  },
  {
    id: "baseline",
    label: "Early 4-arm",
    description: "Earlier four-arm benchmarks run before the graph research skill.",
  },
  {
    id: "all",
    label: "All agent runs",
    description: "Every completed agent evaluation run with an archived report.",
  },
];

const ARM_METRIC_NAMES = new Set(["bare", "paper-rag", "entities", "read-graph", "full-graph", "guided-graph"]);

function armMetrics(metrics: Metric[] | undefined): Map<string, Metric> {
  const map = new Map<string, Metric>();
  for (const m of metrics ?? []) {
    if (m.unit === "fraction" && ARM_METRIC_NAMES.has(m.name) && typeof m.total === "number") {
      map.set(m.name, m);
    }
  }
  return map;
}

export function classifyRun(run: Pick<Run, "mode" | "metrics">): RunCategory {
  const mode = (run.mode ?? "").toLowerCase();
  const arms = armMetrics(run.metrics);
  const hasGuided = arms.has("guided-graph");
  const hasFull = arms.has("full-graph");
  const hasRead = arms.has("read-graph");
  const hasRagOrEntities = arms.has("paper-rag") || arms.has("entities");
  const hasBare = arms.has("bare");

  if (mode.startsWith("one question") || mode.startsWith("decision reversal") || hasRead) {
    return "one-question";
  }
  if (
    mode.includes("session graph") ||
    mode.includes("early draft") ||
    (hasFull && !hasGuided && !hasRagOrEntities && !hasBare)
  ) {
    return "session-draft";
  }
  if (hasGuided && (hasRagOrEntities || hasBare)) {
    return "comparison";
  }
  if (hasGuided && hasFull) {
    return "skill-ablation";
  }
  if (hasFull && (hasRagOrEntities || hasBare)) {
    return "baseline";
  }
  return "other";
}

export function runCategoryLabel(category: RunCategory): string {
  switch (category) {
    case "comparison":
      return "Top-line comparison";
    case "one-question":
      return "One question";
    case "skill-ablation":
      return "Skill check";
    case "session-draft":
      return "Session draft";
    case "baseline":
      return "4-arm baseline";
    case "other":
      return "Archive";
  }
}

export function parseRunFilter(raw: string | null): RunFilterId {
  if (!raw) return DEFAULT_RUN_FILTER;
  if (RUN_FILTERS.some((f) => f.id === raw)) return raw as RunFilterId;
  if (raw === "other") return "other";
  return DEFAULT_RUN_FILTER;
}

export type RunArmBadge = {
  arm: string;
  label: string;
  score: string;
  highlight?: boolean;
};

export function runArmSummary(run: Pick<Run, "mode" | "metrics">): RunArmBadge[] {
  const arms = armMetrics(run.metrics);
  const category = classifyRun(run);
  const paired = category === "one-question";
  const order = paired
    ? ["read-graph", "entities", "paper-rag", "full-graph"]
    : arms.has("guided-graph")
      ? ["guided-graph", "entities", "paper-rag", "full-graph"]
      : ["full-graph", "entities", "paper-rag", "bare"];
  const picked: RunArmBadge[] = [];
  for (const arm of order) {
    const m = arms.get(arm);
    if (!m || m.total == null) continue;
    // On 5-arm comparisons hide unguided full-graph from compact row pills to keep Graph + Skill vs Entities / Papers clear.
    if (category === "comparison" && arm === "full-graph") continue;
    const armLabel =
      arm === "guided-graph"
        ? "Graph + skill"
        : arm === "read-graph"
          ? "Graph"
          : arm === "full-graph"
            ? paired
              ? "Drafts"
              : arms.has("guided-graph")
                ? "Unguided"
                : "Graph"
            : label(arm, false, paired);
    picked.push({
      arm,
      label: armLabel,
      score: `${m.value}/${m.total}`,
      highlight: arm === "guided-graph" || (paired && arm === "read-graph") || (!arms.has("guided-graph") && !paired && arm === "full-graph"),
    });
    if (picked.length >= 3) break;
  }
  return picked;
}

export const SUITE_FAMILY_ORDER = [
  "Reasoning",
  "Safety",
  "Evidence",
  "Ask",
  "Search",
  "Coverage",
  "Operations",
] as const;

export interface EvalSuiteGroup {
  family: string;
  totalRuns: number;
  suites: { id: string; name: string; description: string; count: number; testCount?: number }[];
}

export function groupOtherSuites(
  catalog:
    | readonly { id: string; name: string; description: string; family: string; count: number; testCount?: number }[]
    | undefined,
): EvalSuiteGroup[] {
  if (!catalog?.length) return [];
  const byFamily = new Map<string, EvalSuiteGroup["suites"]>();
  for (const s of catalog) {
    if (s.id === "agent-ablation") continue;
    const fam = s.family || "Other";
    const list = byFamily.get(fam) ?? [];
    list.push({
      id: s.id,
      name: s.name,
      description: s.description,
      count: s.count,
      testCount: s.testCount,
    });
    byFamily.set(fam, list);
  }
  const orderedFamilies = [
    ...SUITE_FAMILY_ORDER.filter((f) => byFamily.has(f)),
    ...[...byFamily.keys()].filter((f) => !(SUITE_FAMILY_ORDER as readonly string[]).includes(f)).sort(),
  ];
  return orderedFamilies.map((family) => {
    const suites = [...(byFamily.get(family) ?? [])].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
    return {
      family,
      totalRuns: suites.reduce((sum, s) => sum + s.count, 0),
      suites,
    };
  });
}

export function formatSuiteMetric(m: Metric): string {
  if (m.unit === "fraction" && typeof m.total === "number") return `${m.value}/${m.total}`;
  if (m.unit === "percent") return `${Number.isInteger(m.value) ? m.value : m.value.toFixed(1)}%`;
  if (m.unit === "ms") return m.value >= 1000 ? `${(m.value / 1000).toFixed(1)}s` : `${Math.round(m.value)}ms`;
  return m.value.toLocaleString("en-US");
}

// /evals/examples shows the newest finished, unexcluded run over synthetic patient charts, so a link to it
// needs no update after each run.
type ExampleRow = { key: string; status: string; report?: string; cases: number; mode?: string; exclusion?: unknown };
export function pickExampleRun<T extends ExampleRow>(rows: T[]): T | undefined {
  return rows.find(r =>
    r.status === "complete" && !!r.report && r.cases > 0 && !r.exclusion &&
    /^(Complex patient charts|Patient charts)\b/.test(r.mode ?? "") && !/\bsample\b/i.test(r.mode ?? ""));
}
