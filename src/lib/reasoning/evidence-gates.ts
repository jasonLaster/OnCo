import { convexEdition, type Edition } from "../convex-edition";
import type { PaperResult } from "../paper-result";
import type { ClaimInput } from "./argument-schema";

type Proportion = Extract<PaperResult, { kind: "observed-proportion" }>;
type Group = Proportion["groups"][number];

// Only screen crude proportions. A quotation can discuss other estimands alongside
// the counts, so use the labels of this estimate, not the entire source paragraph.
const estimated = /\b(?:KM|Kaplan[\s–—-]+Meier|competing[ -]risks?|weighted|adjusted|model[ -]based|exposure[ -](?:adjusted|rate)|(?:person|patient)[ -](?:years?|months?|time))\b/i;
const rate = (g: Group) => 100 * g.numerator / g.denominator;

function documentedConflict(row: Proportion, group: Group) {
  if (group.percent === undefined || !row.sourceConflict) return false;
  const { note, text } = row.sourceConflict;
  const peers = row.groups.filter(g => g !== group);
  // A publication may print two different counts for the same percentage.
  // Require the adjudication to identify the retained fraction uniquely and
  // the conflicting cell to give a different count matching that percentage.
  const fraction = new RegExp(`\\b${group.numerator}\\s*(?:/|of)\\s*${group.denominator}\\b`, "i");
  if (fraction.test(note) && !peers.some(g => g.numerator === group.numerator && g.denominator === group.denominator)) {
    for (const cell of text.matchAll(/\b(\d+)\s*\(\s*(\d+(?:\.\d+)?)\s*%?\s*\)/g)) {
      const count = Number(cell[1]);
      const decimals = cell[2].split(".")[1]?.length ?? 0;
      if (count !== group.numerator && Number(cell[2]) === group.percent
        && Number((100 * count / group.denominator).toFixed(decimals)) === group.percent) return true;
    }
  }
  // Unresolved discrepancies are display-only. Match the adjudicated rate
  // and printed percentage together, since two arms can both have zero events.
  if (row.trust !== "quoted") return false;
  const computed = rate(group).toFixed(2);
  const percentages = [...note.matchAll(/\d+(?:\.\d+)?(?=\s*%)/g)].map(m => Number(m[0]));
  return percentages.includes(Number(computed))
    && (!peers.length || percentages.includes(group.percent))
    && (!peers.some(g => rate(g).toFixed(2) === computed && g.percent === group.percent) || note.includes(group.group));
}

export function proportionErrors(row: Proportion): string[] {
  if (row.analysisMethod && ["ipcw", "rpsft", "two-stage"].includes(row.analysisMethod)) return [];
  if (estimated.test(row.endpoint) || estimated.test(row.assessment) || estimated.test(row.endpointDefinition ?? "")) return [];
  return row.groups.flatMap(g => {
    if (g.percent === undefined || estimated.test(g.group)) return [];
    if (Math.abs(rate(g) - g.percent) <= Math.max(1.2, 50 / g.denominator + 0.6) || documentedConflict(row, g)) return [];
    return [`F5.1 ${g.group}: ${g.numerator}/${g.denominator} implies ${rate(g).toFixed(2)}%, printed ${g.percent}%`];
  });
}

export function evidenceErrors({ paperResults, graph }: Pick<Edition, "paperResults" | "graph">): string[] {
  const errors: string[] = [];
  const bases = new Map<string, string | undefined>();
  for (const [pmid, rows] of Object.entries(paperResults)) {
    for (const row of rows) {
      if ("id" in row && row.id) bases.set(row.id, "groupBasis" in row ? row.groupBasis : undefined);
      if (row.kind === "observed-proportion") {
        for (const error of proportionErrors(row)) errors.push(`PMID ${pmid} ${row.id ?? row.endpoint}: ${error}`);
      }
    }
  }
  for (const [slice, data] of graph.slices) {
    for (const claim of (data.claims ?? []) as ClaimInput[]) {
      if (claim.kind !== "effect") continue;
      const support = (claim.evidence ?? []).flatMap(line =>
        line.direction === "supports" && line.result && bases.has(line.result) ? [line.result] : []);
      if (support.length && support.every(id => ["single-group", "observed-outcome"].includes(bases.get(id) ?? ""))) {
        errors.push(`F4.2 ${slice}/${claim.id}: effect supported only by noncomparative results ${support.join(", ")}`);
      }
    }
  }
  return errors;
}

/** Run after merging all pool bundles so support can cross bundle boundaries. */
export function assertEditionEvidence() {
  const edition = convexEdition();
  if (!edition) return;
  const errors = evidenceErrors(edition);
  if (errors.length) throw Error(errors.join("\n"));
}
