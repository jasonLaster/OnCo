import type { ClaimInput, Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { arms } from "./kaposi-sarcoma-treatment/bindings";
import { hivStarting, hivT1 } from "./kaposi-sarcoma-treatment/situations";

// NCBI PMC efetch JATS, 2026-12-12. Raw SHA-256 before whitespace normalisation.
// Body prose and table cells only. Figures and external supplements are excluded.
// PMC3360837  08d1bdc44996a4e5fcdfe4ca10b316b1f144dcffb82a56f10aafc59eff27036f
// PMC7231627  74ead0c9302efd44fdb1a7ba78a9e7407ebc5ab93d40198fdb125c0f53279357
// PMC8284901  1382d9f5ad14f366ebb4b0dd2016ccb919422319ce35ea8c575e3d254d6e0765
// PMC10729808  e742d2ea8fc86e58e98e29ce5def03d511b9838c48266fcd798533bc878a2c4d

const os = "overall-survival";
const pfs = "progression-free-survival";
const orr = "objective-response";
const cr = "complete-response";
const pd = "clinical-progression";
const ae = "adverse-event";
const stop = "treatment-discontinuation";

function slice(cohorts: SliceAddition["cohorts"]): SliceAddition {
  return { cohorts, bindings: [], claims: [], defeaters: [] };
}

type Contrast = Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind" | "regimen">;
type Reading = {
  inference?: NonNullable<ClaimInput["evidence"]>[number]["inference"];
  applicability?: Record<string, string>;
  limitation?: string;
};

function report(target: SliceAddition, tag: string, population: Situation, contrast: Contrast, noControl?: string) {
  return (key: string, endpoint: Endpoint, statement: string, reading: Reading = {}) => {
    const result = `p19-rare-${tag}-${key}`;
    const safety = endpoint === ae || endpoint === stop;
    const { intervention, comparator, regimen } = contrast;
    const { inference = safety ? "rate-description" : noControl ? "single-arm" : "randomized-comparison",
      applicability, limitation } = reading;
    const association = inference === "prognostic-association";
    target.bindings.push({ result, population, endpoint, ...contrast });
    target.claims.push({
      id: result, statement, situation: population, intervention, comparator, regimen, outcome: { endpoint },
      kind: safety ? "safety" : association ? "prognosis" : noControl || inference === "observational-comparison" ? "rate" : "effect",
      evidence: [{ result, direction: "supports", inference, applicability }],
    });
    function limit(suffix: string, reason: string) {
      target.defeaters.push({
        id: result + "-" + suffix, kind: "undercutting", status: "open",
        target: { claim: result }, basis: { result }, statement: reason,
      });
    }
    if (noControl) limit("no-control", noControl);
    if (limitation) limit("scope", limitation);
    if (!safety && endpoint !== os) limit("survival-limit", "This outcome alone cannot establish that treatment extends life.");
  };
}

const prognostic: Reading = {
  inference: "prognostic-association",
  applicability: { analysis: "These exploratory associations may reflect differences in disease severity or other baseline factors." },
  limitation: "This association cannot establish who benefits more from treatment.",
};
const uncertain: Reading = {
  ...prognostic, limitation: "The interval includes no difference. " + prognostic.limitation,
};

const brain = slice([
  { id: "p19-rare-gbm", n: 80, description: "Eligible patients treated at first or second glioblastoma relapse" },
  { id: "p19-rare-gbm-a", n: 50, containedIn: "p19-rare-gbm", description: "Combination cohort including safety lead-in patients" },
  { id: "p19-rare-gbm-b", n: 30, containedIn: "p19-rare-gbm", description: "Pembrolizumab monotherapy cohort" },
  { id: "p19-rare-gbm-responders", n: 10, containedIn: "p19-rare-gbm-a", description: "Radiographic responders to the combination" },
]);
// The primary tests used separate historical benchmarks. The combination
// included the safety lead-in. Do not imply a head-to-head treatment effect.
const benchmark = "The trial assessed each cohort against its own historical benchmark. There was no concurrent standard-care control.";
const recurrent = { cancer: "glioblastoma" };
const gbmA = report(brain, "gbm-a", recurrent, {
  intervention: ["pembrolizumab", "bevacizumab-glioma"], comparatorKind: "none",
  regimen: "Pembrolizumab with bevacizumab for recurrent glioblastoma",
}, benchmark);
const gbmB = report(brain, "gbm-b", recurrent, {
  intervention: ["pembrolizumab"], comparatorKind: "none", regimen: "Pembrolizumab alone for recurrent glioblastoma",
}, benchmark);

gbmA("pfs-six", pfs, "At 6 months, an estimated 26% of patients receiving pembrolizumab plus bevacizumab were free from progression.");
gbmA("pfs", pfs, "Median time to progression or death on pembrolizumab plus bevacizumab was 4.1 months.");
gbmA("os", os, "Median overall survival on pembrolizumab plus bevacizumab for recurrent glioblastoma was 8.8 months.");
gbmA("stop", stop, "None of the 50 patients on the combination stopped for toxicity.");
gbmA("orr", orr, "On pembrolizumab plus bevacizumab, 10 of 50 patients had a radiographic response.");
gbmA("dor", orr, "Median response duration among patients who responded to the combination was 48 weeks.");
gbmA("htn", ae, "Severe high blood pressure affected 10 of 50 patients on pembrolizumab plus bevacizumab.");
gbmA("dex-hr", os, "On the combination, baseline dexamethasone use was associated with a higher hazard of death (hazard ratio 3.27).", prognostic);
gbmA("dex-os", os, "On the combination, median overall survival was 6.23 months with baseline dexamethasone use and 12.8 months without it (P = 0.0011).", prognostic);
gbmA("relapse", os, "The association between entering at second relapse and a higher hazard of death on the combination was uncertain.", uncertain);

gbmB("pfs-six", pfs, "At 6 months, an estimated 6.7% of patients receiving pembrolizumab alone were free from progression.");
gbmB("pfs", pfs, "Median time to progression or death on pembrolizumab alone was 1.43 months.");
gbmB("os", os, "Median overall survival on pembrolizumab alone for recurrent glioblastoma was 10.3 months.");
gbmB("stop", stop, "Toxicity led 1 of 30 patients to stop pembrolizumab alone.");
gbmB("headache", ae, "Severe headache affected 3 of 30 patients on pembrolizumab alone.");
gbmB("edema", ae, "On pembrolizumab alone, 1 of 30 patients developed life-threatening cerebral oedema.");
gbmB("dex", os, "On pembrolizumab alone, the study found no clear difference in overall survival by baseline dexamethasone use (P = 0.777).", prognostic);
gbmB("idh", os, "On pembrolizumab alone, an IDH1 mutation was associated with a higher hazard of death (hazard ratio 6.4).", prognostic);
gbmB("mgmt", os, "On pembrolizumab alone, an unmethylated MGMT promoter was associated with a higher hazard of death (hazard ratio 3.4).", prognostic);

const sarcoma = slice([
  { id: "p19-rare-asps", n: 52, description: "Patients treated with atezolizumab for advanced alveolar soft part sarcoma" },
  { id: "p19-rare-asps-responders", n: 19, containedIn: "p19-rare-asps", description: "Confirmed RECIST responders" },
  { id: "p19-rare-asps-prior", n: 25, containedIn: "p19-rare-asps", description: "Previous tyrosine kinase inhibitor treatment" },
  { id: "p19-rare-asps-naive", containedIn: "p19-rare-asps", description: "No previous tyrosine kinase inhibitor treatment" },
]);
const uncontrolled = "Everyone in this cohort received the same regimen. There was no control group to estimate outcomes with another treatment.";
const asps = report(sarcoma, "asps", { cancer: "alveolar-soft-part-sarcoma" }, {
  intervention: ["atezolizumab"], comparatorKind: "none", regimen: "Atezolizumab for advanced alveolar soft part sarcoma",
}, uncontrolled);
const priorTherapy = {
  applicability: { subgroup: "Previous therapy defined the groups.", analysis: "The investigators examined this split after the fact." },
  limitation: "These subgroup rates cannot establish whether prior treatment changes the effect of atezolizumab.",
};

asps("orr", orr, "Investigators confirmed responses in 19 of 52 patients with advanced alveolar soft part sarcoma on atezolizumab.");
asps("cr", cr, "At the analysis cutoff, 1 of 52 patients had a confirmed complete response to atezolizumab.");
asps("ttr", orr, "Among patients who responded to atezolizumab, median time to response was 3.6 months.");
asps("dor", orr, "Among patients who responded to atezolizumab, median response duration was 24.7 months.");
asps("pfs", pfs, "Median time to progression or death on atezolizumab was 20.8 months.");
asps("prior", orr, "In a post hoc subgroup, 36% of patients previously given a tyrosine kinase inhibitor responded to atezolizumab.", priorTherapy);
asps("naive", orr, "In a post hoc subgroup, 37% of patients without prior tyrosine kinase inhibitor treatment responded to atezolizumab.", priorTherapy);
asps("mild", ae, "On atezolizumab, 50 of 52 patients had a mild or moderate adverse event.");
asps("severe", ae, "Investigators recorded severe events potentially related to atezolizumab in 8 of 52 patients.");
asps("life-threatening", ae, "Investigators reported no life-threatening or fatal treatment-related events among 52 treated patients.");
asps("stop", stop, "None of the 52 treated patients stopped atezolizumab because of an adverse event.");

const neuroendocrine = slice([
  { id: "p19-rare-dart", trial: "dart-s1609", n: 32, description: "Eligible treated DART participants with non-pancreatic neuroendocrine neoplasms, including lung primaries" },
]);
const dart = report(neuroendocrine, "dart", {
  cancer: "neuroendocrine", netPrimary: ["midgut", "hindgut", "other-gastrointestinal", "lung", "other-extrapancreatic", "unknown-primary"],
}, {
  intervention: ["ipilimumab", "nivolumab"], comparatorKind: "none",
  regimen: "Ipilimumab plus nivolumab for non-pancreatic neuroendocrine neoplasms",
}, uncontrolled);
const gradeAnalysis: Reading = {
  inference: "prognostic-association", applicability: { analysis: "Grade comparisons within this cohort are exploratory." },
  limitation: "The patients received the same regimen across grades. The grade comparison cannot test an interaction with treatment.",
};

dart("orr", orr, "In DART, 8 of 32 patients with non-pancreatic neuroendocrine neoplasms had a response.");
dart("grade", orr, "In an unplanned comparison, responses occurred in 8 of 18 high-grade cases and none of 14 lower-grade cases (P = 0.004).", gradeAnalysis);
dart("pfs", pfs, "Median time from starting ipilimumab and nivolumab to progression or death was 4 months.");
dart("pfs-six", pfs, "An estimated 31% of patients were free from progression at 6 months on ipilimumab and nivolumab.");
dart("pfs-grade", pfs, "At 6 months, the estimated proportion free from progression was 44% for high-grade disease and 14% for the group described as low grade.", gradeAnalysis);
dart("os", os, "Median overall survival from registration in the DART neuroendocrine cohort was 11 months. The upper confidence limit was unbounded.");
dart("any", ae, "Investigators recorded a possibly treatment-related event in 27 of 32 patients.");
dart("severe", ae, "In DART, 16 of 32 patients had a severe or worse event considered at least possibly treatment related.");
dart("serious", ae, "Serious events considered at least possibly treatment related affected 12 of 32 patients.");
dart("stop", stop, "In DART, 10 of 32 patients stopped treatment because of adverse events.");
dart("immune", ae, "The DART safety table records severe or worse immune-mediated events in 12 of 32 patients.");
dart("alt", ae, "The safety table records severe or worse immune-mediated ALT elevation in 3 of 32 patients.");
dart("fatal", ae, "Investigators recorded no treatment-related deaths among 32 patients.");

const kaposi = slice([
  { id: "p19-rare-kaart-t1", trial: "kaart", n: 100, containedIn: "ks-kaart-itt", description: "KAART participants with advanced tumour stage" },
]);
const chemotherapy: Contrast = {
  ...arms.kaart, regimen: "Antiretroviral therapy with or without chemotherapy in KAART. Oral etoposide could replace doxorubicin, bleomycin and vincristine.",
};
const kaart = report(kaposi, "kaart", hivStarting, chemotherapy);
const kaartT1 = report(kaposi, "kaart", { ...hivStarting, ...hivT1 }, chemotherapy);
const riskFactors: Reading = {
  inference: "prognostic-association",
  limitation: "These associations may reflect differences in disease severity or other baseline factors. They cannot establish who benefits more from treatment.",
};
const risk = report(kaposi, "kaart", hivStarting, {
  intervention: [], comparatorKind: "none", regimen: "Baseline risk factors across the KAART treatment groups",
});
const advanced: Reading = {
  inference: "randomized-subgroup", applicability: { subgroup: "The report restricted this analysis to advanced tumour stage." },
  limitation: "The subgroup analysis cannot establish that treatment effects differ by tumour stage.",
};
const asTreated: Reading = {
  inference: "observational-comparison",
  limitation: "Some patients changed treatment or died before chemotherapy. Grouping by treatment received loses the protection of randomisation.",
};

kaart("pfs", pfs, "In KAART, the hazard ratio for progression or death with chemotherapy added to antiretroviral therapy was 0.52.");
kaart("pfs-year", pfs, "At a year, 56% of patients assigned chemotherapy plus antiretroviral therapy and 31% assigned antiretroviral therapy alone were free from progression.");
kaart("ttr", orr, "Tumours responded sooner when chemotherapy was added to antiretroviral therapy in KAART (rate ratio 2.8).");
kaartT1("t1-orr", orr, "Among patients with advanced tumour stage, response at a year was 64% with added chemotherapy and 36% with antiretroviral therapy alone.", advanced);
kaartT1("t1-pfs", pfs, "Among patients with advanced tumour stage, the hazard ratio for progression or death with added chemotherapy was 0.54.", advanced);
kaartT1("t1-os", os, "In the advanced tumour stage subgroup, KAART did not establish a difference in overall survival between arms (P = 0.54).", advanced);
kaart("adjusted-os", os, "Adjustment for tumour, immune and systemic risk factors did not show a clear overall survival difference in KAART (P = 0.33).");
kaart("treated-orr", orr, "When grouped by treatment received, 69% responded with chemotherapy and antiretroviral therapy and 38% with antiretroviral therapy alone.", asTreated);
kaart("treated-os", os, "The analysis by treatment received did not find a clear difference in overall survival (P = 0.1).", asTreated);
kaart("cr", cr, "Complete responses occurred in 9 of 53 patients assigned added chemotherapy and 4 of 59 assigned antiretroviral therapy alone.");
kaart("pr", orr, "Partial responses occurred in 26 of 53 patients assigned added chemotherapy and 19 of 59 assigned antiretroviral therapy alone.");
kaart("pd", pd, "At the response assessment, 1 of 53 patients assigned added chemotherapy and 11 of 59 assigned antiretroviral therapy alone had progressive disease.");
kaart("anaemia", ae, "In KAART, grade 3 anaemia affected 3 of 53 patients assigned added chemotherapy and 9 of 59 assigned antiretroviral therapy alone.");
kaart("liver", ae, "In KAART, grade 3 liver toxicity affected 4 of 53 patients assigned added chemotherapy and 9 of 59 assigned antiretroviral therapy alone.");
kaart("pneumonia", ae, "In KAART, grade 3 pneumonia affected 6 of 53 patients assigned added chemotherapy and 2 of 59 assigned antiretroviral therapy alone.");
kaart("iris", ae, "In KAART, grade 5 Kaposi sarcoma immune reconstitution inflammatory syndrome affected 6 of 53 patients assigned added chemotherapy and 4 of 59 assigned antiretroviral therapy alone.");

risk("systemic-adjusted", os, "In KAART, the adjusted hazard ratio for death associated with systemic illness was 2 (P = 0.08).", riskFactors);
risk("systemic-unadjusted", os, "In KAART, the unadjusted hazard ratio for death associated with systemic illness was 2.4 (P = 0.02).", riskFactors);
risk("immune-adjusted", os, "In KAART, the adjusted hazard ratio for death associated with a baseline CD4 count below 150 cells per microlitre was 1.6 (P = 0.24).", riskFactors);
risk("immune-unadjusted", os, "In KAART, the unadjusted hazard ratio for death associated with a baseline CD4 count below 150 cells per microlitre was 1.9 (P = 0.1).", riskFactors);
risk("lower-adjusted", os, "In KAART, the adjusted hazard ratio for death associated with a baseline CD4 count below 100 cells per microlitre was 2.74 (P < 0.01).", riskFactors);
risk("lower-unadjusted", os, "In KAART, the unadjusted hazard ratio for death associated with a baseline CD4 count below 100 cells per microlitre was 2.6 (P < 0.01).", riskFactors);
risk("sex-adjusted", os, "In KAART, the adjusted hazard ratio for death associated with female sex was 2.6 (P = 0.04).", riskFactors);
risk("sex-unadjusted", os, "In KAART, the unadjusted hazard ratio for death associated with female sex was 2.6 (P = 0.02).", riskFactors);

export const pool19CnsRareBackfill: Record<string, SliceAddition> = {
  "glioblastoma-mgmt": brain,
  "soft-tissue-sarcoma": sarcoma,
  "neuroendocrine-treatment": neuroendocrine,
  "kaposi-sarcoma-treatment": kaposi,
};
