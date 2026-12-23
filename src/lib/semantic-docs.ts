/**
 * Server-side document builder for the concept search index (see semantic.ts). Imports the corpus,
 * so this file is only used by scripts, tests and server components, never by client components.
 */
import { graph } from "./graph";
import { KIND_META } from "./kinds";
import { EVIDENCE_PAPER_TAG, isEvidencePaperEntity } from "./evidence-papers";
import { recordWeight } from "./search-rank";
import { type Entity } from "./schema";
import type { SemanticDoc } from "./semantic";
import { scopedEvidencePassages } from "./scoped-evidence-text";

const rep = (s: string, n: number) => Array(n).fill(s).join(" ");

/** Kind-specific fields worth indexing, as plain text. */
function legacyFieldText(e: Entity): string {
  switch (e.kind) {
    case "cancer": return [e.group, e.burden ?? "", ...e.subtypes, ...e.biomarkers, ...e.standardOfCare.map((s) => `${s.setting} ${s.approach}`), ...e.stateOfArt, ...e.openProblems, e.prognosis?.text ?? ""].join(" ");
    case "technology": return [e.principle, e.generation ?? "", ...e.strengths, ...e.limitations].join(" ");
    case "target": return [e.symbol ?? "", e.biology, e.targetClass, ...e.whereFound].join(" ");
    case "drug": return [e.brand ?? "", e.code ?? "", e.modality, e.conjugateComposition ? "" : e.payload ?? "", e.linker ?? "", e.mechanism, ...e.approvals.map((a) => `${a.region} ${a.indication}`), ...e.toxicity.map((t) => t.event)].join(" ");
    case "company": return [e.hq, e.companyType].join(" ");
    case "institution": return [e.city, e.institutionType, e.university ?? "", ...e.programs].join(" ");
    case "pathway": return [e.analogy, ...e.interventions, ...e.nodes.map((n) => n.label)].join(" ");
    case "term": return e.category;
    case "trial": return [e.nct ?? "", `phase ${e.phase}`, e.setting, e.sponsor ?? "", e.result ?? "", ...e.outcomes.map((o) => o.endpoint)].join(" ");
    case "pairing": return [e.rationale, e.evidence, e.pairingType].join(" ");
    case "roadmap": return e.steps.map((s) => `${s.title} ${s.description}`).join(" ");
    case "idea": return [e.hypothesis, e.rationale, e.test, e.maturity, e.actor ?? ""].join(" ");
    case "paper": return [e.journal, e.authors, e.paperType, ...e.findings, e.whatItMeans, ...e.caveats].join(" ");
    case "journal": return [e.publisher, e.scope, e.society ?? ""].join(" ");
    case "protocol": return [e.domain, e.population, e.trigger ?? "", ...e.steps.map((s) => s.action), e.bestInClass.statement].join(" ");
    case "biomarker": return [e.measurement, e.scoringRule.text, ...e.thresholds.map((t) => t.value), e.forPatient].join(" ");
    case "bottleneck": return [e.stage, e.severity, ...e.causes, ...e.currentEfforts, e.successLooksLike ?? ""].join(" ");
    case "collection": return [e.holds, e.maintainer ?? ""].join(" ");
    case "person": return [e.role, ...e.specialisms].join(" ");
    default: return "";
  }
}

export function fieldText(e: Entity): string {
  return [legacyFieldText(e), ...scopedEvidencePassages(e).map(p => p.text)].join(" ");
}

/** One weighted text per entity: name and aliases count most, then tags, TL;DR, fields, summary, neighbour names. */
export function semanticText(e: Entity, neighbourNames: string[]): string {
  return [
    rep(e.name, 3), rep(e.aka.join(" "), 2), rep(e.tags.join(" "), 2), KIND_META[e.kind].label,
    rep(e.tldr, 2), fieldText(e), e.summary, e.simple ?? "", neighbourNames.join(" "),
  ].join("\n");
}

export function semanticDocs(): SemanticDoc[] {
  const g = graph();
  return g.entities.map((e) => {
    const names: string[] = [];
    for (const [k, list] of g.neighbours(e.id)) if (k !== "section") for (const n of list) names.push(n.name);
    // Provenance weight shared with Ask's word search (search-rank.ts recordWeight): registry-ingested records 0.6;
    // biomarker readouts, generated gene pages and wave 4 subtypes 0.7 (measured 23 to 25 Sept 2026 against the Ask
    // OnCo extractive floor; wave 4 arriving at weight 1 took recall 0.416 to 0.403).
    const weight = recordWeight(e.kind, isEvidencePaperEntity(e) ? [...e.tags, EVIDENCE_PAPER_TAG] : e.tags);
    return { id: e.id, kind: e.kind, text: semanticText(e, names), ...(weight !== 1 ? { weight } : {}) };
  });
}
