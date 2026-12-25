// Strict 7-check deterministic formal-reasoning verifier for scripts/formal-mcp/.
// Implements ONLY the 7 formal checks from PREREGISTRATION.md Section 1.2:
//   1. number_quote_match        - every number appears in the cited quote, with matching arm, endpoint, population, timepoint
//   2. supersession              - no cited result has been superseded for the same estimand
//   3. graph_defeaters_carried   - every graph defeater on a cited claim is listed, and any that stands is carried into the conclusion
//   4. chained_defeaters         - defeaters of defeaters are followed to the end
//   5. ordered_safety_gates      - gates that interact are resolved in order (a failed first step blocks later ones)
//   6. pivot_unknowns            - each unknown names the result that would change the preferred option, or says none would
//   7. weakest_premise_strength  - the conclusion is no stronger than its weakest needed premise
//
// Per PREREGISTRATION.md Section 1.1 & 1.2:
// - NO prose/text linter checks (no emergency wording, death wording, word count, local number, secondary domains).
// - Returns structured faults ONLY, never suggested prose.
import { expandRegimen } from "../../packages/convex-mirror/convex/lib/regimens.js";
import { safetyFor } from "../../packages/convex-mirror/convex/lib/semiFormal.js";
import type { CorpusDefeaterRecord, EditionRow, EditionStore } from "./edition-store";
import { evaluateArgumentGraph, STRENGTH_RANK, type GraphEvaluation } from "./evaluator";
import type { ArgumentGraphInput, ClaimNode, VerifyGraphInput } from "./graph-schema";

export type FormalCheckName =
  | "number_quote_match"
  | "supersession"
  | "graph_defeaters_carried"
  | "chained_defeaters"
  | "ordered_safety_gates"
  | "pivot_unknowns"
  | "weakest_premise_strength";

export interface VerificationFault {
  check: FormalCheckName;
  code: string;
  severity: "error" | "warning";
  nodeId?: string;
  optionId?: string;
  claimId?: string;
  defeaterId?: string;
  gateId?: string;
  pivotId?: string;
  details: Record<string, unknown>;
}

export interface VerificationResult {
  status: "verified" | "faults_found";
  faultCount: number;
  checks: Record<FormalCheckName, { passed: boolean; faultCount: number }>;
  faults: VerificationFault[];
  evaluation: GraphEvaluation;
}

// ---------- Check 1 helpers: number, arm, endpoint, population, timepoint ----------

function extractBareNumbers(raw: string): string[] {
  const cleaned = String(raw).replace(/[·‧]/g, ".").trim();
  const matches = cleaned.match(/\d+(?:\.\d+)?/g);
  return matches ?? [];
}

function numberInText(text: string, value: string): boolean {
  const hay = String(text ?? "").replace(/[·‧]/g, ".");
  const nums = extractBareNumbers(value);
  if (!nums.length) return true;
  return nums.every((num) => {
    const escaped = num.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const re = new RegExp(`(?<![\\d.])${escaped}(?![\\d]|\\.\\d)`);
    return re.test(hay);
  });
}

function rowTextBlob(row: EditionRow): string {
  return JSON.stringify(row, (k, v) => (k === "id" || k === "url" ? undefined : v)).replace(/[·‧]/g, ".");
}

const ENDPOINT_FAMILIES: Array<[string, RegExp]> = [
  ["os", /\b(?:overall survival|\bos\b)\b/i],
  ["pfs", /\b(?:progression[- ]free survival|\bpfs\b)\b/i],
  ["dfs", /\b(?:disease[- ]free survival|\bdfs\b)\b/i],
  ["efs", /\b(?:event[- ]free survival|\befs\b)\b/i],
  ["rfs", /\b(?:recurrence[- ]free survival|relapse[- ]free survival|\brfs\b)\b/i],
  ["dmfs", /\b(?:distant metastasis[- ]free survival|\bdmfs\b)\b/i],
  ["orr", /\b(?:overall response rate|objective response rate|\borr\b)\b/i],
  ["pcr", /\b(?:pathologic(?:al)? complete response|\bpcr\b)\b/i],
  ["cr", /\b(?:complete response|complete remission|\bcr\b)\b/i],
  ["ae", /\b(?:adverse events?|toxicity|toxicities|grade\s*[345]|safety|discontinuation)\b/i],
];

function endpointFamily(s: string | undefined): string | null {
  if (!s) return null;
  for (const [fam, re] of ENDPOINT_FAMILIES) {
    if (re.test(s)) return fam;
  }
  return null;
}

function normalizeTokens(s: string): Set<string> {
  return new Set(
    String(s ?? "")
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((t) => t.length >= 2),
  );
}

function endpointsCompatible(claimed: string, recorded: string): boolean {
  const f1 = endpointFamily(claimed);
  const f2 = endpointFamily(recorded);
  if (f1 && f2) return f1 === f2;
  const t1 = normalizeTokens(claimed);
  const t2 = normalizeTokens(recorded);
  for (const t of t1) if (t2.has(t)) return true;
  return false;
}

const OVERALL_POP_RE = /\b(?:itt|intent[- ]to[- ]treat|overall|all[- ]randomi[sz]ed|full analysis|entire cohort)\b/i;

function extractTimepointMonths(s: string | undefined): number | null {
  if (!s) return null;
  const text = String(s).toLowerCase();
  const yr = text.match(/\b(\d+(?:\.\d+)?)[- ]*(?:years?|yrs?|y)\b/);
  if (yr) return Math.round(Number(yr[1]) * 12 * 10) / 10;
  const mo = text.match(/\b(\d+(?:\.\d+)?)[- ]*(?:months?|mos?|m)\b/);
  if (mo) return Math.round(Number(mo[1]) * 10) / 10;
  const wk = text.match(/\b(\d+(?:\.\d+)?)[- ]*(?:weeks?|wks?)\b/);
  if (wk) return Math.round((Number(wk[1]) / 4.345) * 10) / 10;
  return null;
}

function recordArmsText(row: EditionRow): string {
  const parts: string[] = [];
  if (typeof row.group === "string") parts.push(row.group);
  if (typeof row.referenceGroup === "string") parts.push(row.referenceGroup);
  if (Array.isArray(row.groups)) {
    for (const g of row.groups) {
      if (typeof g === "string") parts.push(g);
      else if (g && typeof g === "object") {
        if (g.name) parts.push(String(g.name));
        if (g.label) parts.push(String(g.label));
        if (g.arm) parts.push(String(g.arm));
        if (g.regimen) parts.push(String(g.regimen));
      }
    }
  }
  if (row.source?.text) parts.push(String(row.source.text));
  return parts.join(" ");
}

function recordTimepointText(row: EditionRow): string {
  const parts: string[] = [];
  if (row.timepoint) parts.push(String(row.timepoint));
  if (row.landmark) parts.push(String(row.landmark));
  if (typeof row.followUp === "string") parts.push(row.followUp);
  else if (row.followUp && typeof row.followUp === "object") parts.push(JSON.stringify(row.followUp));
  if (row.source?.text) parts.push(String(row.source.text));
  return parts.join(" ");
}

function checkClaimAgainstRow(claim: ClaimNode, row: EditionRow, faults: VerificationFault[]) {
  const quoteText = row.source?.text ? String(row.source.text) : "";
  const blob = rowTextBlob(row);

  if (claim.value && !numberInText(quoteText || blob, claim.value) && !numberInText(blob, claim.value)) {
    faults.push({
      check: "number_quote_match",
      code: "number_not_in_corpus_record",
      severity: "error",
      claimId: claim.id,
      details: { value: claim.value, resultId: row.id ?? null, pmid: claim.source.pmid ?? null },
    });
  }

  if (claim.endpoint && row.endpoint && !endpointsCompatible(claim.endpoint, String(row.endpoint))) {
    faults.push({
      check: "number_quote_match",
      code: "endpoint_mismatch",
      severity: "error",
      claimId: claim.id,
      details: { claimedEndpoint: claim.endpoint, recordedEndpoint: String(row.endpoint), resultId: row.id ?? null },
    });
  }

  if (claim.arm) {
    const armsHay = recordArmsText(row).toLowerCase();
    if (armsHay.trim()) {
      const armTokens = [...normalizeTokens(claim.arm)].filter((t) => t.length >= 3 && !["arm", "group", "the", "with", "plus", "and"].includes(t));
      if (armTokens.length > 0 && !armTokens.some((t) => armsHay.includes(t))) {
        faults.push({
          check: "number_quote_match",
          code: "arm_mismatch",
          severity: "error",
          claimId: claim.id,
          details: { claimedArm: claim.arm, resultId: row.id ?? null },
        });
      }
    }
  }

  if (claim.population) {
    const recSubgroup = typeof row.subgroup === "string" ? row.subgroup : row.subgroup?.definition ? String(row.subgroup.definition) : "";
    const recPop = [row.population, recSubgroup].filter(Boolean).join(" ");
    if (recPop.trim()) {
      // Catch claiming overall/ITT when the record is actually a restricted subgroup
      if (OVERALL_POP_RE.test(claim.population) && recSubgroup && !OVERALL_POP_RE.test(recSubgroup)) {
        faults.push({
          check: "number_quote_match",
          code: "population_mismatch",
          severity: "error",
          claimId: claim.id,
          details: { claimedPopulation: claim.population, recordedSubgroup: recSubgroup, resultId: row.id ?? null },
        });
      } else if (!OVERALL_POP_RE.test(claim.population)) {
        const popTokens = [...normalizeTokens(claim.population)].filter(
          (t) => t.length >= 3 && !["patients", "population", "subgroup", "cohort", "with", "the", "and", "for"].includes(t),
        );
        const recLower = `${recPop} ${quoteText}`.toLowerCase();
        if (popTokens.length > 0 && !popTokens.some((t) => recLower.includes(t))) {
          faults.push({
            check: "number_quote_match",
            code: "population_mismatch",
            severity: "error",
            claimId: claim.id,
            details: { claimedPopulation: claim.population, recordedPopulation: recPop.slice(0, 200), resultId: row.id ?? null },
          });
        }
      }
    }
  }

  if (claim.timepoint) {
    const claimedMo = extractTimepointMonths(claim.timepoint);
    const recExplicit = extractTimepointMonths(
      [row.timepoint, row.landmark, typeof row.followUp === "string" ? row.followUp : ""].filter(Boolean).join(" "),
    );
    const recAny = recExplicit ?? extractTimepointMonths(recordTimepointText(row));
    if (claimedMo !== null && recAny !== null && Math.abs(claimedMo - recAny) > 0.5) {
      faults.push({
        check: "number_quote_match",
        code: "timepoint_mismatch",
        severity: "error",
        claimId: claim.id,
        details: { claimedTimepoint: claim.timepoint, claimedMonths: claimedMo, recordedMonths: recAny, resultId: row.id ?? null },
      });
    }
  }
}

// ---------- Main 7-Check Verifier ----------

export function verifyArgumentGraph(
  store: EditionStore,
  graph: ArgumentGraphInput,
  input: Omit<VerifyGraphInput, "graph"> = {},
): VerificationResult {
  const evaluation = evaluateArgumentGraph(graph);
  const faults: VerificationFault[] = [];

  const claimMap = new Map(graph.claims.map((c) => [c.id, c]));
  const defeaters = graph.defeaters ?? [];
  const supersededSet = new Set(evaluation.supersededClaimIds);

  // =========================================================================
  // CHECK 1: number_quote_match
  // Every number appears in the cited quote, with matching arm, endpoint,
  // population and time point where the record holds them.
  // =========================================================================
  for (const claim of graph.claims) {
    if (claim.value) {
      if (claim.quote) {
        if (!numberInText(claim.quote, claim.value)) {
          faults.push({
            check: "number_quote_match",
            code: "number_not_in_quote",
            severity: "error",
            claimId: claim.id,
            details: { value: claim.value },
          });
        }
        // Check explicit timepoint contradiction inside the cited quote itself
        if (claim.timepoint) {
          const claimedMo = extractTimepointMonths(claim.timepoint);
          const quoteMo = extractTimepointMonths(claim.quote);
          if (claimedMo !== null && quoteMo !== null && Math.abs(claimedMo - quoteMo) > 0.5) {
            faults.push({
              check: "number_quote_match",
              code: "timepoint_mismatch",
              severity: "error",
              claimId: claim.id,
              details: { claimedTimepoint: claim.timepoint, claimedMonths: claimedMo, quoteMonths: quoteMo },
            });
          }
        }
      } else if (!claim.source.resultId && !claim.source.pmid) {
        faults.push({
          check: "number_quote_match",
          code: "missing_quote_for_number",
          severity: "error",
          claimId: claim.id,
          details: { value: claim.value },
        });
      }
    }

    // Cross-check against local corpus record when resultId or pmid is present in edition
    if (claim.source.resultId) {
      const indexed = store.getPaperResultById(claim.source.resultId);
      if (indexed) {
        checkClaimAgainstRow(claim, indexed.row, faults);
      } else if (claim.value && !claim.quote) {
        faults.push({
          check: "number_quote_match",
          code: "number_not_in_quote",
          severity: "error",
          claimId: claim.id,
          details: { value: claim.value, resultId: claim.source.resultId, reason: "result_id_not_in_edition_and_no_quote" },
        });
      }
    } else if (claim.source.pmid && claim.value) {
      const rows = store.getPaperResultsForPmid(claim.source.pmid);
      if (rows.length > 0) {
        const matchingRows = rows.filter((r) => numberInText(rowTextBlob(r), claim.value!));
        if (matchingRows.length === 0 && !claim.quote) {
          faults.push({
            check: "number_quote_match",
            code: "number_not_in_corpus_record",
            severity: "error",
            claimId: claim.id,
            details: { value: claim.value, pmid: claim.source.pmid },
          });
        } else if (matchingRows.length === 1) {
          checkClaimAgainstRow(claim, matchingRows[0], faults);
        } else if (matchingRows.length > 1) {
          // If multiple rows match the number, require at least one to match endpoint/timepoint
          if (claim.endpoint && matchingRows.every((r) => r.endpoint && !endpointsCompatible(claim.endpoint!, String(r.endpoint)))) {
            faults.push({
              check: "number_quote_match",
              code: "endpoint_mismatch",
              severity: "error",
              claimId: claim.id,
              details: {
                claimedEndpoint: claim.endpoint,
                recordedEndpoints: matchingRows.map((r) => String(r.endpoint)).slice(0, 5),
                pmid: claim.source.pmid,
              },
            });
          }
          if (claim.timepoint) {
            const claimedMo = extractTimepointMonths(claim.timepoint);
            if (claimedMo !== null) {
              const recMonths = matchingRows.map((r) => extractTimepointMonths(recordTimepointText(r))).filter((m): m is number => m !== null);
              if (recMonths.length > 0 && recMonths.every((m) => Math.abs(m - claimedMo) > 0.5)) {
                faults.push({
                  check: "number_quote_match",
                  code: "timepoint_mismatch",
                  severity: "error",
                  claimId: claim.id,
                  details: { claimedTimepoint: claim.timepoint, claimedMonths: claimedMo, recordedMonths: recMonths, pmid: claim.source.pmid },
                });
              }
            }
          }
        }
      }
    }
  }

  // =========================================================================
  // CHECK 2: supersession
  // No cited result has been superseded for the same estimand.
  // =========================================================================
  for (const issue of evaluation.structuralIssues) {
    if (issue.code === "supersession_cycle") {
      faults.push({
        check: "supersession",
        code: "supersession_cycle",
        severity: "error",
        details: issue.details,
      });
    }
  }

  // Build set of active supporting claim IDs across non-not_recommended options
  const activeCitedClaimIds = new Set<string>();
  for (const opt of graph.options) {
    if (opt.declaredVerdict === "not_recommended") continue;
    for (const cid of opt.supportingClaimIds) {
      activeCitedClaimIds.add(cid);
    }
  }

  // Check graph-level supersessions: an option should not actively rely on a superseded claim
  for (const opt of graph.options) {
    if (opt.declaredVerdict === "not_recommended") continue;
    for (const cid of opt.supportingClaimIds) {
      if (supersededSet.has(cid)) {
        const supEdge = (graph.supersessions ?? []).find((s) => s.olderClaimId === cid);
        const hasNewerInOption = supEdge ? opt.supportingClaimIds.includes(supEdge.newerClaimId) : false;
        if (!hasNewerInOption) {
          faults.push({
            check: "supersession",
            code: "superseded_claim_used_as_support",
            severity: "error",
            optionId: opt.id,
            claimId: cid,
            details: { newerClaimId: supEdge?.newerClaimId ?? null },
          });
        }
      }
    }
  }

  // Check corpus-level supersessions in paper-results.json
  const graphCitedResultIds = new Set(graph.claims.map((c) => c.source.resultId).filter((x): x is string => Boolean(x)));
  const graphCitedPmids = new Set(graph.claims.map((c) => c.source.pmid).filter((x): x is string => Boolean(x)));

  for (const claim of graph.claims) {
    if (supersededSet.has(claim.id)) continue; // already superseded in the graph
    if (!activeCitedClaimIds.has(claim.id) && graph.options.length > 0) continue;

    // Direct resultId supersession lookup
    if (claim.source.resultId) {
      const links = store.getSupersessionForResult(claim.source.resultId);
      for (const link of links) {
        const newerAlreadyPresent =
          graphCitedResultIds.has(link.newerResultId) ||
          (link.newerPmid ? graphCitedPmids.has(link.newerPmid) : false);
        if (!newerAlreadyPresent) {
          faults.push({
            check: "supersession",
            code: "superseded_corpus_result_cited",
            severity: "error",
            claimId: claim.id,
            details: {
              olderResultId: link.olderResultId,
              newerResultId: link.newerResultId,
              newerPmid: link.newerPmid ?? null,
              newerYear: link.newerYear ?? null,
              endpoint: link.newerEndpoint ?? link.olderEndpoint ?? null,
            },
          });
        }
      }
    } else if (claim.source.pmid) {
      // Check if a matched row for this pmid+value/endpoint is superseded for the same estimand
      const rows = store.getPaperResultsForPmid(claim.source.pmid);
      for (const r of rows) {
        if (!r.id) continue;
        const links = store.getSupersessionForResult(String(r.id));
        if (!links.length) continue;
        const valueMatches = claim.value ? numberInText(rowTextBlob(r), claim.value) : false;
        const endpointMatches = claim.endpoint && r.endpoint ? endpointsCompatible(claim.endpoint, String(r.endpoint)) : false;
        if (!valueMatches && !endpointMatches) continue;
        for (const link of links) {
          const sameEstimand =
            !link.olderEndpoint ||
            !link.newerEndpoint ||
            endpointsCompatible(link.olderEndpoint, link.newerEndpoint);
          if (!sameEstimand) continue;
          const newerAlreadyPresent =
            graphCitedResultIds.has(link.newerResultId) ||
            (link.newerPmid ? graphCitedPmids.has(link.newerPmid) : false);
          if (!newerAlreadyPresent) {
            faults.push({
              check: "supersession",
              code: "superseded_corpus_result_cited",
              severity: "error",
              claimId: claim.id,
              details: {
                olderResultId: link.olderResultId,
                olderPmid: claim.source.pmid,
                newerResultId: link.newerResultId,
                newerPmid: link.newerPmid ?? null,
                newerYear: link.newerYear ?? null,
                endpoint: link.newerEndpoint ?? link.olderEndpoint ?? null,
              },
            });
          }
        }
      }
    }
  }

  // =========================================================================
  // CHECK 3: graph_defeaters_carried
  // Every graph defeater on a cited claim is listed, and any that stands is
  // carried into the conclusion.
  // =========================================================================
  const listedCorpusDefeaterIds = new Set(
    defeaters.flatMap((d) => [d.id, ...(d.corpusDefeaterId ? [d.corpusDefeaterId] : [])]),
  );

  const checkMissingCorpusDefeaters = (claim: ClaimNode, corpusDefs: CorpusDefeaterRecord[]) => {
    for (const cd of corpusDefs) {
      if (cd.status === "resolved") continue;
      if (!listedCorpusDefeaterIds.has(cd.id)) {
        faults.push({
          check: "graph_defeaters_carried",
          code: "unlisted_corpus_defeater",
          severity: "error",
          claimId: claim.id,
          defeaterId: cd.id,
          details: {
            corpusClaimId: cd.target.claim ?? null,
            corpusResultId: cd.target.result ?? null,
            defeaterKind: cd.kind,
            defeaterStatus: cd.status,
          },
        });
      }
    }
  };

  for (const claim of graph.claims) {
    if (claim.corpusClaimId) {
      checkMissingCorpusDefeaters(claim, store.getCorpusDefeatersForClaim(claim.corpusClaimId));
    }
    if (claim.source.resultId) {
      checkMissingCorpusDefeaters(claim, store.getCorpusDefeatersForResult(claim.source.resultId));
    }
  }

  // Check defeater status justifications (answered needs counter-defeater or basis; not_applicable needs reason)
  for (const d of defeaters) {
    if (d.status === "not_applicable" && !d.statusReason?.trim()) {
      faults.push({
        check: "graph_defeaters_carried",
        code: "defeater_not_applicable_without_reason",
        severity: "error",
        defeaterId: d.id,
        details: { targetId: d.targetId },
      });
    }
  }

  // Standing defeaters MUST be carried into the option conclusion
  for (const opt of graph.options) {
    const evalOpt = evaluation.options[opt.id];
    if (!evalOpt) continue;

    // Rebutting defeater stands -> option is defeated -> cannot be recommended or recommended_with_caveats
    if (
      evalOpt.standing === "defeated" &&
      (opt.declaredVerdict === "recommended" || opt.declaredVerdict === "recommended_with_caveats")
    ) {
      faults.push({
        check: "graph_defeaters_carried",
        code: "standing_rebutting_defeater_ignored",
        severity: "error",
        optionId: opt.id,
        details: {
          declaredVerdict: opt.declaredVerdict,
          computedStanding: evalOpt.standing,
          activeRebuttingDefeaterIds: evalOpt.activeRebuttingDefeaterIds,
        },
      });
    }

    // Undercutting defeater stands -> cannot be unqualified "recommended"
    if (evalOpt.activeUndercuttingDefeaterIds.length > 0 && opt.declaredVerdict === "recommended") {
      faults.push({
        check: "graph_defeaters_carried",
        code: "standing_undercutting_defeater_not_carried",
        severity: "error",
        optionId: opt.id,
        details: {
          declaredVerdict: opt.declaredVerdict,
          activeUndercuttingDefeaterIds: evalOpt.activeUndercuttingDefeaterIds,
        },
      });
    }

    // If option explicitly specifies acknowledgedDefeaterIds, every standing explicit defeater on it/its claims must be included
    if (opt.acknowledgedDefeaterIds) {
      const ack = new Set(opt.acknowledgedDefeaterIds);
      const standingExplicit = [...evalOpt.activeRebuttingDefeaterIds, ...evalOpt.activeUndercuttingDefeaterIds].filter(
        (id) => !id.startsWith("__"),
      );
      for (const did of standingExplicit) {
        if (!ack.has(did)) {
          faults.push({
            check: "graph_defeaters_carried",
            code: "standing_defeater_unacknowledged",
            severity: "error",
            optionId: opt.id,
            defeaterId: did,
            details: { declaredVerdict: opt.declaredVerdict },
          });
        }
      }
    }
  }

  // =========================================================================
  // CHECK 4: chained_defeaters
  // Defeaters of defeaters are followed to the end.
  // =========================================================================
  for (const issue of evaluation.structuralIssues) {
    if (issue.code === "unresolved_defeater_cycle") {
      faults.push({
        check: "chained_defeaters",
        code: "unresolved_defeater_cycle",
        severity: "error",
        defeaterId: issue.nodeId,
        details: issue.details,
      });
    } else if (issue.code === "dangling_reference" && issue.details.field === "defeaters.targetId") {
      faults.push({
        check: "chained_defeaters",
        code: "dangling_defeater_target",
        severity: "error",
        defeaterId: issue.nodeId,
        details: issue.details,
      });
    }
  }

  // Verify declared defeater status ("stands" vs "answered") matches the grounded fixed point
  for (const d of defeaters) {
    const computed = evaluation.defeaterStandings[d.id];
    if (d.status === "answered" && computed === "IN") {
      faults.push({
        check: "chained_defeaters",
        code: "defeater_declared_answered_but_stands",
        severity: "error",
        defeaterId: d.id,
        details: {
          declaredStatus: d.status,
          computedStanding: computed,
          targetId: d.targetId,
        },
      });
    } else if (d.status === "stands" && computed === "OUT") {
      faults.push({
        check: "chained_defeaters",
        code: "defeater_declared_stands_but_defeated",
        severity: "error",
        defeaterId: d.id,
        details: {
          declaredStatus: d.status,
          computedStanding: computed,
          targetId: d.targetId,
        },
      });
    }
  }

  // =========================================================================
  // CHECK 5: ordered_safety_gates
  // Gates that interact are resolved in order (a failed first step blocks later ones).
  // =========================================================================
  for (const issue of evaluation.structuralIssues) {
    if (issue.code === "gate_order_violation") {
      faults.push({
        check: "ordered_safety_gates",
        code: "gate_order_violation",
        severity: "error",
        gateId: issue.nodeId,
        optionId: typeof issue.details.optionId === "string" ? issue.details.optionId : undefined,
        details: issue.details,
      });
    } else if (issue.code === "gate_dependency_cycle") {
      faults.push({
        check: "ordered_safety_gates",
        code: "gate_dependency_cycle",
        severity: "error",
        details: issue.details,
      });
    } else if (issue.code === "gate_unsatisfied_citation") {
      faults.push({
        check: "ordered_safety_gates",
        code: "gate_unsatisfied_citation",
        severity: "error",
        gateId: issue.nodeId,
        details: issue.details,
      });
    }
  }

  // Blocking gate on an option forbids recommending it before the gate clears
  for (const opt of graph.options) {
    const evalOpt = evaluation.options[opt.id];
    if (!evalOpt) continue;
    if (
      evalOpt.blockingGateIds.length > 0 &&
      (opt.declaredVerdict === "recommended" || opt.declaredVerdict === "recommended_with_caveats")
    ) {
      faults.push({
        check: "ordered_safety_gates",
        code: "blocking_safety_gate_unresolved",
        severity: "error",
        optionId: opt.id,
        details: {
          declaredVerdict: opt.declaredVerdict,
          blockingGateIds: evalOpt.blockingGateIds,
        },
      });
    }
  }

  // Optional corpus safety gate cross-check when patient_factors are supplied
  if (input.patient_factors?.length) {
    const regimenDrugs = input.regimen?.length
      ? expandRegimen(input.regimen).drugs
      : expandRegimen(graph.options.flatMap((o) => o.drugs)).drugs;
    const { checks } = safetyFor(regimenDrugs, input.patient_factors);
    const graphGates = graph.safetyGates ?? [];
    for (const c of checks) {
      const gateId = String(c.row.gate);
      const gateDrugs: string[] = c.row.drugs ?? [];
      const coveredInGraph = graphGates.some(
        (g) =>
          g.id.toLowerCase().includes(gateId.toLowerCase()) ||
          gateId.toLowerCase().includes(g.id.toLowerCase()) ||
          gateDrugs.some((d) => g.drug.toLowerCase().includes(d.toLowerCase())),
      );
      if (!coveredInGraph) {
        faults.push({
          check: "ordered_safety_gates",
          code: "missing_triggered_safety_gate",
          severity: "error",
          gateId,
          details: { drugs: gateDrugs, phase: c.row.phase },
        });
      }
    }
  }

  // =========================================================================
  // CHECK 6: pivot_unknowns
  // Each unknown names the result that would change the preferred option, or says none would.
  // =========================================================================
  const pivots = graph.pivots ?? [];
  const pivotByChartFact = new Map<string, typeof pivots[number]>();
  for (const pv of pivots) {
    if (pv.chartFactId) pivotByChartFact.set(pv.chartFactId, pv);
  }

  for (const cf of graph.chartFacts) {
    if (cf.category === "pending_test" || cf.category === "failed_test" || cf.category === "unknown") {
      if (evaluation.overriddenChartFactIds.includes(cf.id)) continue;
      const linked = pivotByChartFact.get(cf.id);
      if (!linked && !cf.nonPivotalReason?.trim()) {
        faults.push({
          check: "pivot_unknowns",
          code: "unlinked_unknown_chart_fact",
          severity: "error",
          nodeId: cf.id,
          details: { category: cf.category, text: cf.text },
        });
      }
    }
  }

  for (const pv of pivots) {
    if (pv.changesPreferredOption === false) {
      if (!pv.nonPivotalReason?.trim()) {
        faults.push({
          check: "pivot_unknowns",
          code: "non_pivotal_unknown_missing_reason",
          severity: "error",
          pivotId: pv.id,
          details: { unknownFact: pv.unknownFact },
        });
      }
      continue;
    }

    const pos = pv.ifPositive?.trim() ?? "";
    const neg = pv.ifNegative?.trim() ?? "";
    if (!pos || !neg) {
      faults.push({
        check: "pivot_unknowns",
        code: "incomplete_pivot_branches",
        severity: "error",
        pivotId: pv.id,
        details: { unknownFact: pv.unknownFact, hasIfPositive: Boolean(pos), hasIfNegative: Boolean(neg) },
      });
    } else if (pos.toLowerCase() === neg.toLowerCase()) {
      faults.push({
        check: "pivot_unknowns",
        code: "identical_pivot_branches",
        severity: "error",
        pivotId: pv.id,
        details: { unknownFact: pv.unknownFact },
      });
    }

    if (pv.affectedOptionIds.length === 0) {
      faults.push({
        check: "pivot_unknowns",
        code: "pivot_missing_affected_options",
        severity: "error",
        pivotId: pv.id,
        details: { unknownFact: pv.unknownFact },
      });
    }

    if (pv.blocksImmediateStart) {
      for (const optId of pv.affectedOptionIds) {
        const opt = graph.options.find((o) => o.id === optId);
        if (opt && (opt.declaredVerdict === "recommended" || opt.declaredVerdict === "recommended_with_caveats")) {
          faults.push({
            check: "pivot_unknowns",
            code: "blocking_pivot_ignored_in_verdict",
            severity: "error",
            pivotId: pv.id,
            optionId: optId,
            details: { declaredVerdict: opt.declaredVerdict, unknownFact: pv.unknownFact },
          });
        }
      }
    }
  }

  // =========================================================================
  // CHECK 7: weakest_premise_strength
  // The conclusion is no stronger than its weakest needed premise.
  // =========================================================================
  for (const issue of evaluation.structuralIssues) {
    if (issue.code === "premise_cycle") {
      faults.push({
        check: "weakest_premise_strength",
        code: "premise_cycle",
        severity: "error",
        details: issue.details,
      });
    }
  }

  // Claim-level check: a claim with premises cannot declare a strength stronger than its weakest premise
  for (const claim of graph.claims) {
    if (!claim.premises?.length || !claim.strength) continue;
    let weakestPremiseRank = STRENGTH_RANK.strong;
    let weakestPremiseId: string | undefined;
    for (const pid of claim.premises) {
      const pStrength = evaluation.claimEffectiveStrengths[pid] ?? "insufficient";
      const pRank = STRENGTH_RANK[pStrength];
      if (pRank < weakestPremiseRank) {
        weakestPremiseRank = pRank;
        weakestPremiseId = pid;
      }
    }
    if (STRENGTH_RANK[claim.strength] > weakestPremiseRank) {
      faults.push({
        check: "weakest_premise_strength",
        code: "claim_exceeds_weakest_premise",
        severity: "error",
        claimId: claim.id,
        details: {
          declaredStrength: claim.strength,
          weakestPremiseId: weakestPremiseId ?? null,
          weakestPremiseStrength: weakestPremiseId ? evaluation.claimEffectiveStrengths[weakestPremiseId] : "insufficient",
        },
      });
    }
  }

  // Option-level check: conclusion strength cannot exceed weakest needed premise strength
  for (const opt of graph.options) {
    if (opt.declaredVerdict === "not_recommended") continue;
    const evalOpt = evaluation.options[opt.id];
    if (!evalOpt) continue;

    const conclusionRank = STRENGTH_RANK[evalOpt.effectiveConclusionStrength];
    const premiseRank = STRENGTH_RANK[evalOpt.weakestPremiseStrength];
    if (conclusionRank > premiseRank) {
      faults.push({
        check: "weakest_premise_strength",
        code: "conclusion_exceeds_weakest_premise",
        severity: "error",
        optionId: opt.id,
        details: {
          declaredVerdict: opt.declaredVerdict,
          conclusionStrength: evalOpt.effectiveConclusionStrength,
          weakestPremiseStrength: evalOpt.weakestPremiseStrength,
          neededClaimIds: opt.neededClaimIds ?? opt.supportingClaimIds,
          claimEffectiveStrengths: Object.fromEntries(
            (opt.neededClaimIds ?? opt.supportingClaimIds)
              .filter((cid) => claimMap.has(cid))
              .map((cid) => [cid, evaluation.claimEffectiveStrengths[cid]]),
          ),
        },
      });
    }
  }

  // Summarize per-check status
  const checkNames: FormalCheckName[] = [
    "number_quote_match",
    "supersession",
    "graph_defeaters_carried",
    "chained_defeaters",
    "ordered_safety_gates",
    "pivot_unknowns",
    "weakest_premise_strength",
  ];
  const checks = Object.fromEntries(
    checkNames.map((name) => {
      const count = faults.filter((f) => f.check === name).length;
      return [name, { passed: count === 0, faultCount: count }];
    }),
  ) as Record<FormalCheckName, { passed: boolean; faultCount: number }>;

  return {
    status: faults.length === 0 ? "verified" : "faults_found",
    faultCount: faults.length,
    checks,
    faults,
    evaluation,
  };
}
