import { prespecifiedResults } from "./subgroup-metadata";
import batch from "../paper-results-fulltext-pool13-cns-rare-2026-12.json";
import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { arms } from "./soft-tissue-sarcoma/bindings";
import { laterLms, sts } from "./soft-tissue-sarcoma/situations";

const prespecified = prespecifiedResults(batch);

// NCBI PMC efetch JATS, 2026-12-12. SHA-256 of raw responses before normalising
// whitespace. Excerpts use body prose and tables, excluding external supplements.
// PMC5647653  bb659c2a0e5758489dbf97a57a9b3cc98ae9f9fe54fcef95dfe286c1b993eca7
// PMC3517819  37196b96024b086d4b2d33d1d77520a3e4de2bde66074be479155fcfa6e4e876
// PMC11225596  5117c1a6f7220f1fd4e48be608be0bedecb045b00fb06fcb7dec6cdb40782ada
// PMC6738064  40514aa854e69782774136618a7782c7184ffbf8e177e65d8fd47442fafd7f59

const sarcoma: SliceAddition = {
  bindings: [], claims: [], defeaters: [],
  cohorts: [
    { id: "p13-rare-ola", n: 133, description: "Randomised phase of the early olaratumab and doxorubicin trial" },
    { id: "p13-rare-ola-treated", n: 129, containedIn: "p13-rare-ola", description: "Randomised patients who received study treatment" },
    { id: "p13-rare-ola-marker", containedIn: "p13-rare-ola", description: "Tumours reassessed with the more specific PDGFRα assay" },
    { id: "p13-rare-heat", n: 341, description: "High-risk localised soft-tissue sarcoma randomised to chemotherapy with or without regional hyperthermia" },
    { id: "p13-rare-heat-treated", n: 332, containedIn: "p13-rare-heat", description: "Patients starting induction chemotherapy" },
    { id: "p13-rare-heat-exposed", n: 163, containedIn: "p13-rare-heat-treated", description: "Hyperthermia safety population" },
    { id: "p13-rare-heat-limb", n: 149, containedIn: "p13-rare-heat", description: "Extremity tumours" },
    { id: "p13-rare-heat-other", n: 192, containedIn: "p13-rare-heat", description: "Non-extremity tumours" },
    { id: "p13-rare-heat-centres", n: 310, containedIn: "p13-rare-heat", description: "Largest recruiting centres" },
    { id: "p13-rare-heat-protocol", n: 269, containedIn: "p13-rare-heat", description: "Confirmed histology with complete induction or early progression" },
    { id: "p13-rare-heat-measurable", containedIn: "p13-rare-heat", description: "Measurable disease before induction" },
    { id: "p13-rare-defi", trial: "defi", n: 142, description: "DeFi randomised adults with progressing desmoid tumours" },
    { id: "p13-rare-defi-treated", trial: "defi", n: 141, containedIn: "p13-rare-defi", description: "DeFi participants who received study treatment" },
    { id: "p13-rare-defi-fertility", trial: "defi", containedIn: "p13-rare-defi-treated", description: "Women of childbearing potential in the safety population" },
    { id: "p13-rare-defi-ovarian", trial: "defi", n: 27, containedIn: "p13-rare-defi-fertility", description: "Women who developed ovarian dysfunction on nirogacestat" },
    { id: "p13-rare-lms-uterine", trial: "eribulin-309", n: 131, containedIn: "sts-eri-lms", description: "Uterine leiomyosarcoma" },
    { id: "p13-rare-lms-nonuterine", trial: "eribulin-309", n: 177, containedIn: "sts-eri-lms", description: "Nonuterine leiomyosarcoma" },
    { id: "p13-rare-lms-male", trial: "eribulin-309", n: 60, containedIn: "sts-eri-lms", description: "Men with leiomyosarcoma" },
  ],
};

const os = "overall-survival";
const pfs = "progression-free-survival";
const dfs = "disease-free-survival";
const orr = "objective-response";
const cr = "complete-response";
const ae = "adverse-event";
const stop = "treatment-discontinuation";
type Contrast = Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind" | "regimen">;
type Reading = { subgroup?: boolean; exploratory?: boolean; imprecise?: boolean; selected?: boolean };

function report(tag: string, population: Situation, contrast: Contrast) {
  const { intervention, comparator, regimen } = contrast;
  return (key: string, endpoint: Endpoint, statement: string, reading: Reading = {}) => {
    const result = `p13-rare-${tag}-${key}`;
    const safety = endpoint === ae || endpoint === stop;
    const subgroup = "This estimate applies only to the reported subgroup. It cannot establish that treatment effects differ between groups.";
    const applicability = {
      ...(reading.subgroup && !prespecified.has(result) && { subgroup }),
      ...(reading.exploratory && { analysis: "This exploratory analysis cannot establish which patients should receive treatment." }),
      ...(reading.imprecise && { imprecise: "The interval includes no difference." }),
      ...(reading.selected && { "post-randomization": "Completing induction or progressing early determined inclusion after randomisation." }),
    };
    sarcoma.bindings.push({ ...contrast, result, endpoint, population });
    sarcoma.claims.push({
      id: result, statement, situation: population, intervention, comparator, regimen, outcome: { endpoint },
      kind: safety ? "safety" : "effect",
      evidence: [{ result, direction: "supports", applicability,
        inference: safety ? "rate-description" : reading.selected ? "observational-comparison" : reading.subgroup ? "randomized-subgroup" : "randomized-comparison" }],
    });
    if (contrast.comparatorKind === "none") sarcoma.defeaters.push({
      id: result + "-no-control", kind: "undercutting", status: "open", target: { claim: result }, basis: { result },
      statement: "Only the exposed group contributed to this observation. There is no control estimate for this outcome.",
    });
    if (!safety && endpoint !== os) sarcoma.defeaters.push({
      id: result + "-survival-limit", kind: "undermining", status: "open", target: { claim: result }, basis: { result },
      statement: "This endpoint alone cannot show that treatment extends life.",
    });
    if (reading.subgroup && !reading.selected) sarcoma.defeaters.push({
      id: result + "-scope", kind: "undercutting", status: "residual", target: { claim: result }, basis: { result }, statement: subgroup,
    });
  };
}

// The early olaratumab trial allowed prior treatment. Do not inherit the
// first-line restriction or trial identity of ANNOUNCE.
const ola = report("ola", sts, { intervention: ["olaratumab", "doxorubicin"], comparator: ["doxorubicin"], comparatorKind: "active",
  regimen: "Olaratumab plus doxorubicin versus doxorubicin in anthracycline-naive advanced soft-tissue sarcoma" });
const eia = ["etoposide", "ifosfamide", "doxorubicin"];
const heated: Contrast = { intervention: [...eia, { kind: "procedure", id: "regional-hyperthermia" }],
  regimen: "Regional hyperthermia with etoposide, ifosfamide and doxorubicin (EIA) for localised high-risk soft-tissue sarcoma" };
const heat = report("heat", sts, { ...heated, comparator: eia, comparatorKind: "active" });
const heatOnly = report("heat", sts, { ...heated, comparatorKind: "none" });
const desmoid = { cancer: "desmoid-tumour" };
const defi = report("defi", desmoid, { intervention: ["nirogacestat"], comparatorKind: "placebo" });
const recovery = report("defi", desmoid, { intervention: ["nirogacestat"], comparatorKind: "none" });
const lms = report("lms", laterLms, arms.eri);

ola("pfs", pfs, "The investigator assessment met the trial’s prespecified threshold for progression or death with added olaratumab. The confidence interval included no difference.", { imprecise: true });
ola("pfs-months", pfs, "Median time to progression or death was 6.6 months with olaratumab plus doxorubicin and 4.1 months with doxorubicin alone.");
ola("review", pfs, "Retrospective blinded review found no clear difference in progression or death with added olaratumab.", { imprecise: true });
ola("review-months", pfs, "By blinded review, median time to progression or death was 8.2 months with added olaratumab and 4.4 months with doxorubicin alone.");
ola("os", os, "The early randomised trial reported a lower hazard of death with added olaratumab. Overall survival was a secondary endpoint.");
ola("os-months", os, "In the early trial, median overall survival was 26.5 months with added olaratumab and 14.7 months with doxorubicin alone.");
ola("orr", orr, "Investigators reported response rates of 18.2% with added olaratumab and 11.9% with doxorubicin alone.");
ola("os-interaction", os, "The post hoc analysis found no clear evidence that PDGFRα expression modified the effect of adding olaratumab on death (interaction P = 0.3209).", { subgroup: true, exploratory: true });
ola("pfs-interaction", pfs, "The post hoc analysis found no clear evidence that PDGFRα expression modified the effect of adding olaratumab on progression or death (interaction P = 0.5924).", { subgroup: true, exploratory: true });
ola("severe", ae, "Grade 3 or higher treatment-related adverse events affected 43 of 64 patients receiving the combination and 36 of 65 receiving doxorubicin alone.");
ola("serious", ae, "Grade 3 or higher serious adverse events affected 27 of 64 patients receiving the combination and 22 of 65 receiving doxorubicin alone.");
ola("any", ae, "An adverse event occurred in 63 of 64 patients receiving olaratumab plus doxorubicin and 64 of 65 receiving doxorubicin.");
ola("nausea", ae, "Nausea occurred in 47 of 64 patients receiving olaratumab plus doxorubicin and 34 of 65 receiving doxorubicin.");
ola("mucositis", ae, "Mucositis occurred in 34 of 64 patients receiving olaratumab plus doxorubicin and 23 of 65 receiving doxorubicin.");
ola("vomiting", ae, "Vomiting occurred in 29 of 64 patients receiving olaratumab plus doxorubicin and 12 of 65 receiving doxorubicin.");
ola("diarrhoea", ae, "Diarrhoea occurred in 22 of 64 patients receiving olaratumab plus doxorubicin and 15 of 65 receiving doxorubicin.");
ola("febrile", ae, "Febrile neutropenia occurred in 8 of 64 patients receiving olaratumab plus doxorubicin and 9 of 65 receiving doxorubicin.");
ola("infusion", ae, "An infusion reaction occurred in 8 of 64 patients receiving olaratumab plus doxorubicin and 0 of 65 receiving doxorubicin.");
ola("stop", stop, "Treatment discontinuation due to an adverse event occurred in 8 of 64 patients receiving olaratumab plus doxorubicin and 12 of 65 receiving doxorubicin.");
ola("cardiac", ae, "Cardiac dysfunction including peripheral oedema occurred in 15 of 64 patients receiving olaratumab plus doxorubicin and 11 of 65 receiving doxorubicin.");

heat("local", pfs, "Adding regional hyperthermia to EIA lowered the hazard of local progression, relapse or death.");
heat("dfs", dfs, "Adding regional hyperthermia to EIA lowered the combined hazard of local failure, distant spread or death from disease or treatment.");
heat("dfs-months", dfs, "Median disease-free survival was 32 months with regional hyperthermia plus EIA and 18 months with EIA alone.");
heat("os", os, "At this analysis, the randomised comparison did not establish that adding regional hyperthermia to EIA prolonged life.", { imprecise: true });
heat("os-months", os, "Median overall survival was 79 months with regional hyperthermia plus EIA and 73 months with EIA alone.");
heat("lpfs-2", pfs, "At 2 years, an estimated 76% were free of local progression or relapse with regional hyperthermia plus EIA and 61% with EIA alone.");
heat("dfs-2", dfs, "At 2 years, an estimated 58% were disease-free with regional hyperthermia plus EIA and 44% with EIA alone.");
heat("os-2", os, "At 2 years, an estimated 78% were alive with regional hyperthermia plus EIA and 72% with EIA alone.");
heat("lpfs-4", pfs, "At 4 years, an estimated 66% were free of local progression or relapse with regional hyperthermia plus EIA and 55% with EIA alone.");
heat("dfs-4", dfs, "At 4 years, an estimated 42% were disease-free with regional hyperthermia plus EIA and 35% with EIA alone.");
heat("os-4", os, "At 4 years, an estimated 59% were alive with regional hyperthermia plus EIA and 57% with EIA alone.");
heat("limb-lpfs", pfs, "For extremity tumours, the hazard ratio for local progression, relapse or death with added regional hyperthermia was 0.63.", { subgroup: true, imprecise: true });
heat("limb-dfs", dfs, "For extremity tumours, the hazard ratio for a disease-free survival event with added regional hyperthermia was 0.79.", { subgroup: true, imprecise: true });
heat("limb-os", os, "For extremity tumours, the hazard ratio for death with added regional hyperthermia was 0.93.", { subgroup: true, imprecise: true });
heat("other-lpfs", pfs, "For non-extremity tumours, the hazard ratio for local progression, relapse or death with added regional hyperthermia was 0.6.", { subgroup: true });
heat("other-dfs", dfs, "For non-extremity tumours, the hazard ratio for a disease-free survival event with added regional hyperthermia was 0.64.", { subgroup: true });
heat("other-os", os, "For non-extremity tumours, the hazard ratio for death with added regional hyperthermia was 0.87.", { subgroup: true, imprecise: true });
heat("centres-lpfs", pfs, "At the largest recruiting centres, the hazard ratio for local progression, relapse or death with added regional hyperthermia was 0.54.", { subgroup: true });
heat("centres-dfs", dfs, "At the largest recruiting centres, the hazard ratio for a disease-free survival event with added regional hyperthermia was 0.67.", { subgroup: true });
heat("centres-os", os, "At the largest recruiting centres, the hazard ratio for death with added regional hyperthermia was 0.87.", { subgroup: true, imprecise: true });
heat("protocol-os", os, "The selected induction population had a lower hazard of death with regional hyperthermia plus EIA. Selection after randomisation limits this comparison.", { subgroup: true, selected: true });
heat("response", orr, "Among patients with measurable disease, 34 of 118 responded with regional hyperthermia plus EIA and 16 of 126 with EIA alone.", { subgroup: true });
heat("fatal", ae, "Death attributed to treatment occurred in 2 of 165 patients receiving EIA plus regional hyperthermia and 1 of 167 receiving EIA.");
heat("leukaemia", ae, "Acute leukaemia occurred in 3 of 165 patients receiving EIA plus regional hyperthermia and 2 of 167 receiving EIA.");
heat("leucopenia", ae, "Grade 3 or 4 leucopenia occurred in 128 of 165 patients receiving EIA plus regional hyperthermia and 106 of 167 receiving EIA.");
heat("platelets", ae, "Grade 3 or 4 thrombocytopenia occurred in 28 of 165 patients receiving EIA plus regional hyperthermia and 23 of 167 receiving EIA.");
heat("nausea", ae, "Grade 3 or 4 nausea occurred in 23 of 165 patients receiving EIA plus regional hyperthermia and 26 of 167 receiving EIA.");
heat("vomiting", ae, "Grade 3 or 4 vomiting occurred in 15 of 165 patients receiving EIA plus regional hyperthermia and 9 of 167 receiving EIA.");
heat("renal", ae, "Grade 3 or 4 kidney toxicity occurred in 2 of 165 patients receiving EIA plus regional hyperthermia and 2 of 167 receiving EIA.");
heat("cardiac", ae, "Grade 3 or 4 cardiac toxicity occurred in 3 of 165 patients receiving EIA plus regional hyperthermia and 4 of 167 receiving EIA.");
heat("neuro", ae, "Grade 3 or 4 nerve toxicity occurred in 15 of 165 patients receiving EIA plus regional hyperthermia and 8 of 167 receiving EIA.");
heat("fever", ae, "Grade 3 or 4 fever of unknown origin occurred in 1 of 165 patients receiving EIA plus regional hyperthermia and 5 of 167 receiving EIA.");
heatOnly("pain", ae, "Severe power-related pain occurred in 7 of 163 patients evaluated for harms from regional hyperthermia.");
heatOnly("pressure", ae, "Severe bolus pressure occurred in 8 of 163 patients evaluated for harms from regional hyperthermia.");
heatOnly("burn", ae, "Severe skin burn occurred in 1 of 163 patients evaluated for harms from regional hyperthermia.");
heatOnly("necrosis", ae, "Severe tissue necrosis occurred in 4 of 163 patients evaluated for harms from regional hyperthermia.");
heatOnly("infection", ae, "Severe localised infection occurred in 2 of 163 patients evaluated for harms from regional hyperthermia.");

defi("pfs", pfs, "Nirogacestat reduced the hazard of progression or death compared with placebo in adults with progressing desmoid tumours.");
defi("pfs-months", pfs, "Median time to progression or death could not be estimated with nirogacestat and was 15.1 months with placebo.");
defi("pfs-1", pfs, "At 1 year, an estimated 85% had no progression or death with nirogacestat compared with 53% with placebo.");
defi("pfs-2", pfs, "At 2 years, an estimated 76% had no progression or death with nirogacestat compared with 44% with placebo.");
defi("response", orr, "Confirmed responses occurred in 41% of patients assigned nirogacestat and 8% assigned placebo.");
defi("complete", cr, "Complete responses occurred in 7% of patients assigned nirogacestat and none assigned placebo.");
defi("any", ae, "An adverse event occurred in 69 of 69 patients receiving nirogacestat and 69 of 72 receiving placebo.");
defi("severe", ae, "A grade 3 or higher adverse event occurred in 38 of 69 patients receiving nirogacestat and 12 of 72 receiving placebo.");
defi("stop", stop, "Early discontinuation due to an adverse event occurred in 14 of 69 patients receiving nirogacestat and 1 of 72 receiving placebo.");
defi("fatal", ae, "A fatal adverse event occurred in 0 of 69 patients receiving nirogacestat and 1 of 72 receiving placebo.");
defi("diarrhoea", ae, "Diarrhoea occurred in 58 of 69 patients receiving nirogacestat and 25 of 72 receiving placebo.");
defi("nausea", ae, "Nausea occurred in 37 of 69 patients receiving nirogacestat and 28 of 72 receiving placebo.");
defi("fatigue", ae, "Fatigue occurred in 35 of 69 patients receiving nirogacestat and 26 of 72 receiving placebo.");
defi("phosphate", ae, "Low blood phosphate occurred in 29 of 69 patients receiving nirogacestat and 5 of 72 receiving placebo.");
defi("rash", ae, "A maculopapular rash occurred in 22 of 69 patients receiving nirogacestat and 4 of 72 receiving placebo.");
defi("stomatitis", ae, "Stomatitis occurred in 20 of 69 patients receiving nirogacestat and 3 of 72 receiving placebo.");
defi("headache", ae, "Headache occurred in 20 of 69 patients receiving nirogacestat and 11 of 72 receiving placebo.");
defi("dermatitis", ae, "Acne-like dermatitis occurred in 15 of 69 patients receiving nirogacestat and 0 of 72 receiving placebo.");
defi("flush", ae, "Hot flushes occurred in 13 of 69 patients receiving nirogacestat and 4 of 72 receiving placebo.");
defi("alopecia", ae, "Hair loss occurred in 13 of 69 patients receiving nirogacestat and 1 of 72 receiving placebo.");
defi("alt", ae, "An increase in alanine aminotransferase occurred in 12 of 69 patients receiving nirogacestat and 6 of 72 receiving placebo.");
defi("pain", ae, "Tumour pain occurred in 5 of 69 patients receiving nirogacestat and 13 of 72 receiving placebo.");
defi("ovarian", ae, "Ovarian dysfunction occurred in 27 of 36 women of childbearing potential receiving nirogacestat and 0 of 37 receiving placebo.", { subgroup: true });
recovery("resolution", ae, "Investigators reported that ovarian dysfunction had resolved by extended follow-up in 20 of 27 women who developed it on nirogacestat.");

lms("os-months", os, "In leiomyosarcoma, median overall survival was 12.7 months with eribulin and 13 months with dacarbazine.", { subgroup: true });
lms("uterine-os-months", os, "Among patients with uterine leiomyosarcoma, median overall survival was 9.4 months with eribulin and 12.3 months with dacarbazine.", { subgroup: true });
lms("uterine-os", os, "In uterine leiomyosarcoma, the hazard ratio for death with eribulin versus dacarbazine was 1.25.", { subgroup: true, imprecise: true });
lms("nonuterine-os-months", os, "Among patients with nonuterine leiomyosarcoma, median overall survival was 14.4 months with eribulin and 13.2 months with dacarbazine.", { subgroup: true });
lms("nonuterine-os", os, "In nonuterine leiomyosarcoma, the hazard ratio for death with eribulin versus dacarbazine was 0.77.", { subgroup: true, imprecise: true });
lms("male-os-months", os, "Among men with leiomyosarcoma, median overall survival was 14.2 months with eribulin and 9.7 months with dacarbazine.", { subgroup: true });
lms("pfs-months", pfs, "In leiomyosarcoma, median time to progression or death was 2.2 months with eribulin and 2.6 months with dacarbazine.", { subgroup: true });
lms("uterine-pfs-months", pfs, "Among patients with uterine leiomyosarcoma, median time to progression or death was 1.4 months with eribulin and 2.6 months with dacarbazine.", { subgroup: true });
lms("uterine-pfs", pfs, "In uterine leiomyosarcoma, the hazard ratio for progression or death with eribulin versus dacarbazine was 1.57.", { subgroup: true });
lms("nonuterine-pfs-months", pfs, "Among patients with nonuterine leiomyosarcoma, median time to progression or death was 2.8 months with eribulin and 2.6 months with dacarbazine.", { subgroup: true });
lms("nonuterine-pfs", pfs, "In nonuterine leiomyosarcoma, the hazard ratio for progression or death with eribulin versus dacarbazine was 0.86.", { subgroup: true, imprecise: true });
lms("male-pfs-months", pfs, "Among men with leiomyosarcoma, median time to progression or death was 4 months with eribulin and 2.6 months with dacarbazine.", { subgroup: true });
lms("orr", orr, "In leiomyosarcoma, response rates were 5% with eribulin and 7% with dacarbazine.", { subgroup: true, exploratory: true });
lms("partial", orr, "Partial responses occurred in 8 of 157 patients receiving eribulin and 11 of 152 receiving dacarbazine.", { subgroup: true, exploratory: true });
lms("neutropenia", ae, "Neutropenia occurred in 72 of 156 patients receiving eribulin and 40 of 152 receiving dacarbazine.", { subgroup: true });
lms("fatigue", ae, "Fatigue occurred in 71 of 156 patients receiving eribulin and 63 of 152 receiving dacarbazine.", { subgroup: true });
lms("nausea", ae, "Nausea occurred in 64 of 156 patients receiving eribulin and 74 of 152 receiving dacarbazine.", { subgroup: true });
lms("alopecia", ae, "Hair loss occurred in 51 of 156 patients receiving eribulin and 5 of 152 receiving dacarbazine.", { subgroup: true });
lms("anaemia", ae, "Anaemia occurred in 49 of 156 patients receiving eribulin and 44 of 152 receiving dacarbazine.", { subgroup: true });
lms("neuropathy", ae, "Peripheral sensory neuropathy occurred in 30 of 156 patients receiving eribulin and 6 of 152 receiving dacarbazine.", { subgroup: true });
lms("leukopenia", ae, "Leukopenia occurred in 25 of 156 patients receiving eribulin and 20 of 152 receiving dacarbazine.", { subgroup: true });
lms("platelets", ae, "Thrombocytopenia occurred in 10 of 156 patients receiving eribulin and 47 of 152 receiving dacarbazine.", { subgroup: true });
lms("fatal", ae, "Fatal adverse events occurred in 7 of 156 patients on eribulin and 3 of 152 on dacarbazine. Investigators considered only one possibly treatment related.", { subgroup: true });

for (const key of ["os", "os-months"]) {
  const claim = "p13-rare-ola-" + key;
  sarcoma.defeaters.push({
    id: claim + "-confirmation", target: { claim }, basis: { result: "sts-announce-os" }, kind: "undercutting", status: "open",
    statement: "The later confirmatory ANNOUNCE trial did not establish an overall survival benefit from adding olaratumab.",
  });
}
sarcoma.defeaters.push({
  id: "p13-rare-heat-selection", target: { claim: "p13-rare-heat-protocol-os" }, basis: { result: "p13-rare-heat-os" },
  kind: "undercutting", status: "open",
  statement: "The comparison of all randomised patients did not establish longer survival. Selection by induction course can bias the restricted comparison.",
});

export const pool13CnsRareBackfill: Record<string, SliceAddition> = {
  "soft-tissue-sarcoma": sarcoma,
};
