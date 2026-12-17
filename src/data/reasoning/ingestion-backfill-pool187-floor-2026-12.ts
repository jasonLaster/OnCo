import type { ClaimInput, Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import type { EntityInput } from "@/lib/schema";
import { paperResults } from "../paper-results";
import { treatedPlatinum } from "./adrenocortical-carcinoma/situations";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { MHSPC } from "./metastatic-prostate/situations";

// SHA-256 of NCBI PMC efetch JATS before parsing.
// PMC6198369 0a21fd597eedec833879bf9d01565cf260662928c2bf40bdb8261662dd146062
// PMC8906451 ea290769461bc128710499f950080d867d6d0a6b3def2ac2c40548e9e2f4242e
// PMC12777741 b21c96570c47f7c988462970c631058cb344a13764a77703c27b323ce18f05d1

// Both articles give the registration in Methods. Neither has a separate
// trial record for this cohort. Keep the identifier with the existing paper.
export function registerPool187Reports(inputs: readonly EntityInput[]) {
  for (const paper of inputs) {
    if (paper.kind !== "paper") continue;
    const id = paper.pmid === "30348224" ? "NCT01772004" : paper.pmid === "38538574" ? "NCT03487666" : undefined;
    if (!id || paper.registrations?.some(r => r.id === id)) continue;
    paper.registrations = [...(paper.registrations ?? []), {
      id, registry: "ClinicalTrials.gov", url: "https://clinicaltrials.gov/study/" + id, statedIn: "methods",
    }];
  }
}

type Design = Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind" | "regimen" | "assay"> & {
  slice: string;
  population: Situation;
};
const adrenal: Design = {
  slice: "adrenocortical-carcinoma", population: treatedPlatinum, intervention: ["avelumab"], comparator: [], comparatorKind: "none",
};
const ligand: Design = { ...adrenal, assay: "Dako PD-L1 IHC 73–10, tumour cells at a 5% cutoff" };
const colon: Design = {
  slice: "colon-adjuvant",
  population: { cancer: "colorectal", primarySite: ["colon"], clinicalStage: ["III"], phase: ["adjuvant-after-primary-surgery"] },
  intervention: ["oxaliplatin"], comparator: [], comparatorKind: "none", regimen: "Adjuvant FOLFOX or CAPOX",
};
const prostate: Design = {
  slice: "metastatic-prostate", population: MHSPC, intervention: ["enzalutamide"],
  comparator: [{ kind: "strategy", id: "enzamet-standard-antiandrogen" }], comparatorKind: "active",
  regimen: "Enzalutamide or a standard antiandrogen with testosterone suppression",
};

const extras: Record<string, SliceAddition> = {};
function additions(name: string): SliceAddition {
  return extras[name] ??= { cohorts: [], bindings: [], claims: [], defeaters: [] };
}
additions(adrenal.slice).cohorts.push({
  id: "p187-avel-pdl1", containedIn: "acc-avelumab", n: 42,
  description: "JAVELIN adrenocortical cohort with evaluable tumour PD-L1 expression.",
});

type Inference = NonNullable<ClaimInput["evidence"]>[number]["inference"];
// Read the registered rows, including the four newly citable Figure 3 estimates.
const rows = new Map<string, { analysis?: string; subgroup?: unknown; timeOrigin?: string }>();
for (const pmid of ["30348224", "34928708", "38547438"]) {
  for (const row of paperResults[pmid]) {
    if ("endpoint" in row && row.id?.startsWith("p187-")) rows.set(row.id, row);
  }
}

function cite(key: string, design: Design, endpoint: Endpoint, inference: Inference, statement: string, limit: string) {
  const result = "p187-" + key;
  const row = rows.get(result);
  if (!row) throw new Error("Missing or repeated Pool 187 result " + result);
  const { slice, population, comparatorKind, ...contrast } = design;
  const extra = additions(slice);
  const single = inference === "single-arm";
  const applicability: Record<string, string> = {};
  if (row.subgroup) applicability.subgroup = limit;
  if (row.analysis === "exploratory" || row.analysis === "post-hoc") applicability.analysis = limit;
  const timeOrigin = row.timeOrigin === "randomization" || row.timeOrigin === "start-of-treatment" ? row.timeOrigin : undefined;
  const id = result + "-claim";
  extra.bindings.push({ result, population, endpoint, comparatorKind, ...contrast });
  extra.claims.push({
    id, statement, situation: population, ...contrast, outcome: { endpoint, timeOrigin },
    kind: single ? "rate" : inference === "prognostic-association" ? "prognosis" : "effect",
    evidence: [{ result, direction: "supports", inference, applicability }],
  });
  extra.defeaters.push({
    id: id + (single ? "-no-control" : "-limit"), kind: "undercutting", target: { claim: id },
    basis: { result }, status: single || design === ligand ? "open" : "residual", statement: limit,
  });
  rows.delete(result);
}

const ageLimit = "Age was not randomised. These unadjusted rates include deaths from other causes and cannot show whether oxaliplatin works differently by age.";
cite("accent-os", colon, "overall-survival", "prognostic-association",
  "Five-year overall survival was 76% in patients aged 70 or older and 83% in younger patients.", ageLimit);
cite("accent-dfs", colon, "disease-free-survival", "prognostic-association",
  "Three-year disease-free survival was 73% in patients aged 70 or older and 76% in younger patients.", ageLimit);

const markerLimit = "The study had no control group. Only patients with evaluable tissue entered this exploratory comparison. It cannot establish that PD-L1 predicts benefit from avelumab.";
cite("avel-response", ligand, "objective-response", "prognostic-association",
  "With a 5% cutoff, response to avelumab was 16.7% in the PD-L1 positive group and 3.3% in the negative group (P = 0.192).", markerLimit);
cite("avel-pfs", ligand, "progression-free-survival", "prognostic-association",
  "The hazard ratio for progression or death in the PD-L1 positive group versus the negative group was 0.66 (95% CI 0.32 to 1.39).", markerLimit);
cite("avel-os", ligand, "overall-survival", "prognostic-association",
  "The hazard ratio for death in the PD-L1 positive group versus the negative group was 0.91 (95% CI 0.33 to 2.49).", markerLimit);
cite("avel-six", adrenal, "progression-free-survival", "single-arm",
  "At 6 months, an estimated 20.9% of patients on avelumab were alive without progression (95% CI 10.6% to 33.5%).",
  "There was no control group. Some patients continued mitotane, so the rate cannot establish the effect of avelumab alone.");

// Overlap note: Pool 111 (p111-enza-*) and Pool 187 (p187-enza-*) both extract ENZAMET HRQL (PMID 34928708, PMC8906451).
// Specifically, p187-enza-week (arm means 70 vs 72 at week 12) and p111-enza-week-12 (modelled difference 1.9 points at week 12)
// derive from the same HRQL Over Time paragraph; both IDs are preserved to avoid breaking existing claim references.
const scores = "The trial was open label. Assessments stopped at progression and required both a baseline and a follow-up questionnaire.";
cite("enza-mean", prostate, "quality-of-life", "randomized-comparison",
  "Mean overall health and quality-of-life scores until progression were 72 with enzalutamide and 73 with a standard antiandrogen.", scores);
cite("enza-week", prostate, "quality-of-life", "randomized-comparison",
  "At week 12, mean overall health and quality-of-life scores were 70 with enzalutamide and 72 with a standard antiandrogen.", scores);
cite("enza-cognitive-score", prostate, "quality-of-life", "randomized-comparison",
  "In ENZAMET, direct mean self-rated cognitive functioning scores until progression in metastatic hormone-sensitive prostate cancer favoured standard antiandrogen control over enzalutamide by 4.0 points (95% CI 2.5 to 5.5, P < 0.001), below the prespecified 10-point threshold for clinically important deterioration.",
  scores + " The direct score difference favoured control even though the 36-month deterioration-free survival composite favoured enzalutamide because progression, stopping treatment and death also counted as events.");

// Figure 3 already holds the arm intervals. Keep the figure's assessment
// window and avoid conflating its tests with those of the mean scores.
const composite = "Progression, stopping treatment and death also counted as events. Delayed progression can outweigh early worsening of symptoms.";
const postHoc = "This analysis was post hoc and did not adjust for multiple comparisons. " + composite;
const cognitiveComposite = postHoc + " Direct mean self-rated cognitive functioning scores until progression favoured control over enzalutamide by 4.0 points (95% CI 2.5 to 5.5, P < 0.001; see p187-enza-cognitive-score-claim).";
cite("enza-physical", prostate, "quality-of-life", "randomized-comparison",
  "At 36 months, 31% on enzalutamide and 22% on control were event-free on the physical functioning composite.", composite);
cite("enza-overall", prostate, "quality-of-life", "randomized-comparison",
  "At 36 months, 31% on enzalutamide and 17% on control were event-free on the overall health and quality-of-life composite.", composite);
cite("enza-cognitive", prostate, "quality-of-life", "randomized-comparison",
  "In ENZAMET, 36-month event-free rates on the cognitive functioning deterioration-free survival composite were 31% (95% CI 27% to 35%) with enzalutamide versus 20% (95% CI 16% to 24%) with a standard antiandrogen in metastatic hormone-sensitive prostate cancer (log-rank P = 0.001), whereas direct mean cognitive functioning scores until progression favoured control.", cognitiveComposite);
cite("enza-fatigue", prostate, "quality-of-life", "randomized-comparison",
  "At 36 months, 24% on enzalutamide and 18% on control were event-free on the fatigue composite. The log-rank test gave P = 0.16.", postHoc);
if (rows.size) throw new Error("Unwired Pool 187 results: " + [...rows.keys()].join(", "));

export function appendPool187(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra = extras[name];
  if (!extra) return;
  Object.assign(slice, {
    cohorts: [...slice.cohorts, ...extra.cohorts],
    bindings: [...slice.bindings, ...extra.bindings],
    claims: [...slice.claims, ...extra.claims],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}
