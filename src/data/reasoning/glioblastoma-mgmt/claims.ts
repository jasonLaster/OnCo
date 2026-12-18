import type { ClaimInput } from "@/lib/reasoning/argument";
import { absenceClaims } from "./claims-absence";
import { trialClaims } from "./claims-trials";
import { INITIAL, M, MAINTENANCE, OLDER } from "./situations";

const guideline = (text: string) => ({
  direction: "supports" as const, inference: "guideline" as const,
  quote: { label: "ASCO-SNO guideline, abstract recommendations", url: "https://pubmed.ncbi.nlm.nih.gov/34898238/", checkedOn: "2026-12-11", text },
});

// Eligibility lines are read from the trial's own registry record or abstract, checked on the day below. They state who
// the trial enrolled, so a decision label that prints a Karnofsky threshold or an age range rests on a quoted source.
const enrolled = (label: string, url: string, text: string) => ({
  direction: "supports" as const, inference: "guideline" as const, quote: { label, url, checkedOn: "2026-12-11", text },
});

export const claims: ClaimInput[] = [
  ...trialClaims, ...absenceClaims,
  {
    id: "gbm-ef-eligibility", kind: "practice", situation: MAINTENANCE,
    statement: "EF-14 enrolled people who had finished concomitant chemoradiation and whose Karnofsky score was at least 70.",
    evidence: [enrolled("EF-14, ClinicalTrials.gov inclusion criteria", "https://clinicaltrials.gov/study/NCT00916409", "Karnofsky scale ≥ 70")],
  },
  {
    id: "gbm-ceteg-eligibility", kind: "practice", situation: M,
    statement: "CeTeG enrolled adults aged 18 to 70 years with newly diagnosed methylated glioblastoma and a Karnofsky score of 70% or higher.",
    evidence: [enrolled("CeTeG/NOA-09, Methods", "https://pubmed.ncbi.nlm.nih.gov/30782343/",
      "we enrolled patients from 17 German university hospitals who were aged 18-70 years, with newly diagnosed glioblastoma with methylated MGMT promoter, and a Karnofsky Performance Score of 70% and higher.")],
  },
  {
    id: "gbm-standard", kind: "practice", situation: INITIAL, premises: ["gbm-stupp"],
    statement: "ASCO and SNO recommend radiation with concurrent temozolomide followed by adjuvant temozolomide for newly diagnosed IDH-wildtype glioblastoma.",
    evidence: [guideline("Concurrent TMZ and RT should be offered to patients with newly diagnosed glioblastoma, IDH-wildtype, CNS WHO grade 4 followed by 6 months of adjuvant TMZ.")],
  },
  {
    id: "gbm-short-course", kind: "practice", situation: OLDER, premises: ["gbm-perry-os"],
    statement: "When the burden of conventional chemoradiation may outweigh the benefit, the guideline allows short-course radiation with temozolomide.",
    evidence: [guideline("In situations in which the benefits of 6-week RT plus TMZ may not outweigh the harms, hypofractionated RT plus TMZ is reasonable.")],
  },
  {
    id: "gbm-single", kind: "practice", situation: OLDER,
    premises: ["gbm-noa-os", "gbm-noa-m", "gbm-noa-u", "gbm-nordic-os", "gbm-nordic-marker"],
    statement: "For older people with poor function or concerns about toxicity or prognosis, options include supportive care alone, radiation alone for unmethylated tumours or temozolomide alone for methylated tumours.",
    evidence: [guideline("In patients age ≥ 60 to ≥ 70 years, with poor performance status or for whom toxicity or prognosis are concerns, best supportive care alone, RT alone (for MGMT promoter unmethylated tumors), or TMZ alone (for MGMT promoter methylated tumors) are reasonable treatment options.")],
  },
  {
    id: "gbm-mgmt", kind: "translation", situation: INITIAL,
    premises: ["gbm-hegi-prognosis", "gbm-hegi-interaction", "gbm-perry-interaction", "gbm-single"],
    statement: "MGMT status can guide single-treatment discussions in older adults, but these interaction tests cannot establish that adding temozolomide has no benefit in unmethylated disease.",
    regimen: "single-treatment-choice-guided-by-mgmt-status",
    assumptions: [{
      id: "mgmt-findings-carry-to-single-treatment-choice", kind: "effect-homogeneity",
      statement: "The MGMT findings and the guideline options are carried into one discussion of single treatment guided by MGMT status. Historical histological cohorts inform discussion in IDH-wildtype glioblastoma. The magnitude of any treatment effect can differ with molecular selection, radiation schedule and fitness.",
      from: ["gbm-hegi-prognosis", "gbm-hegi-interaction", "gbm-perry-interaction", "gbm-single"],
      bridges: ["regimen"], carries: "direction-only", failsTo: "source-does-not-apply",
    }],
  },
];
