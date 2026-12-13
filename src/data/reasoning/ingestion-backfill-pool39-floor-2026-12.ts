import type { ClaimInput, Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { arms as ocular } from "./uveal-melanoma/bindings";
import { arms as salivary } from "./salivary-gland/bindings";
import { cancer } from "./salivary-gland/situations";
import { arms as penile } from "./penile-cancer/bindings";
import { first } from "./penile-cancer/situations";
import results from "../paper-results-fulltext-pool39-floor-2026-12.json";

// SHA-256 of the live PMC EFetch XML used for each report.
// PMC10414734 fcf5a2cfc3b680a73525dbb2c4f33fc02b08003e9373e075fe0a8581859fa354
// PMC12140551 457b173c79c41ac7020ccb0e7a5b8d98b105a2ed12960ecc4698639be7647895
// PMC10999761 2a26a59c373a08ac4a720b3536501783b40a9b9cba98378fceff2e93f0c57a7d
// PMC12447286 5a9e1105950b4936c9231493b2beae1032d3f7375a63d96258d7ee9d7d15f4cd

const limits = {
  response: "Central review describes tumour growth on scans. It cannot establish whether people lived longer.",
  progression: "Progression at any site was exploratory. The trial did not establish an overall survival benefit.",
  hepatic: "The liver endpoint counts death and progression in the liver. Growth elsewhere alone did not count.",
  received: "Safety was analysed by treatment received. Two patients assigned to perfusion instead joined the control group for this analysis.",
  subgroup: "The overall survival endpoint was inconclusive. The report gives no interaction test to establish a different effect in this subgroup.",
  quality: "Patients knew their treatment, and missing questionnaire responses were left out. The people able to report their health may have differed between groups.",
  pattern: "The analysis selected patients by their response and subsequent progression. It cannot estimate risk for everyone starting perfusion.",
  dose: "Dose differed by study. Small groups with different follow-up cannot establish which dose is more effective or safer.",
  dxdTime: "Most patients were censored for progression-free survival and the upper confidence limit could not be estimated.",
  duration: "Only patients who responded contribute to response duration. This estimate cannot show the chance of a lasting response for someone starting treatment.",
  dxdSafety: "Two small studies used different doses. Attributing an event to treatment involves clinical judgement.",
  lung: "Independent review attributed these lung events to treatment. With so few patients, the frequency of each grade is uncertain.",
  emergent: "These counts include events regardless of their cause. The cancer or other illnesses could also cause them.",
  hResponse: "The efficacy analysis excluded people with major protocol violations. Tumour response cannot isolate the contribution of pembrolizumab.",
  hTime: "The estimate applies to the eligible efficacy group. The article does not specify the clock origin, and the small sample leaves wide uncertainty.",
  biomarker: "Only patients with available samples contributed. The small exploratory groups cannot establish whether this marker predicts benefit from pembrolizumab.",
  cps: "This exploratory comparison used available specimens. The main report specifies the combined positive score but gives no assay clone or platform.",
  immune: "These events were classified as immune-mediated. A combination regimen makes attribution to one component difficult.",
  hStop: "Discontinuation included events unrelated to therapy. The study cannot isolate how often pembrolizumab itself led to stopping treatment.",
};

const additions: Record<string, SliceAddition> = {
  "uveal-melanoma": {
    bindings: [], claims: [], defeaters: [],
    cohorts: [
      { id: "p39-scandium-younger", trial: "scandium", containedIn: "um-scandium", description: "SCANDIUM participants younger than 65 years" },
      { id: "p39-scandium-small", trial: "scandium", containedIn: "um-scandium", description: "SCANDIUM participants whose largest liver metastasis measured less than 3 cm" },
      { id: "p39-scandium-later", trial: "scandium", containedIn: "um-scandium", n: 23, description: "Patients with disease control after perfusion who subsequently progressed" },
      { id: "p39-scandium-resistant", trial: "scandium", containedIn: "um-scandium", n: 13, description: "Patients with progression as their best response to perfusion" },
    ],
  },
  "salivary-gland": {
    bindings: [], claims: [], defeaters: [],
    cohorts: [
      { id: "p39-dxd-fih", trial: "sgc-dxd-fih", containedIn: "sgc-pooled", n: 8, description: "Salivary gland carcinoma in the first-in-human study" },
      { id: "p39-dxd-ddi", trial: "sgc-dxd-ddi", containedIn: "sgc-pooled", n: 9, description: "Salivary gland carcinoma in the drug interaction study" },
      { id: "p39-dxd-responders", containedIn: "sgc-pooled", n: 10, description: "Confirmed responders to trastuzumab deruxtecan across both salivary gland studies" },
    ],
  },
  "penile-cancer": {
    bindings: [], claims: [], defeaters: [],
    cohorts: [
      { id: "p39-hercules-responders", trial: "hercules-penile", containedIn: "pscc-hercules-efficacy", n: 13, description: "HERCULES patients with an investigator-assessed response" },
      ...results["40965911"].flatMap(row => "subgroup" in row && row.subgroup ? [{
        id: row.cohort, trial: "hercules-penile", containedIn: "pscc-hercules-efficacy",
        description: "HERCULES response analysis with available samples, " + row.subgroup.definition,
      }] : []),
    ],
  },
};

// Local testing determined enrolment. These named central assays were used on archival tissue.
const fih = "HercepTest™ (Dako North America, Inc, US) and PathVysion HER-2 DNA probe kit (Abbott Molecular, US)";
const ddi = "Ventana PATHWAY anti-HER2/neu (4B5) antibody and Ventana HER2 Dual ISH Probe Cocktail Assay (Roche Diagnostics GmbH, Germany)";
type Arm = Omit<ResultBindingInput, "result" | "endpoint" | "population"> & { population: ClaimInput["situation"] };
function arm(pmid: string, cohort: string, limit: keyof typeof limits): [string, Arm] {
  if (pmid === "38231777") {
    const central = cohort === "p39-dxd-fih" ? fih : cohort === "p39-dxd-ddi" ? ddi : fih + " (first-in-human study), " + ddi + " (drug interaction study)";
    return ["salivary-gland", { population: { cancer }, intervention: salivary.dxd, comparatorKind: "none",
      assay: "Local HER2 testing for enrolment. Central archival testing with " + central }];
  }
  if (pmid === "40965911") return ["penile-cancer", {
    population: first, intervention: penile.hercules, comparatorKind: "none",
    regimen: "Pembrolizumab with fluorouracil and either cisplatin or carboplatin",
    ...(limit === "cps" && { assay: "PD-L1 expression combined positive score (CPS), assay not named in the main report" }),
  }];
  return ["uveal-melanoma", limit === "pattern"
    ? { ...ocular.scandium, comparator: [], comparatorKind: "none" }
    : ocular.scandium];
}

type Reading = [Endpoint, string, keyof typeof limits];
const readings: Record<string, Reading> = {
  "p39-initial-pd": ["clinical-progression", "In SCANDIUM, progressive disease was the best response for 30% with isolated liver perfusion and 75% with best alternative care.", "response"],
  "p39-final-any-six": ["progression-free-survival", "At 6 months in SCANDIUM, estimated survival without progression at any site was 58% with isolated liver perfusion versus 8% with best alternative care.", "progression"],
  "p39-final-any-median": ["progression-free-survival", "In SCANDIUM, median survival without progression at any site was 7.4 months with isolated liver perfusion and 3.3 months with best alternative care.", "progression"],
  "p39-final-any-hr": ["progression-free-survival", "In SCANDIUM, the hazard ratio for progression at any site or death was 0.21 with isolated liver perfusion versus best alternative care (95% CI 0.12 to 0.36, P < 0.0001).", "progression"],
  "p39-final-hepatic-six": ["progression-free-survival", "At 6 months in SCANDIUM, estimated survival without liver progression was 63% with isolated liver perfusion versus 13% with best alternative care.", "hepatic"],
  "p39-final-hepatic-median": ["progression-free-survival", "In SCANDIUM, median survival without liver progression was 9.1 months with isolated liver perfusion and 3.3 months with best alternative care.", "hepatic"],
  "p39-final-hepatic-hr": ["progression-free-survival", "In SCANDIUM, the hazard ratio for liver progression or death was 0.21 with isolated liver perfusion versus best alternative care (95% CI 0.12 to 0.36, P < 0.0001).", "hepatic"],
  "p39-final-sae": ["adverse-event", "In SCANDIUM, 19.5% of patients who received isolated liver perfusion and 6.5% of controls had serious adverse events during first-line treatment.", "received"],
  "p39-final-younger": ["overall-survival", "In SCANDIUM patients younger than 65, the hazard ratio for death was 0.43 with isolated liver perfusion versus best alternative care (95% CI 0.19 to 0.97).", "subgroup"],
  "p39-final-small": ["overall-survival", "In SCANDIUM patients whose largest liver metastasis was smaller than 3 cm, the hazard ratio for death was 0.46 with isolated liver perfusion versus best alternative care (95% CI 0.22 to 0.95).", "subgroup"],
  "p39-final-vas-6": ["quality-of-life", "At 6 months in SCANDIUM, mean self-rated health was 83 with isolated liver perfusion and 64 with best alternative care (P = 0.002).", "quality"],
  "p39-final-vas-12": ["quality-of-life", "At 12 months in SCANDIUM, mean self-rated health was 86 with isolated liver perfusion and 63 with best alternative care (P = 0.002).", "quality"],
  "p39-final-vas-change-6": ["quality-of-life", "At 6 months in SCANDIUM, mean change in self-rated health after baseline adjustment was -0.4 with isolated liver perfusion and -14.1 with best alternative care (P = 0.02).", "quality"],
  "p39-final-vas-change-12": ["quality-of-life", "At 12 months in SCANDIUM, mean change in self-rated health after baseline adjustment was 2.1 with isolated liver perfusion and -15.4 with best alternative care (P = 0.02).", "quality"],
  "p39-final-utility-6": ["quality-of-life", "At 6 months in SCANDIUM, mean health utility was 0.87 with isolated liver perfusion and 0.7 with best alternative care (P = 0.019).", "quality"],
  "p39-final-utility-12": ["quality-of-life", "At 12 months in SCANDIUM, mean health utility was 0.88 with isolated liver perfusion and 0.66 with best alternative care (P = 0.005).", "quality"],
  "p39-final-utility-change-6": ["quality-of-life", "At 6 months in SCANDIUM, mean change in health utility after baseline adjustment was -0.02 with isolated liver perfusion and -0.1 with best alternative care (P = 0.36).", "quality"],
  "p39-final-utility-change-12": ["quality-of-life", "At 12 months in SCANDIUM, mean change in health utility after baseline adjustment was -0.02 with isolated liver perfusion and -0.08 with best alternative care (P = 0.49).", "quality"],
  "p39-initial-liver": ["clinical-progression", "Among 23 SCANDIUM patients who progressed after initial disease control with perfusion, 52% had progression in the liver alone.", "pattern"],
  "p39-initial-outside": ["clinical-progression", "Among 23 SCANDIUM patients who progressed after initial disease control with perfusion, 26% had progression only outside the liver.", "pattern"],
  "p39-initial-both": ["clinical-progression", "Among 23 SCANDIUM patients who progressed after initial disease control with perfusion, 22% had progression in the liver and other sites simultaneously.", "pattern"],
  "p39-initial-early-liver": ["clinical-progression", "Among 13 SCANDIUM patients with primary resistance to perfusion, 92% had progression in the liver.", "pattern"],
  "p39-initial-early-outside": ["clinical-progression", "Among 13 SCANDIUM patients with primary resistance to perfusion, 8% had progression outside the liver.", "pattern"],
  "p39-dxd-fih-orr": ["objective-response", "In the 6.4 mg/kg study, 75% of patients with salivary gland cancer had a confirmed response to trastuzumab deruxtecan.", "dose"],
  "p39-dxd-fih-severe": ["adverse-event", "In the 6.4 mg/kg study of trastuzumab deruxtecan, 62.5% of patients with salivary gland cancer had grade 3 or higher treatment-related adverse events.", "dose"],
  "p39-dxd-fih-stopped": ["treatment-discontinuation", "In the 6.4 mg/kg study of trastuzumab deruxtecan, 37.5% of patients with salivary gland cancer stopped treatment following a treatment-related adverse event.", "dose"],
  "p39-dxd-ddi-orr": ["objective-response", "In the 5.4 mg/kg study, 44.4% of patients with salivary gland cancer had a confirmed response to trastuzumab deruxtecan.", "dose"],
  "p39-dxd-ddi-severe": ["adverse-event", "In the 5.4 mg/kg study of trastuzumab deruxtecan, 55.6% of patients with salivary gland cancer had grade 3 or higher treatment-related adverse events.", "dose"],
  "p39-dxd-ddi-stopped": ["treatment-discontinuation", "In the 5.4 mg/kg study of trastuzumab deruxtecan, 22.2% of patients with salivary gland cancer stopped treatment following a treatment-related adverse event.", "dose"],
  "p39-dxd-pfs": ["progression-free-survival", "Median progression-free survival from registration was 20.5 months with trastuzumab deruxtecan in the pooled salivary gland studies.", "dxdTime"],
  "p39-dxd-duration": ["objective-response", "Among responders to trastuzumab deruxtecan in the salivary gland studies, median response duration was 17.6 months.", "duration"],
  "p39-dxd-all": ["adverse-event", "In the pooled salivary gland studies of trastuzumab deruxtecan, all 17 patients had a treatment-emergent adverse event.", "dxdSafety"],
  "p39-dxd-severe": ["adverse-event", "In the pooled salivary gland studies of trastuzumab deruxtecan, 76.5% of patients had a grade 3 or higher treatment-emergent adverse event.", "dxdSafety"],
  "p39-dxd-related-severe": ["adverse-event", "In the pooled salivary gland studies of trastuzumab deruxtecan, 58.8% of patients had a grade 3 or higher treatment-related adverse event.", "dxdSafety"],
  "p39-dxd-serious": ["adverse-event", "In the pooled salivary gland studies of trastuzumab deruxtecan, 17.6% of patients had a serious treatment-emergent adverse event.", "dxdSafety"],
  "p39-dxd-related-serious": ["adverse-event", "In the pooled salivary gland studies of trastuzumab deruxtecan, 5.9% of patients had a serious treatment-related adverse event.", "dxdSafety"],
  "p39-dxd-stopped": ["treatment-discontinuation", "In the pooled salivary gland studies of trastuzumab deruxtecan, 35.3% of patients stopped treatment because of adverse events.", "dxdSafety"],
  "p39-dxd-related-stopped": ["treatment-discontinuation", "In the pooled salivary gland studies of trastuzumab deruxtecan, 29.4% of patients stopped treatment following treatment-related adverse events.", "dxdSafety"],
  "p39-dxd-reduced": ["adverse-event", "In the pooled salivary gland studies of trastuzumab deruxtecan, 17.6% of patients had a dose reduction associated with adverse events.", "dxdSafety"],
  "p39-dxd-related-reduced": ["adverse-event", "In the pooled salivary gland studies of trastuzumab deruxtecan, 11.8% of patients had a dose reduction associated with treatment-related adverse events.", "dxdSafety"],
  "p39-dxd-interrupted": ["adverse-event", "In the pooled salivary gland studies of trastuzumab deruxtecan, 47.1% of patients had treatment interrupted in association with adverse events.", "dxdSafety"],
  "p39-dxd-neutrophils": ["adverse-event", "In the pooled salivary gland studies of trastuzumab deruxtecan, 52.9% had a low neutrophil count of grade 3 or higher.", "emergent"],
  "p39-dxd-wbc": ["adverse-event", "In the pooled salivary gland studies of trastuzumab deruxtecan, 35.3% had a low white blood cell count of grade 3 or higher.", "emergent"],
  "p39-dxd-ast": ["adverse-event", "In the pooled salivary gland studies of trastuzumab deruxtecan, 11.8% had an increase in aspartate aminotransferase of grade 3 or higher.", "emergent"],
  "p39-dxd-alt": ["adverse-event", "In the pooled salivary gland studies of trastuzumab deruxtecan, 11.8% had an increase in alanine aminotransferase of grade 3 or higher.", "emergent"],
  "p39-dxd-platelets": ["adverse-event", "In the pooled salivary gland studies of trastuzumab deruxtecan, 11.8% had a low platelet count of grade 3 or higher.", "emergent"],
  "p39-dxd-anaemia": ["adverse-event", "In the pooled salivary gland studies of trastuzumab deruxtecan, 11.8% had anaemia of grade 3 or higher.", "emergent"],
  "p39-dxd-ild-1": ["adverse-event", "In the salivary gland studies, 3 of 17 patients developed grade 1 interstitial lung disease attributed to trastuzumab deruxtecan.", "lung"],
  "p39-dxd-ild-2": ["adverse-event", "In the salivary gland studies, 1 of 17 patients developed grade 2 interstitial lung disease attributed to trastuzumab deruxtecan.", "lung"],
  "p39-dxd-ild-3": ["adverse-event", "In the salivary gland studies, 1 of 17 patients developed grade 3 interstitial lung disease attributed to trastuzumab deruxtecan.", "lung"],
  "p39-hercules-cr": ["complete-response", "In HERCULES, 3.0% of eligible patients had a complete response as their best response to pembrolizumab plus chemotherapy.", "hResponse"],
  "p39-hercules-pr": ["objective-response", "In HERCULES, 36.4% of eligible patients had a partial response as their best response to pembrolizumab plus chemotherapy.", "hResponse"],
  "p39-hercules-pd": ["clinical-progression", "In HERCULES, 33.3% of eligible patients had progressive disease as their best response to pembrolizumab plus chemotherapy.", "hResponse"],
  "p39-hercules-central": ["objective-response", "Central review found an objective response in 42.4% of eligible HERCULES patients on pembrolizumab plus chemotherapy.", "hResponse"],
  "p39-hercules-duration": ["objective-response", "Among the 13 patients who responded in HERCULES, the median response duration was 5.9 months.", "duration"],
  "p39-hercules-pfs-6": ["progression-free-survival", "Estimated progression-free survival at 6 months was 40.6% in HERCULES with pembrolizumab plus chemotherapy.", "hTime"],
  "p39-hercules-os-6": ["overall-survival", "Estimated overall survival at 6 months was 69.7% in HERCULES with pembrolizumab plus chemotherapy.", "hTime"],
  "p39-hercules-os-12": ["overall-survival", "Estimated overall survival at 12 months was 41.4% in HERCULES with pembrolizumab plus chemotherapy.", "hTime"],
  "p39-hercules-os-24": ["overall-survival", "Estimated overall survival at 24 months was 19.4% in HERCULES with pembrolizumab plus chemotherapy.", "hTime"],
  "p39-hercules-positive": ["objective-response", "In HERCULES, the response rate to pembrolizumab plus chemotherapy was 55.6% in patients with HPV-positive tumours.", "biomarker"],
  "p39-hercules-negative": ["objective-response", "In HERCULES, the response rate to pembrolizumab plus chemotherapy was 35% in patients with HPV-negative tumours.", "biomarker"],
  "p39-hercules-high": ["objective-response", "In HERCULES, the response rate to pembrolizumab plus chemotherapy was 75% in patients with high tumour mutational burden.", "biomarker"],
  "p39-hercules-low": ["objective-response", "In HERCULES, the response rate to pembrolizumab plus chemotherapy was 36.4% in patients with low tumour mutational burden.", "biomarker"],
  "p39-hercules-cps-zero": ["objective-response", "In HERCULES, the response rate to pembrolizumab plus chemotherapy was 66.7% in patients with PD-L1 CPS 0.", "cps"],
  "p39-hercules-cps-positive": ["objective-response", "In HERCULES, the response rate to pembrolizumab plus chemotherapy was 33.3% in patients with PD-L1 CPS ≥1.", "cps"],
  "p39-hercules-any": ["adverse-event", "In HERCULES, 83.8% of treated patients had an adverse event of grade 3 or higher.", "emergent"],
  "p39-hercules-serious": ["adverse-event", "In HERCULES, 67.6% of treated patients had a serious adverse event of grade 3 or higher.", "emergent"],
  "p39-hercules-anaemia": ["adverse-event", "In HERCULES, 10.8% of treated patients had anaemia of grade 3 or higher.", "emergent"],
  "p39-hercules-calcium": ["adverse-event", "In HERCULES, 10.8% of treated patients had high blood calcium of grade 3 or higher.", "emergent"],
  "p39-hercules-lymphocytes": ["adverse-event", "In HERCULES, 5.4% of treated patients had lymphopenia of grade 3 or higher.", "emergent"],
  "p39-hercules-wbc": ["adverse-event", "In HERCULES, 16.2% of treated patients had leukopenia of grade 3 or higher.", "emergent"],
  "p39-hercules-neutropenia": ["adverse-event", "In HERCULES, 21.6% of treated patients had neutropenia of grade 3 or higher.", "emergent"],
  "p39-hercules-thrombosis": ["adverse-event", "In HERCULES, 5.4% of treated patients had deep vein thrombosis of grade 3 or higher.", "emergent"],
  "p39-hercules-sodium": ["adverse-event", "In HERCULES, 8.1% of treated patients had low blood sodium of grade 3 or higher.", "emergent"],
  "p39-hercules-immune": ["adverse-event", "In HERCULES, 5.4% of treated patients had an immune-mediated adverse event of grade 3 or higher.", "immune"],
  "p39-hercules-adrenal": ["adverse-event", "In HERCULES, 2.7% of treated patients had immune-mediated adrenal insufficiency of grade 3 or higher.", "immune"],
  "p39-hercules-thyroid": ["adverse-event", "In HERCULES, 2.7% of treated patients had immune-mediated hypothyroidism of grade 3 or higher.", "immune"],
  "p39-hercules-stopped": ["treatment-discontinuation", "In HERCULES, 4 of 37 patients stopped the regimen because of an adverse event.", "hStop"],
};

const earlierCuts = new Set(results["38420778"].flatMap(row => "supersedes" in row && row.supersedes ? [row.supersedes] : []));
for (const [pmid, rows] of Object.entries(results)) {
  for (const row of rows) {
    const result = row.id;
    if (earlierCuts.has(result)) continue;
    const [endpoint, statement, limit] = readings[result];
    const [name, treatment] = arm(pmid, row.cohort, limit);
    const slice = additions[name];
    const { population, comparatorKind, intervention, comparator, assay, regimen } = treatment;
    const single = comparatorKind === "none";
    const safety = row.endpointType === "safety";
    const inference = single ? "single-arm" : safety ? "observational-comparison"
      : limit === "subgroup" ? "randomized-subgroup" : "randomized-comparison";
    const applicability: Record<string, string> = {};
    if ("analysis" in row && row.analysis === "exploratory") applicability.analysis = limits[limit];
    if ("subgroup" in row && row.subgroup && limit !== "subgroup") applicability.subgroup = limits[limit];
    slice.bindings.push({ result, endpoint, ...treatment });
    const evidence: NonNullable<ClaimInput["evidence"]> = [{ result, direction: "supports", inference, applicability }];
    // The two reports repeat these estimates. Cite both cuts on one claim so they cannot count as independent evidence.
    if ("supersedes" in row && row.supersedes) {
      const earlier = row.supersedes;
      slice.bindings.push({ result: earlier, endpoint, ...treatment });
      evidence.push({
        result: earlier, direction: "supports", inference,
        applicability: {
          ...applicability, superseded: "The final SCANDIUM report updated this estimate with longer follow-up.",
          ...(!safety && { immature: "The first report was an interim analysis." }),
        },
        overlapNote: "The initial and final reports describe the same SCANDIUM participants.",
      });
    }
    const id = result + "-claim";
    slice.claims.push({
      id, statement, situation: population, intervention, comparator, regimen, assay, outcome: { endpoint },
      kind: safety ? "safety" : single ? "rate" : "effect", evidence,
    });
    slice.defeaters.push({
      id: result + (single ? "-no-control" : "-limit"), target: { claim: id }, basis: { result },
      kind: "undercutting", status: single ? "open" : "residual",
      statement: (single ? "There was no control group for this estimate. " : "") + limits[limit],
    });
  }
}

export function appendPool39(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra = additions[name];
  if (!extra) return;
  Object.assign(slice, {
    bindings: [...slice.bindings, ...extra.bindings],
    claims: [...slice.claims, ...extra.claims],
    defeaters: [...slice.defeaters, ...extra.defeaters],
    cohorts: [...slice.cohorts, ...extra.cohorts],
  });
}
