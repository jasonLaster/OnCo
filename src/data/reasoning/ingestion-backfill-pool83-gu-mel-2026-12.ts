import type { Endpoint, InterventionItem } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { MHSPC, MCRPC, PROSTATE, HIGH_VOLUME, LOW_VOLUME } from "./metastatic-prostate/situations";
import results from "../paper-results-fulltext-pool83-gu-mel-2026-12.json";

// Europe PMC fullTextXML, SHA-256 before parsing.
// PMC11654448 7f0bee643e7e87fdf91b924c003b09eb30c04541043175dfc99c4a4cbb67423f
// PMC13071078 dc6560a3c1005503ae5a3871e949296d6daacca4d7e79f68376cb55b613de34f
// PMC13437160 640390d07d9d2e24bd9d3ce78fd9c04725fd0da00adf164712c624e35756fc76
// PMC12169860 a30ca95dfd1820a512cfa7774d1b304a78b04d74e11fd4dcbd796a82dcd3f2ce

// Keep the existing prostate extraction in place, including its separate figure
// and supplement transcriptions. Only the new XML spans go in the batch above.
// Each lookup checks the old row before adding missing graph metadata.
type Paper = keyof typeof results;
type Legacy = [Paper, number, string, string, Record<string, unknown>, string?];
const legacy: Legacy[] = [
  ["39279580", 0, "relative-effect", "Radiological progression-free survival", {"timeOrigin": "randomization"}, "Darolutamide significantly improved rPFS, "],
  ["39279580", 1, "median-time-to-event", "Radiological progression-free survival", {"id": "p83-ara-median", "cohort": "aranote-primary-rpfs-cohort", "timeOrigin": "randomization"}, "Darolutamide significantly improved rPFS, "],
  ["39279580", 2, "landmark-rate", "Radiological progression-free survival at 24 months", {"id": "p83-ara-landmark", "cohort": "aranote-primary-rpfs-cohort", "timeOrigin": "randomization"}],
  ["39279580", 3, "relative-effect", "Overall survival", {"id": "p83-ara-os", "cohort": "aranote-primary-rpfs-cohort", "timeOrigin": "randomization"}],
  ["39279580", 4, "relative-effect", "Time to subsequent systemic anticancer therapy", {"id": "p83-ara-next", "cohort": "aranote-primary-rpfs-cohort", "timeOrigin": "randomization"}],
  ["39279580", 5, "relative-effect", "Time to metastatic castration-resistant prostate cancer", {"id": "p83-ara-crpc", "cohort": "aranote-primary-rpfs-cohort", "timeOrigin": "randomization"}],
  ["39279580", 6, "median-time-to-event", "Time to metastatic castration-resistant prostate cancer", {"id": "p83-ara-crpc-median", "cohort": "aranote-primary-rpfs-cohort", "timeOrigin": "randomization"}],
  ["39279580", 7, "relative-effect", "Time to PSA progression", {"id": "p83-ara-psa", "cohort": "aranote-primary-rpfs-cohort", "timeOrigin": "randomization"}],
  ["39279580", 8, "median-time-to-event", "Time to PSA progression", {"id": "p83-ara-psa-median", "cohort": "aranote-primary-rpfs-cohort", "timeOrigin": "randomization"}],
  ["39279580", 9, "relative-effect", "Time to pain progression", {"id": "p83-ara-pain", "cohort": "aranote-primary-rpfs-cohort", "timeOrigin": "randomization"}],
  ["39279580", 10, "median-time-to-event", "Time to pain progression", {"id": "p83-ara-pain-median", "cohort": "aranote-primary-rpfs-cohort", "timeOrigin": "randomization"}],
  ["39279580", 11, "landmark-rate", "Overall survival at 24 months", {"id": "p83-ara-os-landmark", "cohort": "aranote-primary-rpfs-cohort", "timeOrigin": "randomization"}],
  ["39279580", 12, "reported-percentage", "PSA below 0.2 ng/mL at any time on treatment", {"id": "p83-ara-psa-low", "cohort": "p83-ara-psa"}],
  ["39279580", 15, "relative-effect", "Radiological progression-free survival", {"id": "p83-ara-high-hr", "cohort": "p83-ara-high", "timeOrigin": "randomization"}, "High volume | 113/315 | 30.2 | 75/157 | 19"],
  ["39279580", 16, "median-time-to-event", "Radiological progression-free survival", {"id": "p83-ara-high-median", "cohort": "p83-ara-high", "timeOrigin": "randomization"}, "High volume | 113/315 | 30.2 | 75/157 | 19"],
  ["39279580", 17, "relative-effect", "Radiological progression-free survival", {"id": "p83-ara-low-hr", "cohort": "p83-ara-low", "timeOrigin": "randomization"}, "Low volume | 15/131 | NR | 19/66 | NR | 0."],
  ["39279580", 18, "median-time-to-event", "Radiological progression-free survival", {"id": "p83-ara-low-median", "cohort": "p83-ara-low", "timeOrigin": "randomization"}, "Low volume | 15/131 | NR | 19/66 | NR | 0."],
  ["41968137", 0, "relative-effect", "Radiographic progression-free survival, investigator", {"timeOrigin": "randomization"}],
  ["41968137", 1, "median-time-to-event", "Radiographic progression-free survival, investigator", {"id": "p83-hc-median", "cohort": "deutenzalutamide-trial-rpfs-cohort", "timeOrigin": "randomization"}],
  ["41968137", 2, "relative-effect", "Radiographic progression-free survival, blinded central review", {"id": "p83-hc-central", "cohort": "deutenzalutamide-trial-rpfs-cohort", "timeOrigin": "randomization"}],
  ["41968137", 3, "landmark-rate", "Radiographic progression-free survival at 12 months", {"id": "p83-hc-landmark", "cohort": "deutenzalutamide-trial-rpfs-cohort", "timeOrigin": "randomization"}],
  ["41968137", 4, "relative-effect", "Overall survival", {"timeOrigin": "not-stated"}],
  ["41968137", 5, "relative-effect", "Overall survival adjusted for subsequent therapy, inverse probability of censoring weighting", {"id": "p83-hc-ipcw", "cohort": "deutenzalutamide-trial-rpfs-cohort", "timeOrigin": "not-stated", "analysisMethod": "ipcw"}],
  ["41968137", 6, "relative-effect", "Overall survival adjusted for subsequent therapy, rank preserving structural failure time model", {"id": "p83-hc-rpsft", "cohort": "deutenzalutamide-trial-rpfs-cohort", "timeOrigin": "not-stated", "analysisMethod": "rpsft"}],
  ["41968137", 7, "observed-proportion", "Switched to another anticancer therapy during the study", {"id": "p83-hc-switched", "cohort": "deutenzalutamide-trial-rpfs-cohort"}],
  ["41968137", 10, "observed-proportion", "PSA fall of 50% or more", {"id": "p83-hc-psa-50", "cohort": "deutenzalutamide-trial-rpfs-cohort"}],
  ["41968137", 11, "observed-proportion", "PSA fall of 90% or more", {"id": "p83-hc-psa-90", "cohort": "deutenzalutamide-trial-rpfs-cohort"}],
  ["41968137", 12, "median-time-to-event", "Time to radiographic progression", {"id": "p83-hc-ttp-median", "cohort": "deutenzalutamide-trial-rpfs-cohort", "timeOrigin": "not-stated"}],
  ["41968137", 13, "relative-effect", "Time to radiographic progression", {"id": "p83-hc-ttp-hr", "cohort": "deutenzalutamide-trial-rpfs-cohort", "timeOrigin": "not-stated"}],
  ["41968137", 14, "median-time-to-event", "Time to PSA progression", {"id": "p83-hc-ttpp-median", "cohort": "deutenzalutamide-trial-rpfs-cohort", "timeOrigin": "not-stated"}],
  ["41968137", 15, "relative-effect", "Time to PSA progression", {"id": "p83-hc-ttpp-hr", "cohort": "deutenzalutamide-trial-rpfs-cohort", "timeOrigin": "not-stated"}],
  ["42225101", 0, "relative-effect", "Disease-free survival", {"timeOrigin": "randomization"}],
  ["42225101", 1, "median-time-to-event", "Disease-free survival", {"id": "p83-can-dfs-median", "cohort": "aglatimagene-rt-dfs-cohort", "timeOrigin": "randomization"}],
  ["42225101", 2, "observed-proportion", "Disease-free survival events", {"id": "p83-can-dfs-events", "cohort": "aglatimagene-rt-dfs-cohort"}],
  ["42225101", 3, "relative-effect", "Prostate cancer-specific disease-free survival", {"id": "p83-can-specific", "cohort": "aglatimagene-rt-dfs-cohort", "timeOrigin": "randomization"}, "For prostate cancer-specific disease-free "],
  ["42225101", 4, "observed-proportion", "PSA nadir of 0.2 ng/mL or less", {"id": "p83-can-psa", "cohort": "aglatimagene-rt-dfs-cohort"}],
  ["42225101", 5, "relative-effect", "Overall survival", {"id": "p83-can-os", "cohort": "aglatimagene-rt-dfs-cohort", "timeOrigin": "randomization"}],
  ["42225101", 6, "observed-proportion", "Negative prostate biopsy at 22 to 26 months", {"id": "p83-can-biopsy", "cohort": "p83-can-biopsy"}],
  ["42225101", 8, "observed-proportion", "Serious adverse events", {"id": "p83-can-serious", "cohort": "aglatimagene-rt-ae-cohort"}],
  ["42225101", 11, "stated-comparison", "Patient-reported quality of life across EPIC-26 domains", {"id": "p83-can-qol", "cohort": "p83-can-qol"}],
  ["42225101", 12, "relative-effect", "Prostate cancer-specific disease-free survival", {"id": "p83-can-intermediate-no-adt-hr", "cohort": "p83-can-intermediate-no-adt", "timeOrigin": "randomization"}, "Intermediate (overall) 86/349 HR = 0·56 95"],
  ["42225101", 13, "relative-effect", "Prostate cancer-specific disease-free survival", {"id": "p83-can-intermediate-adt-hr", "cohort": "p83-can-intermediate-adt", "timeOrigin": "randomization"}, "Intermediate (overall) 32/240 HR = 0·69, 9"],
  ["42225101", 14, "relative-effect", "Prostate cancer-specific disease-free survival", {"id": "p83-can-favourable-no-adt-hr", "cohort": "p83-can-favourable-no-adt", "timeOrigin": "randomization"}, "44/188 HR = 0·49, 95% CI 0·27, 0·90"],
  ["42225101", 15, "relative-effect", "Prostate cancer-specific disease-free survival", {"id": "p83-can-unfavourable-no-adt-hr", "cohort": "p83-can-unfavourable-no-adt", "timeOrigin": "randomization"}, "42/161 HR = 0·66, 95% CI 0·36, 1·23"],
  ["42225101", 16, "relative-effect", "Prostate cancer-specific disease-free survival", {"id": "p83-can-favourable-adt-hr", "cohort": "p83-can-favourable-adt", "timeOrigin": "randomization"}, "3/31 HR = 0·64, 95% CI 0·06, 7·05"],
  ["42225101", 17, "relative-effect", "Prostate cancer-specific disease-free survival", {"id": "p83-can-unfavourable-adt-hr", "cohort": "p83-can-unfavourable-adt", "timeOrigin": "randomization"}, "29/209 HR = 0·68, 95% CI 0·32, 1·42"],
  ["42225101", 18, "relative-effect", "Prostate cancer-specific disease-free survival", {"id": "p83-can-high-adt-hr", "cohort": "p83-can-high-adt", "timeOrigin": "randomization"}, "21/94 HR = 0·69, 95% CI 0·29 – 1·67"],
  ["40334149", 0, "median-time-to-event", "Composite progression-free survival", {"id": "p83-rav-median", "cohort": "ravens-composite-pfs-cohort", "timeOrigin": "randomization"}],
  ["40334149", 1, "relative-effect", "Composite progression-free survival", {"timeOrigin": "randomization"}, "The median PFS was 10.5 months for Ra223 p"],
  ["40334149", 2, "relative-effect", "Metastasis-free survival", {"id": "p83-rav-mfs", "cohort": "ravens-composite-pfs-cohort", "timeOrigin": "randomization"}, "The median PFS was 10.5 months for Ra223 p"],
  ["40334149", 3, "relative-effect", "Androgen-deprivation-therapy-free survival", {"id": "p83-rav-adt", "cohort": "ravens-composite-pfs-cohort", "timeOrigin": "randomization"}],
  ["40334149", 4, "observed-proportion", "Baseline and progression imaging: Conventional", {"id": "p83-rav-scan-4", "cohort": "p83-rav-progressed", "subgroup": {"definition": "Progression during follow-up", "basis": "observed-outcome"}}],
  ["40334149", 5, "observed-proportion", "Baseline and progression imaging: Non–PSMA-PET", {"id": "p83-rav-scan-5", "cohort": "p83-rav-progressed", "subgroup": {"definition": "Progression during follow-up", "basis": "observed-outcome"}}],
  ["40334149", 6, "observed-proportion", "Baseline and progression imaging: PSMA-PET", {"id": "p83-rav-scan-6", "cohort": "p83-rav-progressed", "subgroup": {"definition": "Progression during follow-up", "basis": "observed-outcome"}}],
  ["40334149", 7, "observed-proportion", "Baseline and progression imaging: Conventional only initial → progression on PET", {"id": "p83-rav-scan-7", "cohort": "p83-rav-progressed", "subgroup": {"definition": "Progression during follow-up", "basis": "observed-outcome"}}],
  ["40334149", 8, "observed-proportion", "Baseline and progression imaging: PET initial → progression without PETa", {"id": "p83-rav-scan-8", "cohort": "p83-rav-progressed", "subgroup": {"definition": "Progression during follow-up", "basis": "observed-outcome"}}],
  ["40334149", 9, "observed-proportion", "Baseline and progression imaging: Non–PSMA-PET initial → progression on PSMA-PET", {"id": "p83-rav-scan-9", "cohort": "p83-rav-progressed", "subgroup": {"definition": "Progression during follow-up", "basis": "observed-outcome"}}],
  ["40334149", 10, "observed-proportion", "Baseline and progression imaging: PSMA-PET initial → progression on non–PSMA-PET", {"id": "p83-rav-scan-10", "cohort": "p83-rav-progressed", "subgroup": {"definition": "Progression during follow-up", "basis": "observed-outcome"}}],
  ["40334149", 11, "observed-proportion", "Baseline and progression imaging: No imaging on progression", {"id": "p83-rav-scan-11", "cohort": "p83-rav-progressed", "subgroup": {"definition": "Progression during follow-up", "basis": "observed-outcome"}}],
  ["40334149", 12, "observed-proportion", "Grade 3 treatment-related adverse event", {"id": "p83-rav-severe-related", "cohort": "ravens-composite-pfs-cohort"}],
  ["40334149", 14, "observed-proportion", "Skeletal-related event", {"id": "p83-rav-skeletal", "cohort": "ravens-composite-pfs-cohort"}],
  ["40334149", 26, "relative-effect", "Composite progression-free survival", {"id": "p83-rav-hiri-pfs", "cohort": "p83-rav-dna", "timeOrigin": "randomization", "subgroup": {"definition": "Tissue adequate for variant calling", "basis": "measured-characteristic"}}, "The presence of an HiRi mutation was assoc"],
  ["40334149", 27, "relative-effect", "Metastasis-free survival", {"id": "p83-rav-hiri-mfs", "cohort": "p83-rav-dna", "timeOrigin": "randomization", "subgroup": {"definition": "Tissue adequate for variant calling", "basis": "measured-characteristic"}}, "The presence of an HiRi mutation was assoc"],
  ["40334149", 28, "relative-effect", "Composite progression-free survival", {"id": "p83-rav-hiri-adjusted", "cohort": "p83-rav-dna", "timeOrigin": "randomization", "subgroup": {"definition": "Tissue adequate for variant calling", "basis": "measured-characteristic"}}, "HiRi mutation | 9.24 | 2.41 | 35.40 | .001"],
  ["40334149", 29, "observed-proportion", "Metastatic disease progression", {"id": "p83-rav-hiri-progressed", "cohort": "p83-rav-dna", "subgroup": {"definition": "Tissue adequate for variant calling", "basis": "measured-characteristic"}}],
  ["40334149", 30, "relative-effect", "Composite progression-free survival", {"id": "p83-rav-tcr-pfs", "cohort": "p83-rav-tcr", "timeOrigin": "randomization", "subgroup": {"definition": "T-cell receptor sequencing performed", "basis": "measured-characteristic", "formedAt": "after-randomization"}, "followUp": {"statistic": "median", "unit": "months", "value": 18.7}, "context": {"location": "Results, follow-up in RAVENS overall", "text": "The median follow-up was 18.7 months (range, 6.1-53.1)."}}, "High abundance of UPRs at 3 months was ass"],
  ["40334149", 31, "comparison-test", "Bone progression-free survival", {"id": "p83-rav-bone", "cohort": "ravens-composite-pfs-cohort"}],
];

export function extendPool83(byPmid: Record<string, unknown[]>) {
  for (const [pmid, index, kind, endpoint, metadata, prefix] of legacy) {
    const row = byPmid[pmid][index] as Record<string, unknown>;
    const source = row.source as { text: string };
    if (row.kind !== kind || row.endpoint !== endpoint || (prefix && !source.text.startsWith(prefix)) ||
        Object.keys(metadata).some(key => key in row)) {
      throw new Error(`Check Pool 83 against prostate result ${pmid} at ${index}`);
    }
    byPmid[pmid][index] = { ...row, ...metadata };
  }
  for (const [pmid, rows] of Object.entries(results)) byPmid[pmid].push(...rows);
}

function addition(cohorts: SliceAddition["cohorts"]): SliceAddition {
  return { cohorts, bindings: [], claims: [], defeaters: [] };
}
const metastatic = addition([
  { id: "p83-hc-active", n: 276, containedIn: "deutenzalutamide-trial-rpfs-cohort", description: "Randomly assigned to deutenzalutamide in HC-1119-04." },
  { id: "p83-hc-treated", n: 274, containedIn: "deutenzalutamide-trial-ae-cohort", description: "Deutenzalutamide recipients in Table 3." },
  { id: "p83-ara-high", n: 472, containedIn: "aranote-primary-rpfs-cohort", description: "High-volume disease at baseline in ARANOTE, Table 1." },
  { id: "p83-ara-low", n: 197, containedIn: "aranote-primary-rpfs-cohort", description: "Low-volume disease at baseline in ARANOTE, Table 1." },
  { id: "p83-ara-psa", containedIn: "aranote-primary-rpfs-cohort", description: "ARANOTE patients with baseline PSA at least 0.2 ng/mL." },
  { id: "p83-ara-stopped", n: 363, containedIn: "aranote-primary-rpfs-cohort", description: "ARANOTE participants who stopped study treatment, Table A2." },
  { id: "p83-rav-progressed", n: 49, containedIn: "ravens-composite-pfs-cohort", description: "RAVENS participants with progression, Table A2." },
  { id: "p83-rav-combination", n: 30, containedIn: "ravens-composite-pfs-cohort", description: "RAVENS combination arm after one withdrawal." },
  { id: "p83-rav-sequenced", n: 26, containedIn: "ravens-composite-pfs-cohort", description: "RAVENS participants with prostate tissue sequenced." },
  { id: "p83-rav-dna", n: 23, containedIn: "p83-rav-sequenced", description: "RAVENS participants with adequate sequencing quality for variant calls." },
  { id: "p83-rav-tcr", n: 44, containedIn: "ravens-composite-pfs-cohort", description: "RAVENS participants with T-cell receptor sequencing. The paper does not give each paired sample size." },
  { id: "p83-rav-combined-tcr", containedIn: ["p83-rav-tcr", "p83-rav-combination"], description: "Paired receptor samples after radium and radiation." },
  { id: "p83-rav-sabr-tcr", containedIn: "p83-rav-tcr", description: "Paired receptor samples after radiation alone." },
  { id: "p83-oriole-tcr", containedIn: "oriole-composite-prog-cohort", description: "ORIOLE radiation recipients in the external receptor analysis." },
  { id: "p83-rav-combined-external", overlapsWith: ["p83-rav-combined-tcr", "oriole-composite-prog-cohort", "p83-rav-sabr-external"], description: "RAVENS combination arm and the ORIOLE observation arm in the clonal expansion analysis." },
  { id: "p83-rav-sabr-external", overlapsWith: ["p83-rav-sabr-tcr", "oriole-composite-prog-cohort"], description: "RAVENS radiation arm and the ORIOLE observation arm in the clonal expansion analysis." },
]);
const local = addition([
  { id: "p83-can-active", n: 479, containedIn: "aglatimagene-rt-ae-cohort", description: "Aglatimagene injection recipients." },
  { id: "p83-can-placebo", n: 232, containedIn: "aglatimagene-rt-ae-cohort", description: "Placebo injection recipients." },
  { id: "p83-can-biopsy", n: 307, containedIn: "aglatimagene-rt-ae-cohort", description: "CAN-2409 participants with interpretable biopsies at 22 to 26 months." },
  { id: "p83-can-qol", containedIn: "aglatimagene-rt-dfs-cohort", description: "CAN-2409 participants contributing quality-of-life questionnaires." },
  { id: "p83-can-intermediate-no-adt", n: 349, containedIn: "aglatimagene-rt-dfs-cohort", description: "CAN-2409, no androgen deprivation therapy, intermediate risk overall, supplement S6." },
  { id: "p83-can-intermediate-adt", n: 240, containedIn: "aglatimagene-rt-dfs-cohort", description: "CAN-2409, androgen deprivation therapy, intermediate risk overall, supplement S6." },
  { id: "p83-can-favourable-no-adt", n: 188, containedIn: "p83-can-intermediate-no-adt", description: "CAN-2409, no androgen deprivation therapy, favourable intermediate risk, supplement S6." },
  { id: "p83-can-unfavourable-no-adt", n: 161, containedIn: "p83-can-intermediate-no-adt", description: "CAN-2409, no androgen deprivation therapy, unfavourable intermediate risk, supplement S6." },
  { id: "p83-can-favourable-adt", n: 31, containedIn: "p83-can-intermediate-adt", description: "CAN-2409, androgen deprivation therapy, favourable intermediate risk, supplement S6." },
  { id: "p83-can-unfavourable-adt", n: 209, containedIn: "p83-can-intermediate-adt", description: "CAN-2409, androgen deprivation therapy, unfavourable intermediate risk, supplement S6." },
  { id: "p83-can-high-adt", n: 94, containedIn: "aglatimagene-rt-dfs-cohort", description: "CAN-2409, androgen deprivation therapy, high risk, supplement S6." },
]);

export function appendPool83(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra = name === "metastatic-prostate" ? metastatic : name === "prostate-localised" ? local : undefined;
  if (!extra) return;
  Object.assign(slice, {
    cohorts: [...slice.cohorts, ...extra.cohorts],
    bindings: [...slice.bindings, ...extra.bindings],
    claims: [...slice.claims, ...extra.claims],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}

const strategy = (id: string): InterventionItem => ({ kind: "strategy", id });
const sabr: InterventionItem = { kind: "radiotherapy", id: "ablative-radiation" };
const combined = [strategy("radium-223"), sabr];
const imprecise = "The interval includes no difference.";
type Mode = "rate" | "effect" | "subgroup" | "prognostic" | "single" | "external";
function study(slice: SliceAddition, situation: Situation, intervention: InterventionItem[], comparator: InterventionItem[]) {
  return (id: string, endpoint: Endpoint, statement: string, limit: string, mode: Mode = "rate", notes: string[] = [], unresolved = false) => {
    const single = mode === "single";
    const safety = endpoint === "adverse-event" || endpoint === "treatment-discontinuation";
    const inference = single ? "single-arm" : mode === "effect" ? "randomized-comparison"
      : mode === "subgroup" ? "randomized-subgroup" : mode === "prognostic" ? "prognostic-association"
      : mode === "external" ? "cross-trial" : "rate-description";
    const applicability = Object.fromEntries(notes.map(key => [key, key === "imprecise" ? imprecise : limit]));
    slice.bindings.push({
      result: id, population: situation, intervention, comparator, endpoint,
      comparatorKind: single ? "none" : comparator.length ? "active" : "placebo",
      ...(id.startsWith("p83-rav-scan-") && { regimen: "Imaging received at baseline and progression" }),
      ...(id === "p83-rav-hiri" && { assay: "High-risk mutation panel on prostate tissue", regimen: "Mutation prevalence at sequencing by assigned treatment" }),
      ...(endpoint === "objective-response" && { assay: "T-cell receptor sequencing", regimen: "Immune repertoire response only, without measurement of tumour shrinkage" }),
    });
    slice.claims.push({
      id, situation, intervention, comparator, statement, outcome: { endpoint },
      kind: safety ? "safety" : mode === "prognostic" ? "prognosis" : mode === "effect" || mode === "subgroup" ? "effect" : "rate",
      evidence: [{ result: id, direction: "supports", inference, applicability }],
    });
    slice.defeaters.push({
      id: id + (single ? "-no-control" : "-limit"), target: { claim: id }, basis: { result: id },
      kind: "undercutting", status: single || mode === "external" || unresolved ? "open" : "residual",
      statement: (single ? "The report gives no control estimate for this comparison. " : "") + limit,
    });
  };
}

const ara = study(metastatic, MHSPC, ["darolutamide", strategy("androgen-deprivation")], [strategy("androgen-deprivation")]);
const hc = study(metastatic, MCRPC, [strategy("deutenzalutamide")], []);
const can = study(local, PROSTATE, [strategy("aglatimagene-valacyclovir-radiotherapy")], [strategy("placebo-valacyclovir-radiotherapy")]);
const canActive = study(local, PROSTATE, [strategy("aglatimagene-valacyclovir-radiotherapy")], []);
const canPlacebo = study(local, PROSTATE, [strategy("placebo-valacyclovir-radiotherapy")], []);
const rav = study(metastatic, MHSPC, combined, [sabr]);
const high = study(metastatic, HIGH_VOLUME, ["darolutamide", strategy("androgen-deprivation")], [strategy("androgen-deprivation")]);
const low = study(metastatic, LOW_VOLUME, ["darolutamide", strategy("androgen-deprivation")], [strategy("androgen-deprivation")]);
const hiri = study(metastatic, MHSPC, [strategy("hiri-mutation")], [strategy("no-hiri-mutation")]);
const tcr = study(metastatic, MHSPC, [strategy("high-tcr-diversity")], [strategy("low-tcr-diversity")]);
const combinationArm = study(metastatic, MHSPC, combined, []);
const sabrOnlyArm = study(metastatic, MHSPC, [sabr], []);
const externalRadium = study(metastatic, MHSPC, combined, [strategy("oriole-observation")]);
const externalSabr = study(metastatic, MHSPC, [sabr], [strategy("oriole-observation")]);
const age = study(local, PROSTATE, [strategy("older-participants")], [strategy("younger-participants")]);

const treatedAra = "Safety follows treatment received. Two placebo-assigned patients received darolutamide and the groups differed in exposure time.";
const treatedHc = "The safety table counts treated patients. Reasons for stopping and time on treatment can affect these rates.";
const treatedCan = "Safety includes participants who received an injection. Both groups also received valacyclovir and radiation.";
const treatedRav = "After a withdrawal, the small treated groups allow only a limited comparison. One person could report several events.";
const progression = "The progression endpoint includes death and does not establish longer overall survival.";
const interim = "The survival analysis was interim and its interval includes no difference.";
const subgroup = "Consistency across strata cannot establish equal benefit without a treatment interaction test.";
const secondary = "This secondary outcome alone cannot establish longer life. Other outcomes were examined in the same patients.";
const salvage = "Later treatment depended on disease course and clinical choices. Patients could receive more than one drug.";
const model = "The authors did not prespecify this adjustment for later therapy. The model depends on assumptions and the randomised survival comparison was inconclusive.";
const canLimit = "Both groups received radiation with optional hormone therapy. A disease-free survival event could include a positive biopsy or death from any cause.";
const subset = "These post hoc groups reflect actual hormone therapy use. Small samples and overlapping strata limit comparisons between subgroups.";
const small = "The small open-label study excluded a patient who withdrew before treatment. Imaging practices differed between sites.";
const genetic = "Only participants with usable sequencing contributed. The association cannot identify who benefits from radium.";
const immune = "This exploratory measurement after treatment relies on available samples. It cannot establish a clinical benefit or select patients before treatment.";
const external = "The comparison uses an observation arm from a different study. Differences between trial populations could account for the immune response.";
const imaging = "Only patients with progression contributed. The treating clinician chose the scan, which can affect detection.";

// Existing result rows retain their original citations. Table-level safety
// records are collections without an endpoint or id. The XML batch exposes
// the individual counts as clinical results, preserving the source arm order.

// ARANOTE · PMID 39279580
ara("p83-ara-median", "radiographic-progression-free-survival", "Median radiological progression-free survival was not reached with darolutamide and was 25 months with placebo, both with androgen deprivation.", progression);
ara("p83-ara-landmark", "radiographic-progression-free-survival", "At 24 months, radiological progression-free survival was 70.3% with darolutamide and 52.1% with placebo.", progression);
ara("p83-ara-os", "overall-survival", "The interim hazard ratio for death with darolutamide versus placebo was 0.81.", interim, "effect", ["immature", "imprecise"]);
ara("p83-ara-next", "treatment-received", "The hazard ratio for starting subsequent systemic therapy with darolutamide versus placebo was 0.4.", secondary, "effect");
ara("p83-ara-crpc", "clinical-progression", "The hazard ratio for metastatic castration resistance with darolutamide versus placebo was 0.4.", secondary, "effect");
ara("p83-ara-crpc-median", "clinical-progression", "Median time to metastatic castration resistance was not reached with darolutamide and was 13.8 months with placebo.", secondary);
ara("p83-ara-psa", "biochemical-or-clinical-failure", "The hazard ratio for PSA progression with darolutamide versus placebo was 0.31.", secondary, "effect");
ara("p83-ara-psa-median", "biochemical-or-clinical-failure", "Median time to PSA progression was not reached with darolutamide and was 16.8 months with placebo.", secondary);
ara("p83-ara-pain", "clinical-progression", "The hazard ratio for pain progression with darolutamide versus placebo was 0.72.", secondary, "effect");
ara("p83-ara-pain-median", "clinical-progression", "Median time to pain progression was not reached with darolutamide and was 29.9 months with placebo.", secondary);
ara("p83-ara-os-landmark", "overall-survival", "At 24 months, estimated overall survival was 79.8% with darolutamide and 75.5% with placebo.", interim, "rate", ["immature"]);
ara("p83-ara-psa-low", "psa-response", "Among patients with detectable baseline PSA, 62.6% on darolutamide and 18.5% on placebo reached a PSA below 0.2 ng/mL.", secondary);
high("p83-ara-high-hr", "radiographic-progression-free-survival", "In high-volume disease the hazard ratio for radiological progression or death with darolutamide versus placebo was 0.6.", subgroup, "subgroup");
high("p83-ara-high-median", "radiographic-progression-free-survival", "In high-volume disease median radiological progression-free survival was 30.2 months with darolutamide and 19.2 months with placebo.", subgroup);
low("p83-ara-low-hr", "radiographic-progression-free-survival", "In low-volume disease the hazard ratio for radiological progression or death with darolutamide versus placebo was 0.3.", subgroup, "subgroup");
low("p83-ara-low-median", "radiographic-progression-free-survival", "In low-volume disease neither group reached median radiological progression-free survival.", subgroup);
ara("p83-ara-volume", "radiographic-progression-free-survival", "The authors described consistent effects on radiological progression-free survival in high- and low-volume disease.", subgroup);
ara("p83-ara-os-subgroups", "overall-survival", "The investigators described generally consistent interim survival findings across prespecified subgroups.", interim);
ara("p83-ara-os-median", "overall-survival", "Neither group reached median overall survival at the interim analysis.", interim);
ara("p83-ara-next-median", "treatment-received", "Neither group reached the median time to starting subsequent systemic treatment.", secondary);
ara("p83-ara-seizure", "adverse-event", "ARANOTE reported no seizures in either group.", treatedAra, "rate", ["confounded"]);

// HC-1119-04 · PMID 41968137
hc("p83-hc-median", "radiographic-progression-free-survival", "Median radiographic progression-free survival was 5.55 months on deutenzalutamide and 3.71 months on placebo.", progression);
hc("p83-hc-central", "radiographic-progression-free-survival", "Central review gave a hazard ratio of 0.60 for radiographic progression or death on deutenzalutamide versus placebo.", progression, "effect");
hc("p83-hc-landmark", "radiographic-progression-free-survival", "At 12 months, estimated radiographic progression-free survival was 29% with deutenzalutamide versus 6% with placebo.", progression);
hc("p83-hc-ipcw", "overall-survival", "The post hoc IPCW model adjusting for subsequent therapy estimated a hazard ratio for death of 0.73 for deutenzalutamide versus placebo.", model, "rate", ["analysis"]);
hc("p83-hc-rpsft", "overall-survival", "The post hoc RPSFT model adjusting for subsequent therapy estimated a hazard ratio for death of 0.65 for deutenzalutamide versus placebo.", model, "rate", ["analysis"]);
hc("p83-hc-switched", "treatment-received", "During the study, 143 participants assigned deutenzalutamide and 99 assigned placebo switched to another anticancer therapy.", salvage);
hc("p83-hc-psa-50", "psa-response", "The investigators recorded a PSA50 response in 56 participants on deutenzalutamide and 4 on placebo.", secondary);
hc("p83-hc-psa-90", "psa-response", "The investigators recorded a PSA90 response in 19 participants on deutenzalutamide and 2 on placebo.", secondary);
hc("p83-hc-ttp-median", "clinical-progression", "Median time to radiographic progression was 7.36 months with deutenzalutamide and 3.98 months with placebo.", secondary);
hc("p83-hc-ttp-hr", "clinical-progression", "The hazard ratio for radiographic progression with deutenzalutamide versus placebo was 0.55.", secondary, "effect");
hc("p83-hc-ttpp-median", "biochemical-or-clinical-failure", "Median time to PSA progression was 2.73 months with deutenzalutamide and 1.77 months with placebo.", secondary);
hc("p83-hc-ttpp-hr", "biochemical-or-clinical-failure", "The hazard ratio for PSA progression with deutenzalutamide versus placebo was 0.56.", secondary, "effect");
hc("p83-hc-subgroups", "radiographic-progression-free-survival", "The authors reported consistent radiographic progression-free survival findings across subgroups by age, visceral metastases and prior docetaxel.", subgroup);
hc("p83-hc-rpfs-6", "radiographic-progression-free-survival", "At 6 months, estimated radiographic progression-free survival was 47% with deutenzalutamide and 33% with placebo.", progression);
hc("p83-hc-rpfs-24", "radiographic-progression-free-survival", "At 24 months, estimated radiographic progression-free survival on deutenzalutamide was 18%.", "The placebo entry is a dash. The discussion also uses a different percentage in a comparison with another trial.", "single");
hc("p83-hc-rpfs-sensitivity-1", "radiographic-progression-free-survival", "The first sensitivity analysis gave a hazard ratio of 0.6 for radiographic progression or death with deutenzalutamide versus placebo.", "The sensitivity analyses changed how subsequent therapy counted. The text does not explicitly pair the estimates with the two rules.");
hc("p83-hc-rpfs-sensitivity-2", "radiographic-progression-free-survival", "The second sensitivity analysis gave a hazard ratio of 0.67 for radiographic progression or death with deutenzalutamide versus placebo.", "The sensitivity analyses changed how subsequent therapy counted. The text does not explicitly pair the estimates with the two rules.");
hc("p83-hc-falls", "adverse-event", "The investigators observed no seizures or falls in either treatment group.", treatedHc, "rate", ["confounded"]);

// CAN-2409 · PMID 42225101
can("p83-can-dfs-median", "disease-free-survival", "Median disease-free survival was not reached with aglatimagene and was 86.1 months with placebo.", canLimit);
can("p83-can-dfs-events", "disease-free-survival", "Disease-free survival events occurred in 113 of 496 patients assigned aglatimagene and 76 of 249 assigned placebo.", canLimit);
can("p83-can-specific", "disease-free-survival", "The hazard ratio for recurrence or prostate cancer death with aglatimagene versus placebo was 0.62.", "This secondary endpoint excludes deaths from other causes.", "effect");
can("p83-can-psa", "psa-response", "PSA reached 0.2 ng/mL or less in 333 patients assigned aglatimagene and 146 assigned placebo.", secondary);
can("p83-can-os", "overall-survival", "The hazard ratio for death with aglatimagene versus placebo was 1.18.", "The interval includes substantial benefit and harm. Neither arm reached median survival.", "effect", ["imprecise"]);
can("p83-can-biopsy", "pathologic-complete-response", "Biopsies were negative in 167 of 209 evaluable aglatimagene recipients and 62 of 98 placebo recipients.", "The post hoc analysis excluded indeterminate biopsies and many participants did not have a biopsy in the specified window.", "rate", ["analysis"]);
can("p83-can-serious", "adverse-event", "Serious adverse events occurred in 28 of 479 patients on aglatimagene and 17 of 232 on placebo.", treatedCan);
can("p83-can-qol", "quality-of-life", "The authors reported similar patient-reported quality of life in both groups over two years.", "Missing questionnaires and the absence of an equivalence test limit this comparison.");
can("p83-can-intermediate-no-adt-hr", "disease-free-survival", "In intermediate risk disease without androgen deprivation, the hazard ratio for recurrence or prostate cancer death with aglatimagene versus placebo was 0.56.", subset, "subgroup", ["subgroup", "analysis"]);
can("p83-can-intermediate-adt-hr", "disease-free-survival", "In intermediate risk disease with androgen deprivation, the hazard ratio for recurrence or prostate cancer death with aglatimagene versus placebo was 0.69.", subset, "subgroup", ["subgroup", "analysis", "imprecise"]);
can("p83-can-favourable-no-adt-hr", "disease-free-survival", "In favourable intermediate risk disease without androgen deprivation, the hazard ratio for recurrence or prostate cancer death with aglatimagene versus placebo was 0.49.", subset, "subgroup", ["subgroup", "analysis"]);
can("p83-can-unfavourable-no-adt-hr", "disease-free-survival", "In unfavourable intermediate risk disease without androgen deprivation, the hazard ratio for recurrence or prostate cancer death with aglatimagene versus placebo was 0.66.", subset, "subgroup", ["subgroup", "analysis", "imprecise"]);
can("p83-can-favourable-adt-hr", "disease-free-survival", "In favourable intermediate risk disease with androgen deprivation, the hazard ratio for recurrence or prostate cancer death with aglatimagene versus placebo was 0.64.", subset, "subgroup", ["subgroup", "analysis", "imprecise"]);
can("p83-can-unfavourable-adt-hr", "disease-free-survival", "In unfavourable intermediate risk disease with androgen deprivation, the hazard ratio for recurrence or prostate cancer death with aglatimagene versus placebo was 0.68.", subset, "subgroup", ["subgroup", "analysis", "imprecise"]);
can("p83-can-high-adt-hr", "disease-free-survival", "In high risk disease with androgen deprivation, the hazard ratio for recurrence or prostate cancer death with aglatimagene versus placebo was 0.69.", subset, "subgroup", ["subgroup", "analysis", "imprecise"]);
can("p83-can-specific-median", "disease-free-survival", "Median prostate cancer-specific disease-free survival was not reached with aglatimagene and was 143 months with placebo.", canLimit);
can("p83-can-os-median", "overall-survival", "Neither arm reached median overall survival in the aglatimagene trial.", canLimit);
can("p83-can-specific-deaths", "prostate-cancer-mortality", "One patient in each group died from prostate cancer.", "The investigators could not estimate prostate cancer-specific survival with so few deaths.");
can("p83-can-deaths", "overall-survival", "During follow-up, 36 patients assigned aglatimagene and 15 assigned placebo died.", "These crude counts do not account for censoring.");
age("p83-can-age", "adverse-event", "The investigators reported no clinically significant difference in toxicity between older and younger participants.", "The post hoc age comparison gives no group estimates and age was not randomly assigned.", "rate", ["analysis", "confounded"]);
can("p83-can-subgroups", "disease-free-survival", "The authors described similar disease-free survival results across prespecified groups.", subgroup);
can("p83-can-aki", "adverse-event", "Acute kidney injury of grade 3 or worse occurred in 2% of each treatment group.", treatedCan, "rate", ["confounded"]);
can("p83-can-related-aki", "adverse-event", "Treatment-related acute kidney injury of grade 3 or 4 occurred in 5 aglatimagene recipients and 3 placebo recipients.", treatedCan, "rate", ["confounded"]);
can("p83-can-sae-aki", "adverse-event", "Serious treatment-related acute kidney injury occurred in 1% of aglatimagene recipients and 2% of placebo recipients.", treatedCan, "rate", ["confounded"]);

// RAVENS · PMID 40334149
rav("p83-rav-median", "progression-free-survival", "Median composite progression-free survival was 10.5 months with radium plus SABR and 11.8 months with SABR alone.", small);
rav("p83-rav-mfs", "distant-disease-free-survival", "The adjusted hazard ratio for new metastases with radium plus SABR versus SABR alone was 1.09.", small, "effect", ["imprecise"]);
rav("p83-rav-adt", "treatment-received", "The adjusted hazard ratio for the end of hormone therapy-free survival with radium plus SABR versus SABR alone was 1.53.", small, "effect", ["imprecise"]);
rav("p83-rav-scan-4", "treatment-received", "Among participants with progression, 3 of 26 with radium plus SABR and 1 of 23 with SABR alone had conventional imaging at both assessments.", imaging, "rate", ["subgroup"]);
rav("p83-rav-scan-5", "treatment-received", "Among participants with progression, 4 of 26 with radium plus SABR and 3 of 23 with SABR alone had non-PSMA PET at both assessments.", imaging, "rate", ["subgroup"]);
rav("p83-rav-scan-6", "treatment-received", "Among participants with progression, 8 of 26 with radium plus SABR and 10 of 23 with SABR alone had PSMA PET at both assessments.", imaging, "rate", ["subgroup"]);
rav("p83-rav-scan-7", "treatment-received", "Among participants with progression, 2 of 26 with radium plus SABR and 1 of 23 with SABR alone had conventional imaging followed by PET.", imaging, "rate", ["subgroup"]);
rav("p83-rav-scan-8", "treatment-received", "Among participants with progression, 6 of 26 with radium plus SABR and 5 of 23 with SABR alone had PET followed by imaging without PET.", imaging, "rate", ["subgroup"]);
rav("p83-rav-scan-9", "treatment-received", "Among participants with progression, 2 of 26 with radium plus SABR and 1 of 23 with SABR alone had non-PSMA PET followed by PSMA PET.", imaging, "rate", ["subgroup"]);
rav("p83-rav-scan-10", "treatment-received", "Among participants with progression, 1 of 26 with radium plus SABR and 1 of 23 with SABR alone had PSMA PET followed by non-PSMA PET.", imaging, "rate", ["subgroup"]);
rav("p83-rav-scan-11", "treatment-received", "Among participants with progression, 0 of 26 with radium plus SABR and 1 of 23 with SABR alone had no imaging at progression.", imaging, "rate", ["subgroup"]);
rav("p83-rav-severe-related", "adverse-event", "Grade 3 treatment-related adverse events occurred in 5 of 30 participants on radium plus SABR and 2 of 33 on SABR alone.", treatedRav);
rav("p83-rav-skeletal", "adverse-event", "One participant in each arm had a skeletal event.", treatedRav);
hiri("p83-rav-hiri-pfs", "progression-free-survival", "The hazard ratio for composite progression-free survival in participants with versus without a high-risk mutation was 5.95.", genetic, "prognostic", ["subgroup"]);
hiri("p83-rav-hiri-mfs", "distant-disease-free-survival", "The hazard ratio for metastasis-free survival in participants with versus without a high-risk mutation was 13.1.", genetic, "prognostic", ["subgroup"]);
hiri("p83-rav-hiri-adjusted", "progression-free-survival", "The hazard ratio for composite progression-free survival after adjustment in participants with versus without a high-risk mutation was 9.24.", genetic, "prognostic", ["subgroup"]);
hiri("p83-rav-hiri-progressed", "distant-metastasis", "By 12 months, 6 of 6 participants with a high-risk mutation and 6 of 17 without one had metastatic progression.", genetic, "prognostic", ["subgroup"]);
tcr("p83-rav-tcr-pfs", "progression-free-survival", "High versus low T-cell receptor diversity at three months was associated with a progression-free survival hazard ratio of 0.45.", immune, "prognostic", ["subgroup"]);
rav("p83-rav-bone", "progression-free-survival", "The post hoc bone progression-free survival test did not show clear benefit from adding radium to SABR.", "This unplanned endpoint included progression on molecular imaging as well as conventional imaging.", "rate", ["analysis"]);
rav("p83-rav-severe", "adverse-event", "There were no grade 4 or 5 toxicities with radium plus SABR or SABR alone.", treatedRav, "rate", ["confounded"]);
combinationArm("p83-rav-cycles", "treatment-received", "In the combination arm, 26 of 30 participants completed the planned radium course.", "Disease progression could prevent completion.", "single");
rav("p83-rav-hiri", "treatment-received", "Sequencing identified a high-risk mutation in 2 of 11 participants assigned radium plus SABR and 4 of 12 assigned SABR alone.", genetic, "rate", ["subgroup"]);
study(metastatic, MHSPC, [strategy("higher-no-of-lesions")], [strategy("lower-no-of-lesions")])("p83-rav-cox-no-of-lesions", "progression-free-survival", "For lesion count the multivariable progression-free survival model gave a hazard ratio of 1.39.", "The interval includes no difference. The table does not specify the scale of the covariate in this small sequencing subset.", "prognostic", ["subgroup"]);
study(metastatic, MHSPC, [strategy("higher-no-of-bone-lesions")], [strategy("lower-no-of-bone-lesions")])("p83-rav-cox-no-of-bone-lesions", "progression-free-survival", "For bone lesion count the multivariable progression-free survival model gave a hazard ratio of 1.13.", "The interval includes no difference. The table does not specify the scale of the covariate in this small sequencing subset.", "prognostic", ["subgroup"]);
study(metastatic, MHSPC, [strategy("higher-baseline-psa")], [strategy("lower-baseline-psa")])("p83-rav-cox-baseline-psa", "progression-free-survival", "For baseline PSA the multivariable progression-free survival model gave a hazard ratio of 1.07.", "The interval includes no difference. The table does not specify the scale of the covariate in this small sequencing subset.", "prognostic", ["subgroup"]);
study(metastatic, MHSPC, [strategy("higher-grade-group")], [strategy("lower-grade-group")])("p83-rav-cox-grade-group", "progression-free-survival", "For grade group the multivariable progression-free survival model gave a hazard ratio of 1.01.", "The interval includes no difference. The table does not specify the scale of the covariate in this small sequencing subset.", "prognostic", ["subgroup"]);
study(metastatic, MHSPC, [strategy("higher-psadt")], [strategy("lower-psadt")])("p83-rav-cox-psadt", "progression-free-survival", "For PSA doubling time the multivariable progression-free survival model gave a hazard ratio of 0.93.", "The interval includes no difference. The table does not specify the scale of the covariate in this small sequencing subset.", "prognostic", ["subgroup"]);
tcr("p83-rav-oriole", "progression-free-survival", "In the external ORIOLE radiation group, the hazard ratio for progression-free survival with higher versus lower receptor diversity was 0.46.", "This separate trial gave an imprecise estimate with an interval spanning no difference.", "prognostic", ["subgroup", "analysis"]);
externalRadium("p83-rav-expansion-combined", "objective-response", "T-cell receptor clonal expansion was greater after radium plus SABR than in the ORIOLE observation arm.", external, "external");
combinationArm("p83-rav-upr-combined", "objective-response", "Unique productive T-cell receptor rearrangements decreased after radium plus SABR.", immune, "single");
externalSabr("p83-rav-expansion-sabr", "objective-response", "T-cell receptor clonal expansion was greater after SABR alone than in the ORIOLE observation arm.", external, "external");
sabrOnlyArm("p83-rav-upr-sabr", "objective-response", "The paired analysis did not find a clear decrease in unique productive T-cell receptor rearrangements after SABR alone.", immune, "single");
rav("p83-rav-expansion", "objective-response", "The investigators observed T-cell receptor clonal expansion after both treatment regimens.", immune);

// ARANOTE · PMID 39279580
ara("p83-ara-rpfs-events", "radiographic-progression-free-survival", "Radiological progression or death was recorded for 128 participants assigned darolutamide and 94 assigned placebo.", progression);
ara("p83-ara-os-events", "overall-survival", "At the interim analysis, 103 participants assigned darolutamide and 60 assigned placebo had died.", interim);
ara("p83-ara-next-events", "treatment-received", "Starting subsequent systemic therapy was recorded for 68 participants assigned darolutamide and 74 assigned placebo.", secondary);
ara("p83-ara-crpc-events", "clinical-progression", "Progression to metastatic castration resistance was recorded for 154 participants assigned darolutamide and 143 assigned placebo.", secondary);
ara("p83-ara-psa-events", "biochemical-or-clinical-failure", "PSA progression was recorded for 93 participants assigned darolutamide and 108 assigned placebo.", secondary);
ara("p83-ara-pain-events", "clinical-progression", "Pain progression was recorded for 124 participants assigned darolutamide and 79 assigned placebo.", secondary);
ara("p83-ara-later-discontinued-study-treatment", "treatment-received", "Study treatment discontinuation was recorded for 203 participants assigned darolutamide and 160 assigned placebo.", salvage);
ara("p83-ara-later-received-subsequent-life-prolonging-anticancer", "treatment-received", "Among patients who stopped study treatment, 66 assigned darolutamide and 68 assigned placebo received subsequent life-prolonging anticancer treatment.", salvage, "rate", ["subgroup"]);
ara("p83-ara-later-docetaxel", "treatment-received", "Among patients who stopped study treatment, 46 assigned darolutamide and 46 assigned placebo received docetaxel.", salvage, "rate", ["subgroup"]);
ara("p83-ara-later-abiraterone-acetate", "treatment-received", "Among patients who stopped study treatment, 26 assigned darolutamide and 21 assigned placebo received abiraterone acetate.", salvage, "rate", ["subgroup"]);
ara("p83-ara-later-enzalutamide", "treatment-received", "Among patients who stopped study treatment, 6 assigned darolutamide and 12 assigned placebo received enzalutamide.", salvage, "rate", ["subgroup"]);
ara("p83-ara-later-apalutamide", "treatment-received", "Among patients who stopped study treatment, 3 assigned darolutamide and 0 assigned placebo received apalutamide.", salvage, "rate", ["subgroup"]);
ara("p83-ara-later-cabazitaxel", "treatment-received", "Among patients who stopped study treatment, 2 assigned darolutamide and 1 assigned placebo received cabazitaxel.", salvage, "rate", ["subgroup"]);
ara("p83-ara-later-radium-223", "treatment-received", "Among patients who stopped study treatment, 2 assigned darolutamide and 0 assigned placebo received subsequent radium therapy.", salvage, "rate", ["subgroup"]);
ara("p83-ara-later-olaparib", "treatment-received", "Among patients who stopped study treatment, 1 assigned darolutamide and 0 assigned placebo received olaparib.", salvage, "rate", ["subgroup"]);

// HC-1119-04 · PMID 41968137
hc("p83-hc-switch-enzalutamide", "treatment-received", "A switch to enzalutamide was recorded for 29 participants assigned deutenzalutamide and 28 assigned placebo.", salvage);
hc("p83-hc-switch-docetaxel", "treatment-received", "A switch to docetaxel was recorded for 11 participants assigned deutenzalutamide and 14 assigned placebo.", salvage);
hc("p83-hc-switch-abiraterone", "treatment-received", "A switch to abiraterone was recorded for 31 participants assigned deutenzalutamide and 22 assigned placebo.", salvage);
hc("p83-hc-switch-enzalutamide-docetaxel", "treatment-received", "A switch to enzalutamide plus docetaxel was recorded for 4 participants assigned deutenzalutamide and 2 assigned placebo.", salvage);
hc("p83-hc-switch-docetaxel-abiraterone", "treatment-received", "A switch to docetaxel plus abiraterone was recorded for 6 participants assigned deutenzalutamide and 4 assigned placebo.", salvage);
hc("p83-hc-switch-enzalutamide-abiraterone", "treatment-received", "A switch to enzalutamide plus abiraterone was recorded for 15 participants assigned deutenzalutamide and 8 assigned placebo.", salvage);
hc("p83-hc-switch-enzalutamide-docetaxel-abiraterone-only", "treatment-received", "A switch to (enzalutamide plus docetaxel plus abiraterone) only was recorded for 3 participants assigned deutenzalutamide and 1 assigned placebo.", salvage);
hc("p83-hc-switch-other-anti-tumor-therapies-only", "treatment-received", "A switch to other anti-tumor therapies only was recorded for 44 participants assigned deutenzalutamide and 20 assigned placebo.", salvage);
hc("p83-hc-rpfs-events", "radiographic-progression-free-survival", "Radiographic progression or death was recorded for 135 participants assigned deutenzalutamide and 83 assigned placebo.", progression);

// CAN-2409 · PMID 42225101
can("p83-can-completion", "treatment-received", "Completion of study treatment was recorded for 441 participants assigned aglatimagene and 213 assigned placebo.", "The printed percentage in the active arm disagrees with the count. The counts are shown here.");
can("p83-can-specific-events", "disease-free-survival", "Prostate cancer-specific disease-free survival events were recorded for 82 participants assigned aglatimagene and 62 assigned placebo.", canLimit);

// RAVENS · PMID 40334149

// Use only the treatment cells. An all-patients column is not another arm.
// Keep exposure-adjusted incidence rates separate from numbers of patients.
type SafetyRow = {
  id: string; endpoint: string; sourceConflict?: { note: string };
  groups?: unknown[];
};
function safety(rows: readonly SafetyRow[], report: ReturnType<typeof study>, a: string, b: string, limit: string) {
  for (const row of rows) {
    if (!/^p83-\w+-(ae|rate)-/.test(row.id)) continue;
    const [left, right] = row.groups as { numerator?: number; denominator?: number; rate?: number }[];
    if (!left || !right || (left.rate === undefined || right.rate === undefined) &&
        [left.numerator, right.numerator, left.denominator, right.denominator].includes(undefined)) {
      throw new Error("Missing safety cells for " + row.id);
    }
    const endpoint = /discontinu/i.test(row.endpoint) ? "treatment-discontinuation" : "adverse-event";
    const term = row.endpoint;
    const note = row.sourceConflict ? row.sourceConflict.note + " " + limit : limit;
    const statement = left.rate !== undefined
      ? `${term} occurred at rates of ${left.rate} with ${a} and ${right.rate} with ${b}.`
      : `The table lists ${term.replace(/^[A-Z](?=[a-z])/, c => c.toLowerCase())} in ${left.numerator} of ${left.denominator} patients on ${a} and ${right.numerator} of ${right.denominator} on ${b}.`;
    report(row.id, endpoint, statement, note, "rate", ["confounded"], Boolean(row.sourceConflict));
  }
}
safety(results["39279580"], ara, "darolutamide", "placebo", treatedAra);
safety(results["41968137"], hc, "deutenzalutamide", "placebo", treatedHc);
safety(results["42225101"], can, "aglatimagene", "placebo", treatedCan);
safety(results["40334149"], rav, "radium plus SABR", "SABR alone", treatedRav);

ara("p83-ara-mild", "adverse-event", "Grade 1 or 2 adverse events were reported for 55.5% of patients on darolutamide and 54.3% on placebo.", treatedAra, "rate", ["confounded"]);
ara("p83-ara-continuing", "treatment-received", "At the primary cutoff, 53.8% were still taking darolutamide and 28.3% were still taking placebo.", "Treatment duration can reflect toxicity as well as progression.");
hc("p83-hc-fatigue-discussion", "adverse-event", "The discussion reports grade 3 fatigue in 3.3% of deutenzalutamide recipients.", "The authors used historical data for comparison. The safety table groups grade 3 fatigue with higher grades.", "single");
canActive("p83-can-sae-pyrexia", "adverse-event", "The authors reported serious treatment-related pyrexia in 2 aglatimagene recipients.", "The narrative does not give a corresponding count for this event in the other group.", "single");
canActive("p83-can-sae-influenza-like-symptoms", "adverse-event", "The authors reported serious treatment-related influenza-like symptoms in 1 aglatimagene recipient.", "The narrative does not give a corresponding count for this event in the other group.", "single");
canActive("p83-can-sae-urinary-retention", "adverse-event", "The authors reported serious treatment-related urinary retention in 1 aglatimagene recipient.", "The narrative does not give a corresponding count for this event in the other group.", "single");
canPlacebo("p83-can-sae-increased-blood-creatinine", "adverse-event", "One placebo recipient had a serious treatment-related rise in blood creatinine.", "The narrative does not give a corresponding count for this event in the other group.", "single");
canPlacebo("p83-can-sae-skin-rash", "adverse-event", "The authors reported serious treatment-related skin rash in 1 placebo recipient.", "The narrative does not give a corresponding count for this event in the other group.", "single");
