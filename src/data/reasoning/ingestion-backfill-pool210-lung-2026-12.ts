import batch from "../paper-results-fulltext-pool210-lung-2026-12.json";
import { definePool, type PoolDesign } from "./ingestion-pool";

// SHA-256 of the cached PMC JATS before parsing.
// PMC4163053  77e405d6af55236e9041a1c4436fe9f77bfe9060f042357ab140ebcf219cab7c
// PMC6240476  bfc46d5d13682f0009c65c6c8596640b1d98955c7f81769030063d2c26b94e4a

const slice = "metastatic-nsclc";
const lung: PoolDesign["population"] = { cancer: "nsclc", nsclcHistology: ["non-squamous"] };
const genotyping: PoolDesign = {
  slice, population: lung, intervention: [{ kind: "strategy", id: "lcmc-driver-testing" }],
  comparatorKind: "none", regimen: "Driver testing in stage IV or recurrent lung adenocarcinoma",
};
const matched: PoolDesign = {
  slice, population: lung, intervention: [{ kind: "strategy", id: "genotype-directed-therapy" }],
  comparator: [{ kind: "strategy", id: "care-without-genotype-directed-therapy" }], comparatorKind: "active",
  regimen: "Treatment received after a driver was identified, with or without a matched drug",
};

// Both groups received the same drug. The measured exposure is resistance status at the end
// of treatment, never a baseline driver category or a comparison of treatment options.
const resistance = (sample: string, reference: string): PoolDesign => ({
  slice, population: { cancer: "nsclc", phase: ["metastatic-later-line"] },
  intervention: ["osimertinib", { kind: "observation", id: "t790m-lost" }],
  comparator: ["osimertinib", { kind: "observation", id: reference }], comparatorKind: "active",
  regimen: "Osimertinib after T790M-positive resistance to an earlier EGFR inhibitor, grouped by " + sample + " at resistance",
});

const limits = {
  uptake: "This describes treatment received in a testing programme. The panel and the drugs available at the time limit how well it reflects care today.",
  survival: "The analysis omitted people without treatment information or follow-up. Survival started at metastatic diagnosis, which could precede enrolment.",
  selection: "Doctors chose treatment. Patients had to live long enough to receive a matched drug. Differences in health and timing could explain part of the association.",
  adjusted: "The model included stage and a propensity score. Adjustment cannot remove all differences between people who did and did not receive a matched drug.",
  biopsy: "Only patients with an adequate biopsy after progression entered this retrospective analysis. It may overrepresent early resistance. Stopping treatment for any reason differs from progression.",
  plasma: "This retrospective comparison required detectable tumour DNA in plasma at resistance. It excluded people still responding. The groups were defined after treatment began and cannot predict an individual's treatment duration.",
};

// Driver detection and individual resistance mechanisms have no matching endpoint family.
// The any-genotyping group includes incompletely tested tumours. Its rates describe detection.
export const pool210 = definePool({
  pool: 210, results: batch, prefix: "p210-",
  additions: {
    [slice]: {
      bindings: [], claims: [], defeaters: [],
      cohorts: [
        { id: "p210-lc-any", n: 1007, description: "LCMC, at least one gene tested in stage IV or recurrent lung adenocarcinoma" },
        { id: "p210-lc-full", n: 733, containedIn: "p210-lc-any", description: "LCMC, all ten genes tested" },
        { id: "p210-lc-drv-any", n: 623, containedIn: "p210-lc-any", description: "LCMC, at least one driver detected" },
        { id: "p210-lc-drv-kras", n: 245, containedIn: "p210-lc-drv-any", description: "LCMC, KRAS as a single driver gene" },
        { id: "p210-lc-drv-egfr-sens", n: 175, containedIn: "p210-lc-drv-any", description: "LCMC, EGFR (sensitizing) as a single driver gene" },
        { id: "p210-lc-drv-alk", n: 80, containedIn: "p210-lc-drv-any", description: "LCMC, ALK (rearrangement) as a single driver gene" },
        { id: "p210-lc-drv-egfr-other", n: 35, containedIn: "p210-lc-drv-any", description: "LCMC, EGFR (other) as a single driver gene" },
        { id: "p210-lc-drv-erbb2", n: 23, containedIn: "p210-lc-drv-any", description: "LCMC, ERBB2 (formerly HER2) as a single driver gene" },
        { id: "p210-lc-drv-braf", n: 18, containedIn: "p210-lc-drv-any", description: "LCMC, BRAF as a single driver gene" },
        { id: "p210-lc-drv-v600e", n: 14, containedIn: "p210-lc-drv-braf", description: "LCMC, BRAF V600E as a single driver gene" },
        { id: "p210-lc-drv-non-v600e", n: 4, containedIn: "p210-lc-drv-braf", description: "LCMC, BRAF other than V600E as a single driver gene" },
        { id: "p210-lc-drv-pik3ca", n: 7, containedIn: "p210-lc-drv-any", description: "LCMC, PIK3CA as a single driver gene" },
        { id: "p210-lc-drv-met", n: 6, containedIn: "p210-lc-drv-any", description: "LCMC, MET (amplification) as a single driver gene" },
        { id: "p210-lc-drv-nras", n: 5, containedIn: "p210-lc-drv-any", description: "LCMC, NRAS as a single driver gene" },
        { id: "p210-lc-drv-mek1", n: 2, containedIn: "p210-lc-drv-any", description: "LCMC, MEK1 as a single driver gene" },
        { id: "p210-lc-drv-double", n: 27, containedIn: "p210-lc-drv-any", description: "LCMC, Drivers in two genes" },
        { id: "p210-lc-os", n: 938, containedIn: "p210-lc-any", description: "LCMC, evaluable for survival" },
        // The two treatment groups with a driver included 260 and 318 people.
        { id: "p210-lc-drivers", n: 578, containedIn: ["p210-lc-os", "p210-lc-drv-any"], description: "LCMC, driver detected and survival evaluable" },
        { id: "p210-lc-negative", n: 360, containedIn: "p210-lc-os", description: "LCMC, no driver detected and survival evaluable" },
        { id: "p210-lc-full-drivers", n: 438, containedIn: ["p210-lc-full", "p210-lc-drivers"], description: "LCMC, fully tested with a driver and survival data, combining the targeted and untargeted groups" },
        { id: "p210-lc-recent", n: 442, containedIn: "p210-lc-drivers", description: "LCMC, metastatic diagnosis within six months before enrolment" },
        { id: "p210-ox-inst", n: 143, description: "Institutional cohort given osimertinib after T790M-positive resistance to a prior EGFR inhibitor" },
        { id: "p210-ox-bx", n: 41, containedIn: "p210-ox-inst", description: "Institutional cohort with an adequate resistance biopsy" },
        { id: "p210-ox-retained", n: 13, containedIn: "p210-ox-bx", description: "T790M retained in tissue" },
        { id: "p210-ox-loss", n: 28, containedIn: "p210-ox-bx", description: "T790M lost in tissue" },
        { id: "p210-ox-other", n: 19, containedIn: "p210-ox-bx", overlapsWith: ["p210-ox-loss"], description: "Non-EGFR resistance mechanism detected in tissue" },
        { id: "p210-ox-serial", n: 19, containedIn: "p210-ox-inst", description: "Serial plasma including an early sample with tumour DNA detectable before therapy and at resistance" },
        { id: "p210-ox-greater", n: 9, containedIn: "p210-ox-serial", description: "Larger early decrease in plasma T790M than in the EGFR driver" },
        { id: "p210-ox-plasma", n: 157, description: "AURA participants with plasma available at osimertinib resistance" },
        { id: "p210-ox-aura", n: 110, containedIn: "p210-ox-plasma", description: "AURA, driver EGFR detectable in plasma at resistance" },
        // Both comparisons reuse the 52 patients who lost T790M. Of 58 retaining it, 24 had C797S.
        { id: "p210-ox-aura-with", n: 76, containedIn: "p210-ox-aura", overlapsWith: ["p210-ox-aura-without"], description: "AURA, T790M lost or retained with C797S" },
        { id: "p210-ox-aura-without", n: 86, containedIn: "p210-ox-aura", description: "AURA, T790M lost or retained without C797S" },
        { id: "p210-ox-early", n: 38, containedIn: "p210-ox-aura", description: "AURA, shortest third of times to treatment discontinuation" },
        { id: "p210-ox-late", n: 36, containedIn: "p210-ox-aura", description: "AURA, longest third of times to treatment discontinuation" },
        { id: "p210-ox-paired", n: 50, containedIn: "p210-ox-aura", description: "AURA, pretreatment and resistance plasma pairs" },
        { id: "p210-ox-both", overlapsWith: ["p210-ox-bx", "p210-ox-aura"], description: "Cross-cohort comparison of institutional tissue with AURA plasma, without pooling the denominators" },
      ],
    },
  },
  designs: {
    genotyping, matched,
    full: { ...matched, regimen: matched.regimen + ", all ten genes tested" },
    recent: { ...matched, regimen: matched.regimen + ", recent metastatic diagnosis" },
    sampled: {
      slice, population: { cancer: "nsclc", phase: ["metastatic-later-line"] },
      intervention: ["osimertinib"], comparatorKind: "none",
      regimen: "Osimertinib after T790M-positive resistance to an earlier EGFR inhibitor, with an evaluable resistance biopsy",
    },
    tissue: resistance("tissue", "t790m-retained"),
    without: resistance("plasma", "t790m-retained-without-c797s"),
    with: resistance("plasma", "t790m-retained-with-c797s"),
  },
  limits,
  readings: [
    ["lc-tx-overall", "genotyping", "treatment-received", "uptake", "The lung adenocarcinoma consortium reported that 28% of eligible patients received targeted therapy."],
    ["lc-tx-any", "genotyping", "treatment-received", "uptake", "Among people with a driver detected in their lung adenocarcinoma, 275 of 623 received targeted therapy."],
    ["lc-os", "genotyping", "overall-survival", "survival", "Among people with lung adenocarcinoma and follow-up data, median survival from metastatic diagnosis was 2.7 years."],
    ["lc-os-drivers", "matched", "overall-survival", "selection", "Among people with a driver in their lung adenocarcinoma, median survival from metastatic diagnosis was 3.5 years with matched treatment and 2.4 years without it."],
    ["lc-hr", "matched", "overall-survival", "adjusted", "In lung adenocarcinoma with an identified driver, matched therapy was associated with a lower rate of death. The adjusted hazard ratio was 0.69."],
    ["lc-os-full-drivers", "full", "overall-survival", "selection", "Among people with a driver found by full testing, median survival from metastatic diagnosis was 3.5 years with matched treatment and 2.5 years without it."],
    ["lc-os-recent", "recent", "overall-survival", "selection", "Among people with a driver who enrolled within six months of metastatic diagnosis, median survival from diagnosis was 2.7 years with matched treatment and 1.5 years without it."],
    ["ox-bx-all", "sampled", "treatment-discontinuation", "biopsy", "Among people who had a usable biopsy at resistance, median time until stopping osimertinib for any reason was 8 months."],
    ["ox-bx-ttd", "tissue", "treatment-discontinuation", "biopsy", "Among people biopsied after osimertinib resistance, median time on osimertinib was 6.1 months when the biopsy no longer showed T790M and 15.2 months when it did."],
    ["ox-aura-without", "without", "treatment-discontinuation", "plasma", "In AURA, median time on osimertinib was 5.5 months when plasma at resistance no longer showed T790M and 12.6 months when it showed T790M without C797S."],
    ["ox-aura-with", "with", "treatment-discontinuation", "plasma", "In AURA, median time on osimertinib was 5.5 months when plasma at resistance no longer showed T790M and 12.4 months when it showed both T790M and C797S."],
  ],
  rules: {
    kind: r => r.groupBasis === "single-group" ? "rate" : "prognosis",
    inference: r => r.groupBasis === "single-group" ? "observational-rate"
      : r.groupBasis === "received-treatment" ? "observational-comparison" : "prognostic-association",
  },
});
