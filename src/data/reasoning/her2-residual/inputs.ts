import type { ModelInputInput } from "@/lib/reasoning/argument";

/**
 * The numbers a planning model for adjuvant treatment of HER2-positive residual disease needs, each traced to the
 * claim that carries it, declared a judgment, or named as unsourced. No decision tool in src/data/decision-tools
 * covers this decision, so every input is for the named planning model rather than a card.
 *
 * A model built from these takes a baseline outlook by residual cancer burden on trastuzumab alone (Symmans), applies
 * KATHERINE's relative effect for T-DM1 and then DESTINY-Breast05's for T-DXd against T-DM1. Each of those steps
 * crosses a population: the judgment inputs below say which.
 */
const MODEL = "her2-residual-adjuvant-plan";

export const inputs: ModelInputInput[] = [
  { id: "her2-tdm1-idfs-hr", use: MODEL, label: "Invasive disease-free survival hazard ratio, T-DM1 against trastuzumab (KATHERINE final analysis)",
    values: [0.54, 0.44, 0.66], basis: "claim", claim: "her2-tdm1-idfs-residual" },
  { id: "her2-tdm1-idfs-7y", use: MODEL, label: "7-year invasive disease-free survival, T-DM1 against trastuzumab (%)",
    values: [80.8, 67.1], basis: "claim", claim: "her2-tdm1-idfs-residual" },
  { id: "her2-tdm1-idfs-3y", use: MODEL, label: "3-year invasive disease-free survival, T-DM1 against trastuzumab, first analysis (%)",
    values: [88.3, 77.0], basis: "claim", claim: "her2-tdm1-idfs-residual" },
  { id: "her2-tdm1-os-hr", use: MODEL, label: "Overall survival hazard ratio, T-DM1 against trastuzumab (KATHERINE second interim survival analysis)",
    values: [0.66, 0.51, 0.87], basis: "claim", claim: "her2-tdm1-os-residual" },
  { id: "her2-tdm1-os-7y", use: MODEL, label: "7-year overall survival, T-DM1 against trastuzumab (%)",
    values: [89.1, 84.4], basis: "claim", claim: "her2-tdm1-os-residual" },
  { id: "her2-tdm1-idfs-hr-after-dual", use: MODEL, label: "Invasive disease-free survival hazard ratio for T-DM1 after neoadjuvant pertuzumab",
    values: [0.54], basis: "claim", claim: "her2-tdm1-effect-after-dual-blockade",
    derivation: "The whole-trial KATHERINE estimate, applied to the fifth who had a second HER2 agent before surgery; the stratum's own estimate is unread (defeater katherine-prior-pertuzumab-estimate-unread)." },
  { id: "her2-tdm1-idfs-hr-by-receptor-and-nodes", use: MODEL, label: "T-DM1 invasive disease-free survival hazard ratio by hormone receptor status and by ypN status (KATHERINE stratification factors)",
    basis: "unsourced", note: "Not read: the KATHERINE NEJM full text refused automated reading and the abstracts and label do not print them. A model that varies T-DM1's effect by these factors has no source here." },
  { id: "her2-tdm1-grade3-ae", use: MODEL, label: "Grade 3 or higher adverse events, T-DM1 against trastuzumab (%)",
    values: [26.1, 15.7], basis: "claim", claim: "her2-tdm1-toxicity" },
  { id: "her2-tdm1-discontinuation", use: MODEL, label: "Stopped for an adverse reaction, T-DM1 against trastuzumab, KATHERINE (%)",
    values: [18, 2.1], basis: "claim", claim: "her2-tdm1-toxicity" },
  { id: "her2-tdm1-thrombocytopenia-after-platinum", use: MODEL, label: "Grade 3-4 thrombocytopenia on T-DM1, after and without neoadjuvant platinum (%)",
    values: [13.5, 3.8], basis: "claim", claim: "her2-tdm1-toxicity" },
  { id: "her2-tdxd-idfs-hr", use: MODEL, label: "Invasive disease-free survival hazard ratio, T-DXd against T-DM1 (DESTINY-Breast05)",
    values: [0.47, 0.34, 0.66], basis: "claim", claim: "her2-tdxd-idfs-vs-tdm1" },
  { id: "her2-tdxd-idfs-3y", use: MODEL, label: "3-year invasive disease-free survival, T-DXd against T-DM1 (%)",
    values: [92.4, 83.7], basis: "claim", claim: "her2-tdxd-idfs-vs-tdm1" },
  { id: "her2-tdxd-os-hr", use: MODEL, label: "Overall survival hazard ratio, T-DXd against T-DM1",
    values: [0.61], basis: "unsourced",
    note: "OnCo's DESTINY-Breast05 trial record states 0.61 (95% CI 0.34 to 1.10) as immature. Neither the NEJM abstract nor the US label prints it, and the full text refused automated reading, so the figure has no source OnCo has read (claim her2-no-reported-os-benefit-tdxd)." },
  { id: "her2-tdxd-ild", use: MODEL, label: "Adjudicated drug-related interstitial lung disease, T-DXd against T-DM1 (%)",
    values: [9.6, 1.6], basis: "claim", claim: "her2-tdxd-toxicity" },
  { id: "her2-tdxd-discontinuation", use: MODEL, label: "Stopped T-DXd for an adverse reaction, DESTINY-Breast05 (%)",
    values: [18], basis: "claim", claim: "her2-tdxd-toxicity" },
  { id: "her2-tdm1-discontinuation-db05", use: MODEL, label: "Stopped T-DM1 for an adverse reaction, DESTINY-Breast05 control arm (%)",
    basis: "unsourced", note: "The Enhertu label gives the T-DXd figure only; the paper's safety table refused automated reading." },
  { id: "her2-tdxd-effect-in-ypn0-operable", use: MODEL, label: "T-DXd against T-DM1 for operable disease that is node-negative at surgery",
    basis: "judgment", note: "Outside DESTINY-Breast05's eligibility (node-positive at surgery or inoperable at diagnosis). A planner who applies 0.47 here extrapolates; one who does not keeps T-DM1 as KATHERINE's standard." },
  { id: "her2-tdm1-effect-constant-by-rcb", use: MODEL, label: "T-DM1's relative effect assumed the same in every RCB class",
    basis: "judgment", note: "No RCB-specific estimate from KATHERINE has been read; applying 0.54 to Symmans's RCB-I, II and III baselines assumes proportional benefit." },
  { id: "her2-neratinib-residual-idfs-hr", use: MODEL, label: "Invasive disease-free survival hazard ratio, neratinib against placebo, hormone receptor-positive residual disease after trastuzumab",
    values: [0.60, 0.33, 1.07], basis: "claim", claim: "her2-neratinib-after-trastuzumab" },
  { id: "her2-neratinib-residual-os-hr", use: MODEL, label: "Overall survival hazard ratio, neratinib against placebo, same subset",
    values: [0.47, 0.23, 0.92], basis: "claim", claim: "her2-neratinib-after-trastuzumab" },
  { id: "her2-neratinib-after-tdm1-hr", use: MODEL, label: "Neratinib's hazard ratio after adjuvant T-DM1",
    values: [0.60], basis: "claim", claim: "her2-neratinib-after-tdm1",
    derivation: "ExteNET's residual-disease estimate after trastuzumab, borrowed under the translation claim's assumption." },
  { id: "her2-neratinib-grade3-diarrhoea", use: MODEL, label: "Grade 3 diarrhoea without prophylaxis, neratinib against placebo (%)",
    values: [40, 2], basis: "claim", claim: "her2-neratinib-diarrhoea" },
  { id: "her2-rfs-10y-by-rcb-on-trastuzumab", use: MODEL, label: "10-year relapse-free survival on trastuzumab by RCB class (RCB-I, RCB-II, RCB-III, %)",
    values: [77, 47, 21], basis: "claim", claim: "her2-rcb-separates-outcome-on-trastuzumab" },
  { id: "her2-rfs-5y-by-rcb-on-trastuzumab", use: MODEL, label: "5-year relapse-free survival on trastuzumab by RCB class (RCB-I, RCB-II, RCB-III, %)",
    values: [81, 74, 21], basis: "claim", claim: "her2-rcb-separates-outcome-on-trastuzumab" },
  { id: "her2-efs-hr-per-rcb-unit", use: MODEL, label: "Event-free survival hazard ratio per unit of RCB score, hormone receptor-negative and positive HER2-positive disease",
    values: [2.10, 1.69], basis: "claim", claim: "her2-rcb-prognostic-by-hormone-receptor" },
  { id: "her2-baseline-clock-shift", use: MODEL, label: "Symmans's rates measured from diagnosis used as a baseline from surgery",
    basis: "judgment", note: "Symmans counts relapse-free survival from diagnosis, before neoadjuvant treatment and the surgery KATHERINE randomized after; Yau from the start of neoadjuvant treatment. A model that treats the 10-year rate as 10 years from surgery shifts the clock." },
];
