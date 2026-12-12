import type { Cohort } from "@/lib/reasoning/argument";

/**
 * The patient groups the early and perioperative triple-negative results count, and which lies inside which. Each
 * description is the paper's own, and each size is one the abstract (or the registry record) gives.
 */
export const perioperativeCohorts: Cohort[] = [
  { id: "brightness-itt", description: "BrighTNess randomised patients with stage II-III triple-negative breast cancer: paclitaxel with carboplatin and veliparib, paclitaxel with carboplatin, or paclitaxel, each then followed by doxorubicin and cyclophosphamide", n: 634, trial: "brightness" },
  { id: "brightness-safety", description: "BrighTNess patients who received at least one dose of study treatment", n: 628, containedIn: "brightness-itt", trial: "brightness" },
  { id: "calgb-40603-itt", description: "CALGB 40603: 443 patients with stage II-III triple-negative breast cancer randomised in a two-by-two design to carboplatin and/or bevacizumab with weekly paclitaxel then dose-dense doxorubicin and cyclophosphamide", n: 443, trial: "calgb-40603" },
  { id: "neopact-eligible", description: "NeoPACT: 115 patients with stage I-III triple-negative breast cancer given six cycles of carboplatin, docetaxel and pembrolizumab, a single group at two sites", n: 115, trial: "neopact" },
  { id: "neopact-pcr-evaluable", description: "NeoPACT patients evaluable for pathologic response", n: 111, containedIn: "neopact-eligible", trial: "neopact" },
  { id: "bre12-158-secondary-analysis", description: "BRE12-158 patients in the preplanned ctDNA and circulating tumour cell analysis: triple-negative disease with residual disease after neoadjuvant chemotherapy", n: 196, trial: "bre12-158" },
  { id: "bre12-158-ctdna-survival", description: "BRE12-158 patients whose ctDNA was analysed against survival", n: 142, containedIn: "bre12-158-secondary-analysis", trial: "bre12-158" },
  { id: "geparnuevo-window-phase", description: "GeparNuevo patients who took part in the window phase, in which durvalumab or placebo was given alone before chemotherapy", n: 117, containedIn: "geparnuevo-itt" },
  { id: "geparnuevo-node-positive", description: "GeparNuevo patients with nodal involvement at baseline (exploratory subgroup; size not in the abstract)", containedIn: "geparnuevo-itt" },
  { id: "keynote-522-pro-neoadjuvant", description: "KEYNOTE-522 patients in the neoadjuvant-phase patient-reported outcome analysis: 762 given pembrolizumab and 383 given placebo", containedIn: "keynote-522-itt", trial: "keynote-522" },
  { id: "keynote-522-pro-adjuvant", description: "KEYNOTE-522 patients in the adjuvant-phase patient-reported outcome analysis: 539 given pembrolizumab and 308 given placebo", containedIn: "keynote-522-itt", trial: "keynote-522" },
  { id: "c-trak-tn-pembrolizumab-started", description: "c-TRAK TN ctDNA-positive patients who started pembrolizumab", n: 5, containedIn: "c-trak-tn-intervention", trial: "c-trak-tn" },
  { id: "garcia-murillas-main", description: "Main cohort of the UK ctDNA relapse-detection study: 101 women with early breast cancer of any hormone receptor and HER2 status and mutations identified", n: 101 },
  { id: "garcia-murillas-combined", description: "Combined cohort of the same study: 144 patients, including 43 from an earlier proof-of-principle study", n: 144, overlapsWith: ["garcia-murillas-main"] },
  { id: "garcia-murillas-relapse-sites", description: "Patients in the same study whose relapse site is reported (extracranial 23, brain only 6)", overlapsWith: ["garcia-murillas-combined"] },
  { id: "rw-two-centre-pembrolizumab-tnbc", description: "Patients with early triple-negative breast cancer given pembrolizumab with chemotherapy in 2021 to 2023 at a comprehensive cancer centre and a community hospital, excluding trial participants", n: 233 },
  { id: "neo-real-irae-cohort", description: "Neo-Real/GBECAM0123 patients in the immune-related adverse event analysis, ten Brazilian centres", n: 368, overlapsWith: ["neo-real-all"] },
  { id: "us-19-site-kn522-regimen", description: "Patients at 19 United States sites who received at least one dose of the KEYNOTE-522 regimen for early-stage triple-negative breast cancer", n: 675 },
  { id: "melanoma-adjuvant-anti-pd1-cohort", description: "Patients with resected stage III or IV melanoma given adjuvant anti-PD-1 at 8 academic centres in the United States and Australia, 2015 to 2020", n: 387 },
  { id: "melanoma-adjuvant-anti-pd1-chronic", description: "Patients in that melanoma cohort with a chronic immune-related adverse event, one that persisted at least 12 weeks after treatment stopped", n: 167, containedIn: "melanoma-adjuvant-anti-pd1-cohort" },
];
