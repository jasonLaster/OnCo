import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { paperResults } from "../paper-results";
import { arms as all } from "./all-treatment/bindings";
import { arms as cup } from "./cup-treatment/bindings";
import { controlled } from "./cup-treatment/situations";
import { arms as gastric } from "./gastric-gej-treatment/bindings";
import { positive, doublePositive } from "./gastric-gej-treatment/situations";
import { brca } from "./metastatic-tnbc/situations";
import batch from "../paper-results-fulltext-pool85-floor-2026-12.json";

// SHA-256 of live JATS responses before parsing. Table cells follow the XML column order.
// Europe PMC fullTextXML
// PMC10927329 4cecb96ed2a03a8acee32870887f2a50efdd84693df13e6dbe983f5677fe137c
// PMC13682720 6a312fbcb9fc9a74e637b7187bf7a65fcdf86b26d3155ff51d6461e56201cfdf
// NCBI PMC efetch, the span verifier's fallback after Europe PMC returned HTTP 500
// PMC10585240 fafe36ca3081a9087988bdbab92b81b613062b77abe13e6580d4fa0ce0612c3e
// PMC11620791 2892fdd6102bf46acce358e802d16bc943789901583db0dcd8e7a2586bc96cba

const limits = {
  key: "This first-line trial included HER2-positive advanced disease. Both arms received trastuzumab and chemotherapy.",
  cps: "The subgroup test was nominal. The report does not establish that benefit varies with PD-L1 score, and few events occurred below a score of one.",
  keySafety: "The report gives severe events in aggregate. It does not identify which component caused them or how many were fatal.",
  cupPfs: "Only people whose disease was controlled after induction entered randomisation. The strategy included several different treatments.",
  cupOs: "The trial lacked power for survival. The interval includes no difference and subsequent treatment was incompletely recorded.",
  profile: "This post hoc comparison was confined to people who started therapy. Selection after randomisation and the absence of an interaction test limit comparisons by profile.",
  cupSafety: "People on molecularly guided treatment had longer exposure. These unadjusted proportions among treated patients cannot separate exposure time from drug effects.",
  extension: "The extension was exploratory, with no adjustment for multiple tests. Some patients declined further follow-up and later therapies differed.",
  first: "The extension lacked power for survival. The chemotherapy group without previous metastatic chemotherapy had unusually short survival. No interaction test establishes a difference by treatment line.",
  next: "This exploratory endpoint includes deaths. Treatment decisions in an open-label trial can affect the time to subsequent therapy.",
  later: "Later therapies were chosen after randomisation. Patients could receive more than one type, and the categories can overlap.",
  exposure: "Duration includes interruptions and depends on progression and tolerability. Some patients assigned chemotherapy never started it.",
  olSafety: "Treatment duration differed. Extended surveillance focused on serious events and events of special interest, so the figures cannot describe all toxicity.",
  molecular: "Molecular response included positive but nonquantifiable disease. Missing tests after transplant and loss to follow-up limit comparisons over time.",
  response: "Molecular response was measured during treatment. These selected groups differ in prognosis and the survival clock depends on the endpoint.",
  genetics: "The genetic groups were small and some tests were missing. Associations in these patients cannot establish that another treatment would improve outcomes.",
  selection: "Clinicians selected postconsolidation therapy partly according to residual disease. Outcomes cannot establish the benefit of transplant or of omitting it.",
  transplant: "Transplant recipients differed in disease status and treatment history. The reported percentages do not estimate risk for everyone enrolled.",
  relapse: "Few relapses occurred. Findings restricted to those who relapsed cannot estimate the risk for all patients starting therapy.",
  mortality: "The count covers deaths in first remission. It does not establish that treatment caused each death.",
  switch: "Switching inhibitors differs from stopping all therapy. The main text does not give grades or a reason for each switch.",
};

type Design = Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind" | "regimen" | "assay"> & {
  slice: string;
  population: Situation;
};

const kn = { slice: "gastric-gej-treatment", population: positive, comparatorKind: "placebo" as const, ...gastric.k811 };
const cu = { slice: "cup-treatment", population: controlled, intervention: cup.guided, comparator: cup.continued, comparatorKind: "active" as const };
const mixed: Situation = { ...brca, receptorStatus: ["triple-negative", "hr-positive-her2-negative"] };
const ol = {
  slice: "metastatic-tnbc", population: mixed, intervention: ["olaparib"], comparatorKind: "active" as const,
  comparator: [{ kind: "strategy" as const, id: "physician-choice-chemotherapy" }],
  regimen: "Olaparib versus a preselected single agent (capecitabine, vinorelbine or eribulin)",
};
const designs = {
  kn, knOne: { ...kn, population: doublePositive, assay: "PD-L1 IHC 22C3 pharmDx (CPS)" },
  cu, cuNo: { ...cu, intervention: ["atezolizumab", ...cup.continued] },
  ol, olFirst: { ...ol, population: { ...mixed, phase: ["metastatic-first-line"] } },
  da: { slice: "all-treatment", ...all.dalba },
} satisfies Record<string, Design>;

const additions: Record<string, SliceAddition> = {
  "gastric-gej-treatment": {
    bindings: [], claims: [], defeaters: [],
    cohorts: [],
  },
  "cup-treatment": {
    bindings: [], claims: [], defeaters: [],
    cohorts: [
      { id: "p85-cu-target", description: "CUPISCO treated participants with an actionable molecular profile", containedIn: "cup-safety", trial: "cupisco" },
      { id: "p85-cu-no-target", description: "CUPISCO treated participants without an actionable molecular profile", containedIn: "cup-safety", trial: "cupisco" },
    ],
  },
  "metastatic-tnbc": {
    bindings: [], claims: [], defeaters: [],
    cohorts: [
      { id: "p85-ol-first", description: "No previous chemotherapy for metastatic breast cancer", containedIn: "mtnbc-olympiad", trial: "olympiad" },
      { id: "p85-ol-treated", description: "OlympiAD participants given at least one dose, 205 on olaparib and 91 on chemotherapy", containedIn: "mtnbc-olympiad", n: 296, trial: "olympiad" },
    ],
  },
  "all-treatment": {
    bindings: [], claims: [], defeaters: [],
    cohorts: [
      { id: "p85-da-assessed-2", description: "D-ALBA, patients with molecular findings 2 months after the last blinatumomab cycle", containedIn: "all-dalba", trial: "d-alba" },
      { id: "p85-da-assessed-4", description: "D-ALBA, patients with molecular findings 4 months after the last blinatumomab cycle", containedIn: "all-dalba", trial: "d-alba" },
      { id: "p85-da-assessed-6", description: "D-ALBA, patients with molecular findings 6 months after the last blinatumomab cycle", containedIn: "all-dalba", trial: "d-alba" },
      { id: "p85-da-assessed-8", description: "D-ALBA, patients with molecular findings 8 months after the last blinatumomab cycle", containedIn: "all-dalba", trial: "d-alba" },
      { id: "p85-da-assessed-10", description: "D-ALBA, patients with molecular findings 10 months after the last blinatumomab cycle", containedIn: "all-dalba", trial: "d-alba" },
      { id: "p85-da-assessed-12", description: "D-ALBA, patients with molecular findings 12 months after the last blinatumomab cycle", containedIn: "all-dalba", trial: "d-alba" },
      { id: "p85-da-eoi", description: "D-ALBA, patients classified by molecular response at the end of induction", containedIn: "all-dalba", n: 59, trial: "d-alba" },
      { id: "p85-da-cycle", description: "D-ALBA, patients classified by molecular response after two cycles of blinatumomab", containedIn: "all-dalba", n: 55, trial: "d-alba" },
      { id: "p85-da-gene", description: "D-ALBA, patients with an IKZF1 classification", containedIn: "all-dalba", n: 49, trial: "d-alba" },
      { id: "p85-da-tki", description: "D-ALBA, patients on a kinase inhibitor without chemotherapy or transplant after consolidation", containedIn: "all-dalba", n: 29, trial: "d-alba" },
      { id: "p85-da-sct", description: "D-ALBA, patients who received a transplant", containedIn: "all-dalba", trial: "d-alba" },
      { id: "p85-da-first", description: "D-ALBA, patients transplanted in first complete haematological remission", containedIn: "p85-da-sct", n: 24, trial: "d-alba" },
      { id: "p85-da-second", description: "D-ALBA, patients transplanted in second complete haematological remission", containedIn: "p85-da-sct", n: 6, trial: "d-alba" },
      { id: "p85-da-persistent", description: "D-ALBA, transplant recipients in first remission without molecular response at the primary time point", containedIn: "p85-da-first", n: 13, trial: "d-alba" },
      { id: "p85-da-tki-respond", description: "D-ALBA, molecular responders continuing only a kinase inhibitor", containedIn: "p85-da-tki", n: 27, trial: "d-alba" },
      { id: "p85-da-relapsed", description: "D-ALBA, patients who relapsed", containedIn: "all-dalba", n: 9, trial: "d-alba" },
      { id: "p85-da-assessed", description: "D-ALBA, relapses with evaluable diagnostic IKZF1 status", containedIn: "p85-da-relapsed", n: 8, trial: "d-alba" },
      { id: "p85-da-mutated", description: "D-ALBA, relapses with ABL1 mutations", containedIn: "p85-da-relapsed", n: 7, trial: "d-alba" },
      { id: "p85-da-fusion-type", description: "D-ALBA, patients classified by fusion type", containedIn: "all-dalba", trial: "d-alba" },
      { id: "p85-da-deceased", description: "D-ALBA, patients who died in first complete remission", containedIn: "all-dalba", n: 5, trial: "d-alba" },
    ],
  },
};

const readings: [string, keyof typeof designs, Endpoint, keyof typeof limits, string][] = [
  ["p85-kn-os", "kn", "overall-survival", "key", "Median overall survival was 20.0 months with pembrolizumab and 16.8 months with placebo, both with trastuzumab and chemotherapy. The final test gave P = 0.0040."],
  ["p85-kn-positive-os", "knOne", "overall-survival", "cps", "With a PD-L1 combined positive score of at least one, median overall survival was 20.1 months with pembrolizumab and 15.7 months with placebo on the same background treatment."],
  ["p85-kn-positive-hr", "knOne", "overall-survival", "cps", "In the PD-L1 positive subgroup, adding pembrolizumab gave a hazard ratio for death of 0.79 (95% CI 0.66 to 0.95, nominal P = 0.0062)."],
  ["p85-kn-cps", "kn", "overall-survival", "cps", "The authors described similar directions of the overall survival effect in patients with PD-L1 combined positive scores of ten or more and those below ten."],
  ["p85-kn-severe", "kn", "adverse-event", "keySafety", "Grade 3 to 5 adverse events occurred in 59% with pembrolizumab and 51% with placebo, each given with trastuzumab and chemotherapy."],
  ["p85-cu-pfs", "cu", "progression-free-survival", "cupPfs", "Median progression-free survival was 6.1 months with molecularly guided therapy and 4.4 months with continued chemotherapy (P = 0.0177)."],
  ["p85-cu-pfs-target", "cu", "progression-free-survival", "profile", "Among treated patients with an actionable molecular profile, median progression-free survival was 8.2 months with molecularly guided treatment and 5.5 months with chemotherapy alone."],
  ["p85-cu-pfs-target-hr", "cu", "progression-free-survival", "profile", "Among treated patients with an actionable molecular profile, the hazard ratio for progression or death with molecularly guided treatment versus chemotherapy alone was 0.62 (95% CI 0.41 to 0.93)."],
  ["p85-cu-pfs-no-target", "cuNo", "progression-free-survival", "profile", "Among treated patients without an actionable molecular profile, median progression-free survival was 5.5 months with atezolizumab plus chemotherapy and 4.5 months with chemotherapy alone."],
  ["p85-cu-pfs-no-target-hr", "cuNo", "progression-free-survival", "profile", "Among treated patients without an actionable molecular profile, the hazard ratio for progression or death with atezolizumab plus chemotherapy versus chemotherapy alone was 0.83 (95% CI 0.6 to 1.15)."],
  ["p85-cu-os", "cu", "overall-survival", "cupOs", "Median overall survival was 15.2 months with molecularly guided therapy and 12.8 months with continued chemotherapy (P = 0.0689)."],
  ["p85-cu-os-target", "cu", "overall-survival", "profile", "Among treated patients with an actionable molecular profile, median overall survival was 17.8 months with molecularly guided treatment and 14.5 months with chemotherapy alone."],
  ["p85-cu-os-target-hr", "cu", "overall-survival", "profile", "Among treated patients with an actionable molecular profile, the hazard ratio for death with molecularly guided treatment versus chemotherapy alone was 0.75 (95% CI 0.48 to 1.17)."],
  ["p85-cu-os-no-target", "cuNo", "overall-survival", "profile", "Among treated patients without an actionable molecular profile, median overall survival was 14.5 months with atezolizumab plus chemotherapy and 11 months with chemotherapy alone."],
  ["p85-cu-os-no-target-hr", "cuNo", "overall-survival", "profile", "Among treated patients without an actionable molecular profile, the hazard ratio for death with atezolizumab plus chemotherapy versus chemotherapy alone was 0.87 (95% CI 0.61 to 1.23)."],
  ["p85-cu-profiles", "cu", "progression-free-survival", "profile", "The authors described a consistent direction of the progression-free survival result across subgroups. They reported no test of whether benefit differed by molecular profile."],
  ["p85-cu-any", "cu", "adverse-event", "cupSafety", "Any adverse event was recorded in 297 of 312 patients on molecularly guided therapy and 90 of 102 on continued chemotherapy."],
  ["p85-cu-fatal", "cu", "adverse-event", "cupSafety", "An adverse event with a fatal outcome was recorded in 15 of 312 patients on molecularly guided therapy and 0 of 102 on continued chemotherapy."],
  ["p85-cu-related", "cu", "adverse-event", "cupSafety", "A treatment-related adverse event was recorded in 269 of 312 patients on molecularly guided therapy and 85 of 102 on continued chemotherapy."],
  ["p85-cu-study", "cu", "adverse-event", "cupSafety", "Study withdrawal due to an adverse event was recorded in 14 of 312 patients on molecularly guided therapy and 0 of 102 on continued chemotherapy."],
  ["p85-cu-stop", "cu", "treatment-discontinuation", "cupSafety", "Treatment withdrawal due to an adverse event was recorded in 84 of 312 patients on molecularly guided therapy and 17 of 102 on continued chemotherapy."],
  ["p85-cu-related-stop", "cu", "treatment-discontinuation", "cupSafety", "Treatment withdrawal due to a treatment-related adverse event was recorded in 75 of 312 patients on molecularly guided therapy and 17 of 102 on continued chemotherapy."],
  ["p85-cu-grade", "cu", "adverse-event", "cupSafety", "A grade 3 to 5 adverse event was recorded in 205 of 312 patients on molecularly guided therapy and 44 of 102 on continued chemotherapy."],
  ["p85-cu-related-grade", "cu", "adverse-event", "cupSafety", "A grade 3 to 5 treatment-related adverse event was recorded in 153 of 312 patients on molecularly guided therapy and 37 of 102 on continued chemotherapy."],
  ["p85-cu-serious", "cu", "adverse-event", "cupSafety", "A serious adverse event was recorded in 119 of 312 patients on molecularly guided therapy and 15 of 102 on continued chemotherapy."],
  ["p85-cu-serious-stop", "cu", "treatment-discontinuation", "cupSafety", "Treatment withdrawal due to a serious adverse event was recorded in 25 of 312 patients on molecularly guided therapy and 1 of 102 on continued chemotherapy."],
  ["p85-cu-related-serious", "cu", "adverse-event", "cupSafety", "A treatment-related serious adverse event was recorded in 55 of 312 patients on molecularly guided therapy and 7 of 102 on continued chemotherapy."],
  ["p85-ol-os", "ol", "overall-survival", "extension", "At extended follow-up, median overall survival was 19.3 months with olaparib and 17.1 months with physician’s choice chemotherapy."],
  ["p85-ol-first", "olFirst", "overall-survival", "first", "Without previous chemotherapy for metastatic disease, median overall survival was 22.6 months with olaparib and 14.7 months with chemotherapy."],
  ["p85-ol-first-hr", "olFirst", "overall-survival", "first", "Without previous chemotherapy for metastatic disease, the hazard ratio for death with olaparib versus chemotherapy was 0.55 (95% CI 0.33 to 0.95)."],
  ["p85-ol-three", "ol", "overall-survival", "extension", "In the overall trial, estimated survival at three years was 27.9% with olaparib and 21.2% with chemotherapy."],
  ["p85-ol-first-three", "olFirst", "overall-survival", "first", "In the subgroup without prior chemotherapy for metastatic disease, estimated survival at three years was 40.8% with olaparib and 12.8% with chemotherapy."],
  ["p85-ol-strata", "ol", "overall-survival", "first", "The authors reported numerically longer median survival with olaparib across subgroups defined by hormone receptors, prior metastatic chemotherapy and prior platinum exposure."],
  ["p85-ol-tfst", "ol", "time-to-treatment", "next", "Median time to first subsequent cancer therapy or death was 9.4 months with olaparib and 4.3 months with chemotherapy."],
  ["p85-ol-tfst-hr", "ol", "time-to-treatment", "next", "For first subsequent cancer therapy or death, the hazard ratio with olaparib versus chemotherapy was 0.36 (95% CI 0.27 to 0.5)."],
  ["p85-ol-tsst", "ol", "time-to-treatment", "next", "Median time to second subsequent cancer therapy or death was 14.3 months with olaparib and 10.5 months with chemotherapy."],
  ["p85-ol-tsst-hr", "ol", "time-to-treatment", "next", "For second subsequent cancer therapy or death, the hazard ratio with olaparib versus chemotherapy was 0.54 (95% CI 0.4 to 0.72)."],
  ["p85-ol-duration", "ol", "treatment-received", "exposure", "Median time on treatment was 8.2 months with olaparib and 3.4 months with chemotherapy."],
  ["p85-ol-on-1", "ol", "treatment-received", "exposure", "Among patients who started treatment, 27.8% on olaparib and 9.9% on chemotherapy received treatment for at least 1 year."],
  ["p85-ol-on-2", "ol", "treatment-received", "exposure", "Among patients who started treatment, 13.7% on olaparib and 1.1% on chemotherapy received treatment for at least 2 years."],
  ["p85-ol-on-3", "ol", "treatment-received", "exposure", "At least three years of treatment was recorded for 18 of 205 patients on olaparib and none of 91 on chemotherapy."],
  ["p85-ol-on-4", "ol", "treatment-received", "exposure", "At least four years of treatment was recorded for 13 of 205 patients on olaparib and none of 91 on chemotherapy."],
  ["p85-ol-later-parp", "ol", "treatment-received", "later", "The investigators recorded a subsequent PARP inhibitor for 4 of 205 patients assigned olaparib and 12 of 97 assigned chemotherapy."],
  ["p85-ol-later-platinum", "ol", "treatment-received", "later", "The investigators recorded subsequent platinum chemotherapy for 88 of 205 patients assigned olaparib and 47 of 97 assigned chemotherapy."],
  ["p85-ol-later-cytotoxic", "ol", "treatment-received", "later", "The investigators recorded other subsequent cytotoxic chemotherapy for 136 of 205 patients assigned olaparib and 71 of 97 assigned chemotherapy."],
  ["p85-ol-later-hormone", "ol", "treatment-received", "later", "The investigators recorded subsequent hormonal therapy for 42 of 205 patients assigned olaparib and 25 of 97 assigned chemotherapy."],
  ["p85-ol-later-targeted", "ol", "treatment-received", "later", "The investigators recorded subsequent targeted or biological therapy for 38 of 205 patients assigned olaparib and 24 of 97 assigned chemotherapy."],
  ["p85-ol-later-other", "ol", "treatment-received", "later", "The investigators recorded another category of subsequent therapy for 8 of 205 patients assigned olaparib and 4 of 97 assigned chemotherapy."],
  ["p85-ol-later-none", "ol", "treatment-received", "later", "The investigators recorded no subsequent cancer therapy for 33 of 205 patients assigned olaparib and 17 of 97 assigned chemotherapy."],
  ["p85-ol-later-continuing", "ol", "treatment-received", "later", "At the cutoff, 10 of 205 patients assigned olaparib and none of 97 assigned chemotherapy were still on study treatment."],
  ["p85-ol-prior", "ol", "adverse-event", "olSafety", "At the prespecified survival analysis, serious adverse events were reported in 16.6% with olaparib and 16.5% with chemotherapy."],
  ["p85-ol-serious", "ol", "adverse-event", "olSafety", "At extended follow-up, serious adverse events were reported in 18% with olaparib and 16.5% with chemotherapy. During the extension, investigators reported no new serious events attributed to olaparib or new events of special interest. They reported no cases of myelodysplastic syndrome, acute myeloid leukaemia or pneumonitis throughout the study."],
  ["p85-ol-anaemia", "ol", "adverse-event", "olSafety", "At both survival analyses, investigators recorded anaemia as a serious adverse event in 2.4% with olaparib and 2.2% with chemotherapy."],
  ["p85-ol-stop", "ol", "treatment-discontinuation", "olSafety", "At extended follow-up, treatment discontinuation due to an adverse event was reported in 5.4% with olaparib and 6.6% with chemotherapy."],
  ["p85-da-itt", "da", "mrd-negativity", "molecular", "After two cycles of blinatumomab, molecular response was 52% by intention to treat in the initial analysis."],
  ["p85-da-month-2", "da", "mrd-negativity", "molecular", "At 2 months after the last blinatumomab cycle, the reported molecular response rate was 75%."],
  ["p85-da-month-4", "da", "mrd-negativity", "molecular", "At 4 months after the last blinatumomab cycle, the reported molecular response rate was 77%."],
  ["p85-da-month-6", "da", "mrd-negativity", "molecular", "At 6 months after the last blinatumomab cycle, the reported molecular response rate was 70.1%."],
  ["p85-da-month-8", "da", "mrd-negativity", "molecular", "At 8 months after the last blinatumomab cycle, the reported molecular response rate was 85%."],
  ["p85-da-month-10", "da", "mrd-negativity", "molecular", "At 10 months after the last blinatumomab cycle, the reported molecular response rate was 90%."],
  ["p85-da-month-12", "da", "mrd-negativity", "molecular", "At 12 months after the last blinatumomab cycle, the reported molecular response rate was 93%."],
  ["p85-da-eoi-dfs", "da", "disease-free-survival", "response", "Disease-free survival from the end of induction was 100% in molecular responders and 68.6% in nonresponders (P = 0.018)."],
  ["p85-da-cycle-dfs", "da", "disease-free-survival", "response", "After two cycles of blinatumomab, disease-free survival was 82.9% for molecular responders and 75.7% for patients with detectable residual disease."],
  ["p85-da-cycle-os", "da", "overall-survival", "response", "Overall survival was 89.4% for molecular responders after two cycles of blinatumomab and 84.2% for patients with detectable residual disease."],
  ["p85-da-gene-dfs", "da", "disease-free-survival", "genetics", "Disease-free survival was 45.5% with IKZF1plus, 82.3% without an IKZF1 deletion and 74% with an isolated deletion (P = 0.029)."],
  ["p85-da-care-tki", "da", "treatment-received", "selection", "After consolidation, 29 patients continued a kinase inhibitor without chemotherapy or transplant."],
  ["p85-da-care-first", "da", "treatment-received", "selection", "After consolidation, 24 patients received a transplant in first complete remission."],
  ["p85-da-care-second", "da", "treatment-received", "selection", "After consolidation, 6 patients received a transplant in second complete remission."],
  ["p85-da-tki-mr", "da", "mrd-negativity", "selection", "After dasatinib and blinatumomab, molecular response was recorded in 27 of 29 patients continuing only a kinase inhibitor (93.1%)."],
  ["p85-da-tki-chr", "da", "complete-response", "selection", "At follow-up, persistent complete haematological remission was recorded in 28 of 29 patients continuing only a kinase inhibitor (96.5%)."],
  ["p85-da-sct-mrd", "da", "mrd-negativity", "selection", "At the primary endpoint, absence of molecular response was recorded in 13 of 24 patients transplanted in first remission (54.2%)."],
  ["p85-da-sct-chr", "da", "complete-response", "selection", "At follow-up, survival in complete haematological remission was recorded in 20 of 24 patients transplanted in first remission (83.3%)."],
  ["p85-da-tki-two", "da", "mrd-negativity", "selection", "Among the 27 molecular responders who continued only a kinase inhibitor, 20 responded after two cycles of blinatumomab."],
  ["p85-da-tki-further", "da", "mrd-negativity", "selection", "Among the 27 molecular responders who continued only a kinase inhibitor, 7 responded after further cycles of blinatumomab."],
  ["p85-da-sct-clear", "da", "mrd-negativity", "selection", "Among the 13 transplant recipients without molecular response at the primary time point, two became molecularly negative with further blinatumomab."],
  ["p85-da-sct-relapse", "da", "clinical-progression", "selection", "Of 24 patients transplanted in first remission, 1 relapsed one month after transplant."],
  ["p85-da-sct-died", "da", "adverse-event", "selection", "Of 24 patients transplanted in first remission, 3 died of complications."],
  ["p85-da-second-died", "da", "overall-survival", "selection", "Of 6 patients transplanted in second remission, 3 died."],
  ["p85-da-second-alive", "da", "complete-response", "selection", "Of 6 patients transplanted in second remission, 3 remained alive in second remission."],
  ["p85-da-mortality-first", "da", "adverse-event", "transplant", "Transplant-related mortality was 12.5% for transplants in first remission."],
  ["p85-da-mortality-all", "da", "adverse-event", "transplant", "Transplant-related mortality was 13.7% across all transplants."],
  ["p85-da-relapses", "da", "clinical-progression", "relapse", "Nine patients relapsed after the D-ALBA regimen."],
  ["p85-da-interval", "da", "time-to-recurrence", "relapse", "Among those who relapsed, the median time from complete haematological remission to relapse was 4.4 months."],
  ["p85-da-blood", "da", "clinical-progression", "relapse", "Of nine relapses, 4 were haematological."],
  ["p85-da-cns", "da", "cns-recurrence", "relapse", "Of nine relapses, 4 involved the central nervous system."],
  ["p85-da-nodal", "da", "clinical-progression", "relapse", "Of nine relapses, 1 involved a lymph node."],
  ["p85-da-salvage", "da", "overall-survival", "relapse", "Three of the nine patients who relapsed were alive after salvage treatment and transplant."],
  ["p85-da-ikzf", "da", "clinical-progression", "genetics", "Four of eight evaluable relapses had the IKZF1plus signature at diagnosis."],
  ["p85-da-abl", "da", "clinical-progression", "genetics", "The investigators detected ABL1 mutations in seven patients at relapse or when residual disease rose."],
  ["p85-da-t315i", "da", "clinical-progression", "genetics", "Of seven patients with ABL1 mutations at relapse or rising residual disease, 6 had T315I."],
  ["p85-da-e255k", "da", "clinical-progression", "genetics", "Of seven patients with ABL1 mutations at relapse or rising residual disease, 1 had E255K."],
  ["p85-da-combined", "da", "clinical-progression", "genetics", "Four patients who relapsed had both IKZF1plus and T315I."],
  ["p85-da-fusion", "da", "clinical-progression", "genetics", "Relapse was reported in 14.6% of p190 cases and 13.6% of p210 cases."],
  ["p85-da-fusion-time", "da", "time-to-recurrence", "relapse", "The reported times to recurrence were 3.9 months for p190 and 24.3 months for p210."],
  ["p85-da-deaths", "da", "overall-survival", "mortality", "Five deaths occurred in first complete haematological remission."],
  ["p85-da-death-pneumonia", "da", "adverse-event", "mortality", "One of the five deaths in first remission was due to pneumonia during induction."],
  ["p85-da-death-endocarditis", "da", "adverse-event", "mortality", "One of the five deaths in first remission was due to endocarditis."],
  ["p85-da-death-transplant", "da", "adverse-event", "mortality", "Of five deaths in first remission, 3 occurred after transplant."],
  ["p85-da-switch", "da", "treatment-discontinuation", "switch", "Six patients switched tyrosine kinase inhibitors. Pleural effusion was the most common adverse event."],
];

// The original event-free survival result already has a binding in all-treatment.
const dalba = additions["all-treatment"];
dalba.claims.push({
  id: "p85-da-efs-claim", kind: "rate", situation: all.dalba.population, intervention: all.dalba.intervention,
  statement: "At a median follow-up of 53 months, D-ALBA reported event-free survival of 74.6%.",
  outcome: { endpoint: "event-free-survival" },
  evidence: [{ result: "all-dalba-efs", direction: "supports", inference: "single-arm" }],
});
dalba.defeaters.push({
  id: "p85-da-efs-no-control", kind: "undercutting", status: "open",
  target: { claim: "p85-da-efs-claim" }, basis: { result: "all-dalba-efs" },
  statement: "D-ALBA had no concurrent treatment control. Median follow-up describes observation time and does not specify a survival landmark.",
});

const results = new Map(Object.keys(batch).flatMap(pmid => paperResults[pmid])
  .flatMap(r => "id" in r && r.id && "endpointType" in r ? [[r.id, r] as const] : []));

for (const [result, route, endpoint, limitation, statement] of readings) {
  const r = results.get(result);
  if (!r) throw new Error("Missing Pool 85 result " + result);
  const { slice, population, comparatorKind, ...arms }: Design = designs[route];
  const extra = additions[slice];
  const single = comparatorKind === "none";
  const safety = r.endpointType === "safety";
  const association = r.groupBasis === "measured-characteristic";
  const randomized = r.groupBasis === "assigned-treatment" && r.subgroup?.formedAt !== "after-randomization"
    && !safety && r.kind !== "reported-percentage" && r.kind !== "observed-proportion" && r.kind !== "continuous-summary";
  const limit = limits[limitation];
  const applicability: Record<string, string> = {};
  if (r.subgroup && !r.subgroup.prespecified) applicability.subgroup = limit;
  if (r.analysis === "post-hoc" || r.analysis === "exploratory") applicability.analysis = limit;
  if (r.groupBasis === "received-treatment") applicability.confounded = limit;
  if (randomized && r.kind === "relative-effect" && r.confidenceInterval && r.confidenceInterval.lower < 1 && r.confidenceInterval.upper > 1) {
    applicability.imprecise = limit;
  }
  const claim = result + "-claim";
  extra.bindings.push({ result, population, endpoint, comparatorKind, ...arms });
  extra.claims.push({
    id: claim, statement, situation: population, ...arms, outcome: { endpoint, timeOrigin: r.timeOrigin },
    kind: safety ? "safety" : randomized ? "effect" : association ? "prognosis" : "rate",
    evidence: [{
      result, direction: "supports", applicability,
      inference: randomized ? (r.subgroup ? "randomized-subgroup" : "randomized-comparison")
        : association ? "prognostic-association" : single ? "single-arm" : "rate-description",
    }],
  });
  extra.defeaters.push({
    id: result + (single ? "-no-control" : "-limit"), target: { claim }, basis: { result },
    kind: "undercutting", status: single ? "open" : "residual",
    statement: single ? "D-ALBA had no concurrent treatment control. " + limit : limit,
  });
}

export function appendPool85(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra = additions[name];
  if (!extra) return;
  Object.assign(slice, {
    bindings: [...slice.bindings, ...extra.bindings],
    claims: [...slice.claims, ...extra.claims],
    defeaters: [...slice.defeaters, ...extra.defeaters],
    cohorts: [...slice.cohorts, ...extra.cohorts],
  });
}
