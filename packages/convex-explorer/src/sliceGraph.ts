import type { ClaimRow, Fields, Json, Row } from "./api";
import { object, text } from "./format";

function asArray(value: Json | undefined): Json[] {
  return Array.isArray(value) ? value : [];
}

export type DecisionCitationRole = "for" | "against" | "uncertainty";

export type DecisionArgumentRef = {
  optionId: string;
  optionLabel: string;
  role: DecisionCitationRole;
  summary: string | null;
  interventions: string[];
  conflictsWithCount: number;
};

export type DecisionCitation = {
  decisionKey: string;
  decisionId: string;
  title: string;
  matches: DecisionArgumentRef[];
};

export type IndirectDecisionCitation = {
  viaClaimId: string;
  viaStatement: string;
  viaKind: string;
  citations: DecisionCitation[];
};

export function claimIdFromRow(row: { key: string; body?: Fields | null }): string {
  const fromBody = text(row.body?.id);
  if (fromBody) return fromBody;
  const slash = row.key.indexOf("/");
  return slash >= 0 ? row.key.slice(slash + 1) : row.key;
}

export function matchesClaimRow(
  row: { key: string; body?: Fields | null },
  sliceId: string,
  claimId: string,
): boolean {
  if (!claimId) return false;
  return (
    row.key === claimId ||
    row.key === `${sliceId}/${claimId}` ||
    row.key.endsWith(`/${claimId}`) ||
    text(row.body?.id) === claimId
  );
}

function decisionIdFromRow(row: { key: string; body?: Fields | null }): string {
  const fromBody = text(row.body?.id);
  if (fromBody) return fromBody;
  const slash = row.key.indexOf("/");
  return slash >= 0 ? row.key.slice(slash + 1) : row.key;
}

export function extractDecisionCitations(decisionRows: readonly Row[], claimId: string): DecisionCitation[] {
  const target = claimId.trim();
  if (!target || !decisionRows.length) return [];

  const out: DecisionCitation[] = [];
  for (const row of decisionRows) {
    const body = row.body;
    if (!body) continue;
    const options = asArray(body.options);
    const matches: DecisionArgumentRef[] = [];

    for (const rawOpt of options) {
      const opt = object(rawOpt);
      const optionId = text(opt.id) || text(opt.label) || "option";
      const optionLabel = text(opt.label) || text(opt.title) || optionId;
      const interventions = asArray(opt.intervention).map(text).filter(Boolean);
      const conflictsWithCount = asArray(opt.conflictsWith).length;

      const scanArgs = (field: Json | undefined, role: "for" | "against") => {
        for (const rawArg of asArray(field)) {
          const arg = object(rawArg);
          const ref = typeof rawArg === "string" ? rawArg : text(arg.claim);
          if (ref !== target) continue;
          matches.push({
            optionId,
            optionLabel,
            role,
            summary: text(arg.summary) || null,
            interventions,
            conflictsWithCount,
          });
        }
      };

      scanArgs(opt.argumentsFor, "for");
      scanArgs(opt.argumentsAgainst, "against");

      for (const rawUnc of asArray(opt.uncertainties)) {
        const uncObj = object(rawUnc);
        const ref = typeof rawUnc === "string" ? rawUnc : text(uncObj.claim) || text(uncObj.id);
        if (ref !== target) continue;
        matches.push({
          optionId,
          optionLabel,
          role: "uncertainty",
          summary: typeof rawUnc === "string" ? null : text(uncObj.summary) || null,
          interventions,
          conflictsWithCount,
        });
      }
    }

    if (matches.length > 0) {
      const decisionId = decisionIdFromRow(row);
      out.push({
        decisionKey: row.key,
        decisionId,
        title: text(body.title) || decisionId,
        matches,
      });
    }
  }
  return out;
}

export function findDownstreamClaims(candidateClaims: readonly ClaimRow[], claimId: string): ClaimRow[] {
  const target = claimId.trim();
  if (!target || !candidateClaims.length) return [];
  const seen = new Set<string>();
  const matched: ClaimRow[] = [];

  for (const claim of candidateClaims) {
    if (claim.claimId === target || seen.has(claim.key)) continue;
    if (!claim.premises?.some(p => p.id === target)) continue;
    seen.add(claim.key);
    matched.push(claim);
  }

  return matched.sort(
    (a, b) =>
      Number(b.inDecision) - Number(a.inDecision) ||
      b.decisions.length - a.decisions.length ||
      a.claimId.localeCompare(b.claimId),
  );
}

export function extractIndirectDecisionCitations(
  decisionRows: readonly Row[],
  downstreamClaims: readonly ClaimRow[],
): IndirectDecisionCitation[] {
  if (!decisionRows.length || !downstreamClaims.length) return [];
  const out: IndirectDecisionCitation[] = [];
  for (const claim of downstreamClaims) {
    const citations = extractDecisionCitations(decisionRows, claim.claimId);
    if (citations.length > 0) {
      out.push({
        viaClaimId: claim.claimId,
        viaStatement: claim.statement,
        viaKind: claim.claimKind,
        citations,
      });
    }
  }
  return out;
}
