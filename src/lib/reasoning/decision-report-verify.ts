import type { ArgumentGraph } from "./argument";
import type { DecisionModel } from "./decision";
import {
  DecisionReportNarrativeSchema,
  type CitedParagraph,
  type DecisionReportNarrative,
} from "./decision-report-schema";
import { projectModelOverview } from "./projection";

export interface ReportVerificationIssue {
  code:
    | "schema-invalid"
    | "decision-id-mismatch"
    | "unknown-claim"
    | "unknown-option"
    | "uncovered-option-in-groups"
    | "ungrounded-figure"
    | "unsupported-ranking-language";
  path: string;
  message: string;
}

const RANKING_PATTERNS = [
  /\b(?:is|are)\s+the\s+best\s+(?:option|treatment|choice|regimen)\b/i,
  /\bsuperior\s+to\b/i,
  /\bclearly\s+beats\b/i,
  /\bclearly\s+wins\b/i,
  /\bpreferred\s+over\b/i,
  /\bestablishes\s+a\s+winner\b/i,
];

/**
 * Extract quantitative clinical figures from prose that MUST be backed by a cited claim, result, or quote.
 * Matches percentages (`92.4%`), hazard/odds/risk ratios (`HR 0.47`), time durations (`30 months`, `7-year`),
 * sample sizes (`n = 419`), and natural frequencies (`6 in 10`).
 */
export function extractClinicalFigures(text: string): string[] {
  const found = new Set<string>();
  const patterns = [
    /\b\d+(?:\.\d+)?%/g,
    /\b(?:HR|OR|RR)\s*\d+(?:\.\d+)?\b/gi,
    /\b\d+(?:\.\d+)?(?:\s*-\s*|\s+)(?:year|years|yr|month|months|mo|week|weeks)\b/gi,
    /\bn\s*=\s*\d[\d,]*\b/gi,
    /\b\d+\s+in\s+\d+\b/gi,
  ];
  for (const re of patterns) {
    for (const m of text.matchAll(re)) {
      found.add(m[0].trim());
    }
  }
  return [...found];
}

function collectClaimCorpusText(graph: ArgumentGraph, claimIds: readonly string[]): string {
  const parts: string[] = [];
  for (const id of claimIds) {
    const claim = graph.claims.get(id);
    if (!claim) continue;
    parts.push(claim.statement);
    for (const line of claim.evidence) {
      if (line.quote?.text) parts.push(line.quote.text);
      if (line.result) {
        const res = graph.results.get(line.result)?.result as Record<string, unknown> | undefined;
        if (res) {
          const src = res.source as { text?: string } | undefined;
          if (src?.text) parts.push(src.text);
          if (res.estimate != null) parts.push(JSON.stringify(res.estimate));
          if (res.landmark != null) parts.push(JSON.stringify(res.landmark));
          if (res.followUp != null) parts.push(JSON.stringify(res.followUp));
        }
      }
    }
  }
  return parts.join(" \n ").toLowerCase();
}

function figureIsGrounded(figure: string, corpusLower: string): boolean {
  const norm = figure.toLowerCase().replace(/\s+/g, " ").trim();
  if (corpusLower.includes(norm)) return true;

  // Match the core numeric token flexibly (e.g. "7-year" <-> "7 years" / "seven-year", "HR 0.47" <-> "hazard ratio 0.47").
  const nums = norm.match(/\d+(?:\.\d+)?/g) ?? [];
  if (!nums.length) return true;

  if (norm.startsWith("hr ")) {
    const n = nums[0]!;
    const escaped = n.replace(".", "\\.");
    // Match natural-English hazard-ratio phrasings in cited claims/results within the same clause
    // (e.g. "hazard ratio of 1.05", "hazard ratio for treatment failure, relapse or death 0.33",
    // "HR 0.47", "HR = 0.47", or structured estimate JSON {"measure":"hr","value":0.33}).
    const hrPhrase = new RegExp(`(?:\\bhazard ratio|\\bhr)\\b[^.;\\n]{0,80}?\\b${escaped}\\b`);
    return (
      hrPhrase.test(corpusLower) ||
      corpusLower.includes(`(${n},`) ||
      corpusLower.includes(`"value":${n}`)
    );
  }
  if (norm.endsWith("%")) {
    return corpusLower.includes(norm) || corpusLower.includes(nums[0]! + " %");
  }
  if (/\b(?:year|years|yr|month|months|mo|week|weeks)\b/.test(norm)) {
    const n = nums[0]!;
    const unit = /year|yr/.test(norm) ? "year" : /month|mo/.test(norm) ? "month" : "week";
    return (
      corpusLower.includes(`${n}-${unit}`) ||
      corpusLower.includes(`${n} ${unit}`) ||
      corpusLower.includes(`${n}-yr`) ||
      corpusLower.includes(`${n} mo`)
    );
  }
  if (norm.includes(" in ")) {
    return nums.every(n => corpusLower.includes(n));
  }
  return nums.every(n => corpusLower.includes(n));
}

function verifyParagraph(
  graph: ArgumentGraph,
  para: CitedParagraph,
  path: string,
  issues: ReportVerificationIssue[],
) {
  for (const cid of para.claims) {
    if (!graph.claims.has(cid)) {
      issues.push({
        code: "unknown-claim",
        path: `${path}.claims`,
        message: `Cited claim "${cid}" does not exist in the argument graph.`,
      });
    }
  }
  const figures = extractClinicalFigures(para.text);
  if (!figures.length) return;
  const corpus = collectClaimCorpusText(graph, para.claims);
  for (const fig of figures) {
    if (!figureIsGrounded(fig, corpus)) {
      issues.push({
        code: "ungrounded-figure",
        path: `${path}.text`,
        message: `Figure "${fig}" is not grounded in the cited claims (${para.claims.join(", ")}).`,
      });
    }
  }
}

/**
 * Verify an authored `DecisionReportNarrative` against the live `ArgumentGraph` and `DecisionModel`.
 * Enforces: strict schema, claim existence, option ID validity, zero ungrounded figures, and
 * no ranking/superiority language when the reasoner finds zero head-to-head comparisons.
 */
export function verifyDecisionNarrative(
  graph: ArgumentGraph,
  model: DecisionModel,
  rawNarrative: DecisionReportNarrative,
): ReportVerificationIssue[] {
  const issues: ReportVerificationIssue[] = [];
  const parsed = DecisionReportNarrativeSchema.safeParse(rawNarrative);
  if (!parsed.success) {
    for (const err of parsed.error.issues) {
      issues.push({
        code: "schema-invalid",
        path: err.path.join(".") || "(root)",
        message: err.message,
      });
    }
    return issues;
  }

  const narrative = parsed.data;
  if (narrative.decisionId !== model.id) {
    issues.push({
      code: "decision-id-mismatch",
      path: "decisionId",
      message: `Narrative targets "${narrative.decisionId}" but model is "${model.id}".`,
    });
  }

  const optionIds = new Set(model.options.map(o => o.id));
  verifyParagraph(graph, narrative.lede, "lede", issues);
  verifyParagraph(graph, narrative.comparabilityNarrative, "comparabilityNarrative", issues);

  if (narrative.optionGroups) {
    const grouped = new Set<string>();
    for (const grp of narrative.optionGroups) {
      for (const oid of grp.options) {
        if (!optionIds.has(oid)) {
          issues.push({
            code: "unknown-option",
            path: `optionGroups.${grp.id}`,
            message: `Option "${oid}" does not exist in "${model.id}".`,
          });
        }
        grouped.add(oid);
      }
    }
    for (const oid of optionIds) {
      if (!grouped.has(oid)) {
        issues.push({
          code: "uncovered-option-in-groups",
          path: "optionGroups",
          message: `Model option "${oid}" is missing from optionGroups.`,
        });
      }
    }
  }

  if (narrative.options) {
    for (const [oid, optNar] of Object.entries(narrative.options)) {
      if (!optionIds.has(oid)) {
        issues.push({
          code: "unknown-option",
          path: `options.${oid}`,
          message: `Option narrative "${oid}" does not exist in "${model.id}".`,
        });
        continue;
      }
      verifyParagraph(graph, optNar.cardSummary, `options.${oid}.cardSummary`, issues);
      verifyParagraph(graph, optNar.detailNarrative, `options.${oid}.detailNarrative`, issues);
      if (optNar.watchFor) {
        verifyParagraph(graph, optNar.watchFor, `options.${oid}.watchFor`, issues);
      }
    }
  }

  // Anti-ranking check: if the reasoner sees 0 head-to-head pairs, reject superiority wording.
  const overview = projectModelOverview(graph, model);
  const headToHeadCount = overview.pairs.filter(p => p.relation === "head-to-head").length;
  if (headToHeadCount === 0) {
    const checkText = `${narrative.comparabilityHeadline}\n${narrative.comparabilityNarrative.text}`;
    for (const pat of RANKING_PATTERNS) {
      const m = pat.exec(checkText);
      if (m) {
        // Allow negated statements like "cannot establish a winner" or "no trial establishes a winner"
        const before = checkText.slice(Math.max(0, m.index - 24), m.index).toLowerCase();
        if (/\b(not|no|cannot|can't|neither|never)\b/.test(before)) continue;
        issues.push({
          code: "unsupported-ranking-language",
          path: "comparabilityNarrative",
          message: `Found ranking language "${m[0]}" in a decision with 0 head-to-head comparisons.`,
        });
      }
    }
  }

  return issues;
}
