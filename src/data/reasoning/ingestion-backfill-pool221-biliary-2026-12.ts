import batch from "../paper-results-fulltext-pool221-biliary-2026-12.json";
import { DEFAULT_RULES, definePool, type PoolDesign } from "./ingestion-pool";

// SHA-256 of the cached PMC manuscripts before parsing.
// PMC13420548 323257f39d7ec0d22af53fe07d797d5c43aa00655b191db09cc9b3014ea9f851
// PMC6636637  2d49ae84b26b44be8c2c004af1e63adcd43a3e643a2e7675db6296ba14002ece

const btc = "biliary-tract-treatment";
const gall = "incidental-gallbladder";

// Keep the Table 2 fractions separate from treatment uptake in the prose.
// People with several targets could enter several unmatched groups. Which
// particular groups share people is unknown. Do not add their denominators.
const biliaryCohorts = [
  { id: "p221-btc", n: 1254, description: "MSK-IMPACT profiling of biliary tract cancers with matched normal blood, excluding low purity and specimens without detectable somatic alterations" },
  { id: "p221-actionable", containedIn: "p221-btc", n: 514, description: "Potentially actionable by the study definition, including selected OncoKB level 3B alterations" },
  { id: "p221-eligible", containedIn: "p221-actionable", n: 413, description: "After excluding 46 with missing survival data and 55 with incomplete follow-up" },
  { id: "p221-unmatched", containedIn: "p221-eligible", n: 237, description: "No genomically matched therapy received" },
  { id: "p221-uptake-idh", containedIn: "p221-eligible", n: 150, description: "IDH1 mutation, treatment uptake" },
  { id: "p221-uptake-idh-icca", containedIn: "p221-uptake-idh", n: 147, description: "Intrahepatic cholangiocarcinoma with IDH1 mutation" },
  { id: "p221-uptake-fgfr", containedIn: "p221-eligible", n: 72, description: "FGFR2 fusion, treatment uptake" },
  { id: "p221-uptake-fgfr-icca", containedIn: "p221-uptake-fgfr", n: 71, description: "Intrahepatic cholangiocarcinoma with FGFR2 fusion" },
  { id: "p221-uptake-erbb", containedIn: "p221-eligible", n: 67, description: "ERBB2 amplification or mutation" },
  { id: "p221-uptake-amp", containedIn: "p221-uptake-erbb", n: 54, description: "ERBB2 amplification" },
  { id: "p221-uptake-msi", containedIn: "p221-eligible", n: 21, description: "High microsatellite instability" },
  { id: "p221-uptake-tmb", containedIn: "p221-eligible", n: 31, description: "High mutation burden without microsatellite instability" },
  { id: "p221-uptake-braf", containedIn: "p221-eligible", n: 25, description: "BRAF mutation across classes" },
  { id: "p221-uptake-ntrk", containedIn: "p221-eligible", n: 5, description: "NTRK1 fusion" },
  { id: "p221-uptake-brca", containedIn: "p221-eligible", n: 4, description: "BRCA1 mutation" },
  { id: "p221-uptake-met", containedIn: "p221-eligible", n: 14, description: "MET amplification" },
  { id: "p221-pfs", containedIn: "p221-eligible", overlapsWith: ["p221-os"], n: 124, description: "Second-line progression comparison of 99 matched and 25 fluorouracil-treated patients" },
  { id: "p221-os", containedIn: "p221-eligible", n: 213, description: "Survival from second line, 100 receiving matched treatment at that line and 113 unmatched reaching at least a second line" },
  { id: "p221-os-top", containedIn: "p221-os", description: "Restricted to OncoKB level 1 or 2" },
  { id: "p221-os-no-ici", containedIn: "p221-os", description: "Excludes checkpoint therapy for MSI or high mutation burden" },
  { id: "p221-pfs-idh", containedIn: "p221-btc", n: 72, description: "IDH1 matched treatment, first fraction in Table 2 is 72 of 165" },
  { id: "p221-pfs-fgfr", containedIn: "p221-btc", n: 37, description: "FGFR2 fusion matched treatment, 37 of 72" },
  { id: "p221-pfs-braf", containedIn: "p221-btc", n: 9, description: "BRAF matched treatment, 9 of 16 in Table 2, distinct from the uptake figures in the text" },
  { id: "p221-pfs-erbb", containedIn: "p221-btc", n: 22, description: "ERBB2 amplification matched treatment, 22 of 54" },
  { id: "p221-pfs-msi", containedIn: "p221-btc", n: 26, description: "MSI or high mutation burden matched treatment, 26 of 52" },
  { id: "p221-os-idh", containedIn: "p221-os", n: 74, description: "IDH1 survival analysis, 40 treated" },
  { id: "p221-os-fgfr", containedIn: "p221-os", n: 42, description: "FGFR2 fusion survival analysis, 21 treated" },
  { id: "p221-os-braf", containedIn: "p221-os", n: 8, description: "BRAF survival analysis, 4 treated in Table 2" },
  { id: "p221-os-erbb", containedIn: "p221-os", n: 29, description: "ERBB2 amplification survival analysis, 13 treated" },
  { id: "p221-os-msi", containedIn: "p221-os", n: 19, description: "MSI or high mutation burden survival analysis, 13 treated" },
  { id: "p221-marker-idh", containedIn: "p221-btc", description: "Prognostic analyses within IDH1-mutated disease" },
  { id: "p221-marker-fgfr", containedIn: "p221-btc", description: "Prognostic analyses within FGFR2 fusion disease" },
  { id: "p221-marker-erbb", containedIn: "p221-btc", description: "Prognostic analyses within ERBB2-amplified disease" },
  { id: "p221-serial", containedIn: "p221-btc", n: 8, description: "Selected ERBB2 cases with serial specimens. Mutation and amplification loss can overlap." },
];

const gallbladderCohorts = [
  { id: "p221-gbc", n: 81, description: "Primary gallbladder tumours and paired normal tissue tested with MSK-IMPACT in Chile, Japan and the United States. Metastasis-only samples were excluded." },
  { id: "p221-gbc-staged", containedIn: "p221-gbc", n: 79, description: "Known stage, excluding two US patients" },
  { id: "p221-gbc-surgery", containedIn: "p221-gbc", n: 71, description: "Surgical intervention including diagnostic and palliative procedures" },
  { id: "p221-gbc-os", containedIn: "p221-gbc-surgery", overlapsWith: ["p221-resected"], description: "Survival from surgery. The exact denominator outside the explicitly labelled complete resection analysis is unclear." },
  { id: "p221-resected", containedIn: "p221-gbc-surgery", n: 46, description: "Complete resection survival analysis. Table 2 lists 47 complete resections." },
];

const matched = [{ kind: "strategy" as const, id: "genomically-matched-therapy" }];
const secondLine: PoolDesign = {
  slice: btc, population: { cancer: "biliary-tract-cancer", priorBiliaryLines: ["one"] },
  intervention: matched, comparator: [{ kind: "strategy", id: "unmatched-therapy" }], comparatorKind: "active",
};
const resected: PoolDesign = {
  slice: gall, population: { cancer: "gallbladder", gallbladderOperation: ["after-definitive-resection"] },
  intervention: [{ kind: "procedure", id: "complete-resection" }], comparatorKind: "none",
};
const marker = (gene: string): PoolDesign => ({
  slice: gall, population: { cancer: "gallbladder" },
  intervention: [{ kind: "observation", id: gene + "-mutation" }],
  comparator: [{ kind: "observation", id: gene + "-wild-type" }],
  comparatorKind: "observation", regimen: "primary-tumour-profile-survival-from-surgery",
});

const designs = {
  uptake: { slice: btc, population: { cancer: "biliary-tract-cancer" }, intervention: matched, comparatorKind: "none" },
  progression: { ...secondLine, comparator: [{ kind: "strategy", id: "fluorouracil-based-chemotherapy" }] },
  survival: secondLine,
  resected,
  completeSmad: { ...marker("smad4"), population: resected.population, regimen: "survival-after-complete-resection" },
  smad: marker("smad4"), pik: marker("pik3ca"), cdk: marker("cdkn2a"),
  tp: marker("tp53"), arid: marker("arid1a"), atm: marker("atm"),
} satisfies Record<string, PoolDesign>;

const limits = {
  uptake: "The centre selected people with potentially actionable findings and sufficient follow-up. Access, ongoing response to earlier treatment and death before eligibility all affected receipt.",
  pfs: "Treatment choice was observational. The comparison included only people who reached second-line treatment and used a narrower chemotherapy group than the survival analysis. Selection could explain the difference.",
  os: "People had to reach second-line treatment. Treatment choice and follow-up differed between groups. The hazard ratio and medians describe the same comparison, which cannot establish a survival benefit or rule one out.",
  resection: "Only people included in the complete resection survival analysis contributed. The surgical table lists one more complete resection than the survival section. Centre selection and stage varied.",
  marker: "The study used primary tumour tissue from a small surgical series with different stage distributions across centres. The exact survival denominator is unclear. These comparisons cannot show which treatment works better.",
  model: "The exploratory model accounted for stage, gallstones and sex. Other differences could explain the association. The analysis shares patients with the unadjusted comparison and the model denominator is unclear.",
  subset: "The complete resection analysis overlaps the wider surgical comparison. It offers no independent confirmation or evidence about response to a particular treatment.",
};

const os = "overall-survival";

// The graph has no endpoint for centre-specific mutation prevalence. Its
// biliary situations cannot express the exact pooled molecular strata, assay
// restrictions or sensitivity exclusions. Keep these rows at paper scope.
export const pool221 = definePool({
  pool: 221, prefix: "p221-", results: batch,
  additions: {
    [btc]: { cohorts: biliaryCohorts, bindings: [], claims: [], defeaters: [] },
    [gall]: { cohorts: gallbladderCohorts, bindings: [], claims: [], defeaters: [] },
  },
  designs, limits,
  readings: [
    ["matched", "uptake", "treatment-received", "uptake", "Among 413 people with biliary tract cancer selected for the treatment analysis, 176 received treatment matched to their tumour profile."],
    ["pfs", "progression", "progression-free-survival", "pfs", "From the start of second-line treatment, median time without progression was 6.6 months with matched therapy and 3.3 months with fluorouracil-based chemotherapy in this observational study."],
    ["os", "survival", os, "os", "Median survival from second-line treatment was 17 months with matched therapy and 11 months with unmatched therapy. The difference was statistically uncertain."],
    ["os-hr", "survival", os, "os", "The study reported a hazard ratio for death of 0.8 with matched versus unmatched therapy from the start of second-line treatment. The difference was statistically uncertain."],
    ["resected", "resected", os, "resection", "In the gallbladder cancer survival analysis after complete resection, median survival from surgery was 19.6 months."],
    ["resected-five", "resected", os, "resection", "In this selected gallbladder cancer series, estimated survival five years after complete resection was 18%."],
    ["smad", "smad", os, "marker", "Median survival from surgery in this gallbladder cancer series was 10.4 months with a SMAD4 mutation and 24.8 months without one."],
    ["smad-resected", "completeSmad", os, "subset", "Among people with gallbladder cancer in the complete resection analysis, median survival from surgery was 15.6 months with a SMAD4 mutation and 35.8 months without one."],
    ["smad-hr", "smad", os, "model", "In an exploratory analysis of gallbladder cancer, a SMAD4 mutation was associated with a higher hazard of death after surgery even after adjustment for stage, gallstones and sex."],
    ["pik", "pik", os, "marker", "Median survival from surgery was 9.9 months with a PIK3CA mutation and 24.5 months without one in this gallbladder cancer series. The difference was statistically uncertain."],
    ["cdk", "cdk", os, "marker", "Median survival from surgery was 8.5 months with a CDKN2A mutation and 23.8 months without one in this gallbladder cancer series. The difference was statistically uncertain."],
    ["tp53-os", "tp", os, "marker", "This gallbladder cancer study found no statistically significant difference in survival from surgery by TP53 mutation status."],
    ["arid1a-os", "arid", os, "marker", "This gallbladder cancer study found no statistically significant difference in survival from surgery by ARID1A mutation status."],
    ["atm-os", "atm", os, "marker", "This gallbladder cancer study found no statistically significant difference in survival from surgery by ATM mutation status."],
  ],
  rules: {
    kind: r => r.groupBasis === "received-treatment" ? "effect" : r.groupBasis === "measured-characteristic" ? "prognosis" : "rate",
    inference: r => r.groupBasis === "received-treatment" ? "observational-comparison" : r.groupBasis === "measured-characteristic" ? "prognostic-association" : "observational-rate",
    applicability(r, c) {
      const notes = DEFAULT_RULES.applicability(r, c);
      if (r.groupBasis === "received-treatment") notes.confounded = c.limit;
      return notes;
    },
    uncontrolled: { when: r => r.groupBasis === "single-group", note: "There was no concurrent control for this estimate. " },
  },
});
