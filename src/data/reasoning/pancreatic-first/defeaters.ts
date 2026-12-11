import type { Defeater } from "@/lib/reasoning/argument";

export const defeaters: Defeater[] = [
  {
    id: "panc-perioperative-extrapolation", target: { claim: "panc-adjuvant-os" }, basis: { claim: "panc-await-sequence" },
    kind: "undercutting", status: "residual",
    statement: "The quoted OnCo row attaches PRODIGE 24 to a split course around surgery. The trial excluded prior chemotherapy or radiation and tested the whole course after resection. Its survival result cannot establish a benefit from moving part of treatment before surgery.",
  },
  {
    id: "panc-cycle-length", target: { claim: "panc-nice-adjuvant" }, kind: "undercutting", status: "open",
    statement: "The card headline gives six cycles without naming a regimen. That count fits gemcitabine but would halve the planned modified FOLFIRINOX course in PRODIGE 24.",
    basis: { quote: { label: "PRODIGE 24, five-year report, methods", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC9437831/", checkedOn: "2026-12-11",
      text: "Eligible patients were randomly assigned (1:1) to receive adjuvant mFOLFIRINOX (oxaliplatin, 85 mg/m2; leucovorin, 400 mg/m2; irinotecan, 150-180 mg/m2 [the dose was reduced from 180 mg/m2 to 150 mg/m2 after the enrollment of 162 patients, in accordance with a protocol-specified safety analysis]; and fluorouracil, 2400 mg/m2), every 14 days for 24 weeks (12 cycles), or adjuvant gemcitabine, 1000 mg/m2, on days 1, 8, and 15, every 28 days for 24 weeks (6 cycles)." } },
  },
  {
    id: "panc-combination-fitness", target: { claim: "panc-gemcap-os" }, kind: "undercutting", status: "residual",
    statement: "The row's shorthand 'if unfit' cannot extend to people unable to tolerate any combination. ESPAC-4 required recovery and a WHO performance score no higher than two. NICE considers single-agent treatment in that situation.",
    basis: { claim: "panc-nice-adjuvant-single" },
  },
  {
    id: "panc-borderline-routing", target: { claim: "panc-nice-borderline" }, kind: "undercutting", status: "open",
    statement: "The borderline chemotherapy card appears even when the answer rules out combination chemotherapy. The named regimen needs a fitness assessment. The headline also says ideally in a trial, weaker than the trial-only wording of NICE.",
    basis: { claim: "panc-fitness" },
  },
  {
    id: "panc-preopanc-population", target: { claim: "panc-preopanc" }, kind: "undercutting", status: "residual",
    statement: "The combined result cannot quantify benefit separately by scan class. It tests a gemcitabine and radiation strategy. NORPACT-1 tested a different regimen in resectable pancreatic head tumours.",
    basis: { result: "panc-norpact-os-18m" },
  },
  {
    id: "panc-alliance-comparator", target: { claim: "panc-borderline-modified" }, kind: "undercutting", status: "residual",
    statement: "Alliance compared each arm with a historical benchmark and continued to enrol after the radiation arm closed. The chemotherapy arm alone cannot establish the best duration or the effect of adding radiation.",
    basis: { result: "panc-alliance-os-18m" },
  },
  {
    id: "panc-consolidation-clock", target: { claim: "panc-local-radiation" }, kind: "undercutting", status: "residual",
    statement: "The current Cancer Research UK page no longer gives the quoted six-month rule. It describes reassessment, with five treatment days for radiation alone. That course does not apply to concurrent chemoradiotherapy.",
    basis: { quote: { label: "Cancer Research UK, locally advanced pancreatic cancer", url: "https://www.cancerresearchuk.org/about-cancer/pancreatic-cancer/treatment/treatment-decisions", checkedOn: "2026-12-11",
      text: "How long chemotherapy treatment usually lasts depends on: which chemotherapy you have how well the treatment is working any side effects you get" } },
  },
  {
    id: "panc-no-ranking", target: { claim: "panc-folfirinox-os" }, kind: "undercutting", status: "residual",
    statement: "The card calls FOLFIRINOX the strongest combination. The study compared the original regimen with gemcitabine alone. Neither equal medians across different trials nor these hazard ratios establish comparative efficacy against NALIRIFOX or the benefit of a modified dose.",
    basis: { claim: "panc-no-triplet-comparison" },
  },
  {
    id: "panc-polo-selection", target: { claim: "panc-maintenance" }, kind: "undercutting", status: "open",
    statement: "The card's maintenance shorthand omits absence of progression on platinum. Duration and germline status alone do not meet POLO entry criteria. Maintenance starts a new survival clock.",
    basis: { result: "panc-polo-os-hr" },
  },
  {
    id: "panc-first-line-targets", target: { claim: "panc-nrg-sequence" }, kind: "undercutting", status: "open",
    statement: "The first-line row lists zenocutuzumab alongside initial chemotherapy without specifying the prior treatment and progression required by the US indication.",
    basis: { claim: "panc-nrg-sequence" },
  },
];
