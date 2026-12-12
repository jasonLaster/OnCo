import type { Defeater } from "@/lib/reasoning/argument";

const nonProportional = {
  label: "Simultaneous inference for survival functions, worked example on the KEYNOTE-048 published curves", checkedOn: "2026-12-11",
  url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC11025310/",
  text: "The survival curves shown in this study exhibit obvious properties of non-proportional hazards. For the comparison of pembrolizumab alone versus cetuximab with chemotherapy, survival curves were crossing, with better survival under cetuximab with chemotherapy in the first eight months and subsequent better survival under pembrolizumab.",
};
const allocation = {
  label: "KEYNOTE-048, Methods", checkedOn: "2026-12-11", url: "https://pubmed.ncbi.nlm.nih.gov/31679945/",
  text: "Participants were stratified by PD-L1 expression, p16 status, and performance status and randomly allocated (1:1:1) to pembrolizumab alone, pembrolizumab plus a platinum and 5-fluorouracil (pembrolizumab with chemotherapy), or cetuximab plus a platinum and 5-fluorouracil (cetuximab with chemotherapy).",
};
const tolerate = {
  label: "De-ESCALaTE HPV, Interpretation", checkedOn: "2026-12-11", url: "https://pubmed.ncbi.nlm.nih.gov/30449623/",
  text: "Cisplatin and radiotherapy should be used as the standard of care for HPV-positive low-risk patients who are able to tolerate cisplatin.",
};

export const defeaters: Defeater[] = [
  ...["k048-mono-cps20", "k048-mono-cps1", "k048-mono-total"].map((claim): Defeater => ({
    id: "hn-" + claim + "-crossing", kind: "undercutting", status: "residual", target: { claim: "hn-" + claim },
    statement: "The survival curves for pembrolizumab alone and cetuximab with chemotherapy crossed, so one hazard ratio averages an early disadvantage and a later advantage. It does not describe survival at every time. People with fast-growing disease may fare differently in the first months than the ratio suggests.",
    basis: { quote: nonProportional },
  })),
  {
    id: "hn-k048-no-chemotherapy-alone", kind: "undercutting", status: "residual", target: { claim: "hn-k048-combo-total" },
    statement: "KEYNOTE-048 had no chemotherapy-alone group. Its control was a cetuximab regimen, so the benefit of adding pembrolizumab to chemotherapy by itself was not measured here.",
    basis: { quote: allocation },
  },
  {
    id: "hn-k048-low-score", kind: "undermining", status: "residual", target: { claim: "hn-k048-mono-cps0" },
    statement: "Few participants had a score below 1, and the analysis was done after the trial. It cannot establish whether pembrolizumab alone is harmful or merely no better in this group.",
    basis: { result: "hn-k048-mono-os-cps0" },
  },
  {
    id: "hn-k048-reconstructed", kind: "undermining", status: "residual", target: { claim: "hn-k048-cross-cps119" },
    statement: "The comparison was rebuilt from published curves by authors outside the trial. It was not a randomised comparison of these two groups and cannot replace one.",
    basis: { result: "hn-k048-cross-os-cps119" },
  },
  {
    id: "hn-extreme-historical", kind: "undercutting", status: "residual", target: { claim: "hn-extreme-os" },
    statement: "EXTREME compared its regimen with chemotherapy alone before immunotherapy changed first-line care. Its estimate describes a historical reference, and later trials used its regimen as the control.",
    basis: { claim: "hn-k048-combo-total" },
  },
  {
    id: "hn-cm141-subgroup", kind: "undercutting", status: "residual", target: { claim: "hn-cm141-pdl1-neg" },
    statement: "The trial did not test whether benefit differs between the PD-L1 groups. An interval that includes no difference in the smaller group does not show that nivolumab fails to work there.",
    basis: { result: "hn-cm141-os-pdl1-neg" },
  },
  {
    id: "hn-k040-nominal", kind: "undercutting", status: "residual", target: { claim: "hn-k040-os" },
    statement: "The report prints a nominal p value, and the upper confidence limit lies close to no effect. The estimate is less precise than the point value suggests.",
    basis: { result: "hn-k040-os" },
  },
  {
    id: "hn-rtog-fitness", kind: "undercutting", status: "residual", target: { claim: "hn-rtog-os" },
    statement: "Both de-escalation trials enrolled people who could receive cisplatin. They cannot say how cetuximab compares with radiotherapy alone for someone who cannot.",
    basis: { quote: tolerate },
  },
  {
    id: "hn-escalate-low-risk", kind: "undermining", status: "residual", target: { claim: "hn-escalate-os" },
    statement: "De-ESCALaTE enrolled only low-risk patients, and its survival comparison was a secondary analysis. The primary outcome was severe toxicity.",
    basis: { result: "hn-escalate-toxicity" },
  },
  {
    id: "hn-k689-interim", kind: "undermining", status: "residual", target: { claim: "hn-k689-cps10" },
    statement: "Event-free survival came from the first interim analysis. Survival results and later follow-up were not reported in the abstract, so the effect on survival is unproven here.",
    basis: { result: "hn-k689-efs-cps10" },
  },
  ...[["cps1", "k689-efs-cps1"], ["total", "k689-efs-total"]].map(([name, result]): Defeater => ({
    id: "hn-k689-interim-" + name, kind: "undermining", status: "residual", target: { claim: "hn-k689-" + name },
    statement: "Event-free survival came from the first interim analysis. Survival results and later follow-up were not reported in the abstract, so the effect on survival is unproven here.",
    basis: { result: "hn-" + result },
  })),
  {
    id: "hn-k689-cps0", kind: "undercutting", status: "open", target: { claim: "hn-k689-total" },
    statement: "The abstract reports no result for participants whose score was below 1, and the US and EU approvals cover only a score of 1 or more. The all-participant estimate cannot be read as showing benefit at a score below 1.",
    basis: { claim: "hn-fda-perioperative-cps1" },
  },
  {
    id: "hn-k048-total-similar", kind: "undercutting", status: "residual", target: { claim: "hn-k048-mono-total" },
    statement: "The five-year report calls the all-participant result similar, although its interval excludes no difference. It averages score groups that did not behave alike and is not a separate finding for people with any score.",
    basis: { quote: {
      label: "KEYNOTE-048 five-year report, abstract", checkedOn: "2026-12-11", url: "https://pubmed.ncbi.nlm.nih.gov/40262400/",
      text: "Median OS remained longer for pembrolizumab versus EXTREME in the programmed cell death ligand 1 (PD-L1) combined positive score (CPS) ≥ 20 (HR, 0.61; 95 % CI, 0.46-0.81) and CPS ≥ 1 populations (HR, 0.74; 95 % CI, 0.61-0.89), and similar in the total population (HR, 0.82; 95 % CI, 0.69-0.97).",
    } },
  },
  {
    id: "hn-k689-hpv-stage", kind: "undercutting", status: "residual", target: { claim: "hn-k689-total" },
    statement: "The registry admitted only a narrow group of HPV-positive oropharyngeal cancers. The total population is not every locally advanced head and neck cancer.",
    basis: { quote: {
      label: "KEYNOTE-689, ClinicalTrials.gov eligibility", checkedOn: "2026-12-11", url: "https://clinicaltrials.gov/study/NCT03765918",
      text: "Stage III Human Papillomavirus (HPV) positive oropharyngeal primary that is tumor size (T) 4, lymph node involvement (N) 0-2, no distant metastases (M0); Stage III or IVA oropharyngeal HPV negative; or Stage III or IVA larynx/hypopharynx/oral cavity primaries.",
    } },
  },
];
