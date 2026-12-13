import batch from "../paper-results-fulltext-pool219-lung-2026-12.json";
import { definePool, type PoolDesign } from "./ingestion-pool";

// PMC10980559 7296da4e14dc464808b2e3af26c44b0371db7a9aab9033cc515eedbd8f197f93
// PMC5771996  de95777b01766f677d429f37cf5533a54e183fcca4a1743d0a3d82348692e77b
const slice = "metastatic-nsclc";
const lung: PoolDesign["population"] = { cancer: "nsclc", phase: ["metastatic-first-line", "metastatic-later-line", "metastatic-maintenance"] };
const adeno: PoolDesign["population"] = { ...lung, nsclcHistology: ["non-squamous"] };

// The observation ids carry the whole genotype contrast. The lung driver dimension
// can select G12C, which would incorrectly exclude other KRAS mutations here.
function observed(population: PoolDesign["population"], group: string, reference: string, regimen: string): PoolDesign {
  return {
    slice, population, regimen, comparatorKind: "observation",
    intervention: [{ kind: "observation", id: group }],
    comparator: [{ kind: "observation", id: reference }],
  };
}
const ici = "PD-(L)1 blockade for advanced lung adenocarcinoma";
const dx = "Survival from diagnosis of metastatic or recurrent KRAS-mutant lung cancer";
const io = "Nivolumab or pembrolizumab alone for metastatic or recurrent KRAS-mutant lung cancer";
const doublet = "Initial platinum and pemetrexed with or without bevacizumab for KRAS-mutant lung cancer";
const designs = {
  stk: observed(adeno, "kras-stk11-mutant", "kras-mutant-stk11-wild-type", ici),
  kea: observed(adeno, "kras-keap1-mutant", "kras-mutant-keap1-wild-type", ici),
  combined: observed(adeno, "stk11-mutant", "stk11-wild-type", ici),
  stkOnly: observed(adeno, "kras-stk11-mutant-keap1-wild-type", "kras-mutant-stk11-keap1-wild-type", ici),
  keaOnly: observed(adeno, "kras-keap1-mutant-stk11-wild-type", "kras-mutant-stk11-keap1-wild-type", ici),
  all: { slice, population: lung, intervention: [{ kind: "observation", id: "kras-mutant" }], comparator: [], comparatorKind: "none", regimen: dx },
  pathway: observed(lung, "kras-mutant-keap1-or-nfe2l2-mutant", "kras-mutant-keap1-nfe2l2-wild-type", dx),
  st: observed(lung, "kras-stk11-mutant", "kras-mutant-stk11-wild-type", dx),
  tp: observed(lung, "kras-tp53-mutant", "kras-mutant-tp53-wild-type", dx),
  chemo: observed({ ...lung, phase: ["metastatic-first-line"] }, "kras-mutant-keap1-or-nfe2l2-mutant", "kras-mutant-keap1-nfe2l2-wild-type", doublet),
  immune: observed(lung, "kras-mutant-keap1-or-nfe2l2-mutant", "kras-mutant-keap1-nfe2l2-wild-type", io),
  tmb: observed(lung, "kras-mutant-higher-mutation-burden", "kras-mutant-lower-mutation-burden", io),
} satisfies Record<string, PoolDesign>;

const limits = {
  ric: "The researchers saw no clear association in tumours without a KRAS mutation. Comparing patients on immunotherapy cannot show how much each group benefits from it compared with chemotherapy.",
  combined: "The report describes a combined analysis. The supplementary table was unavailable to verify the exact patients included. This model cannot tell which treatment works better.",
  adjusted: "The model compared patients receiving immunotherapy. The separate test of whether the two gene changes interacted found no clear interaction. It did not compare treatments.",
  subset: "These groups share a comparison group with neither additional mutation. They come from the same patients as the broader analyses and cannot establish which treatment works better.",
  median: "This single-centre estimate includes different treatments. Follow-up was reported for people still alive at the cutoff.",
  crude: "The same tumour could carry several mutations. This comparison does not account for those other mutations or for differences in health between patients.",
  adjustedOs: "The model included other mutations and clinical factors. It grouped KEAP1 and NFE2L2 together and cannot separate their individual associations.",
  uncertain: "The interval includes no difference. The overlap between mutations makes it important to distinguish this adjusted analysis from the simpler comparison in the same patients.",
  duration: "Patients could stop treatment for side effects or other reasons besides cancer growth. Time on treatment is an imperfect measure of disease control.",
  immune: "This small group came from the larger series. Treatment was not assigned at random, and survival after starting immunotherapy cannot establish its benefit over another treatment.",
  burden: "The researchers measured mutation burden on a continuous scale in a small treated group. This analysis gives no cutoff for choosing treatment.",
};

const os = "overall-survival";
const pfs = "progression-free-survival";
const stop = "treatment-discontinuation";

// Mutation frequencies stay in the paper results. The graph has no endpoint for
// tumour mutation prevalence. Neither study establishes cross-paper independence.
export const pool219 = definePool({
  pool: 219, prefix: "p219-", results: batch, designs, limits,
  additions: {
    [slice]: {
      bindings: [], claims: [], defeaters: [],
      cohorts: [
        { id: "p219-ric", n: 1261, description: "Ricciuti, combined advanced lung adenocarcinoma cohorts treated with PD-(L)1 blockade" },
        { id: "p219-ric-discovery", n: 620, containedIn: "p219-ric", description: "Dana-Farber and Massachusetts General Hospital discovery cohort" },
        { id: "p219-ric-validation", n: 641, containedIn: "p219-ric", description: "Memorial Sloan Kettering and MD Anderson validation cohort" },
        { id: "p219-ric-model", containedIn: "p219-ric", description: "Combined STK11 multivariable analysis, exact analysis set unavailable" },
        { id: "p219-ric-kras", n: 536, containedIn: "p219-ric", overlapsWith: ["p219-ric-kea"], description: "KRAS-mutant tumours in the combined series" },
        { id: "p219-ric-kea", n: 1202, containedIn: "p219-ric", description: "Tumours assessable for KEAP1 in the combined series" },
        { id: "p219-ric-both", containedIn: ["p219-ric-kras", "p219-ric-kea"], description: "KRAS-mutant tumours assessable for KEAP1" },
        { id: "p219-ric-keawt", containedIn: "p219-ric-both", overlapsWith: ["p219-ric-stwt"], description: "KRAS-mutant tumours without a KEAP1 mutation" },
        { id: "p219-ric-stwt", containedIn: "p219-ric-both", description: "KRAS-mutant tumours without an STK11 mutation, assessable for KEAP1" },
        { id: "p219-ric-platinum", n: 248, description: "Dana-Farber first-line platinum doublet analysis, overlap with the immunotherapy series unspecified" },
        { id: "p219-arb", n: 330, description: "Arbour, metastatic or recurrent KRAS-mutant lung cancers at Memorial Sloan Kettering" },
        { id: "p219-arb-chemo", containedIn: "p219-arb", description: "Initial platinum and pemetrexed with or without bevacizumab, number unavailable" },
        { id: "p219-arb-io", n: 86, containedIn: "p219-arb", description: "Nivolumab or pembrolizumab alone, overlap with the chemotherapy subset unspecified" },
      ],
    },
  },
  rules: {
    kind: r => r.kind === "median-time-to-event" ? "rate" : "prognosis",
    inference: r => r.kind === "median-time-to-event" ? "observational-rate" : "prognostic-association",
    applicability: (r, { limit }): Record<string, string> => r.subgroup ? { subgroup: limit } : {},
  },
  readings: [
    ["ric-stk-pfs", "stk", pfs, "ric", "Among people with KRAS-mutant lung adenocarcinoma receiving immunotherapy, an STK11 mutation was linked to shorter time without progression."],
    ["ric-stk-os", "stk", os, "ric", "Among people with KRAS-mutant lung adenocarcinoma receiving immunotherapy, those with an STK11 mutation had shorter survival."],
    ["ric-kea-pfs", "kea", pfs, "ric", "Among people with KRAS-mutant lung adenocarcinoma receiving immunotherapy, a KEAP1 mutation was linked to shorter time without progression."],
    ["ric-kea-os", "kea", os, "ric", "Among people with KRAS-mutant lung adenocarcinoma receiving immunotherapy, those with a KEAP1 mutation had shorter survival."],
    ["ric-stk-adj-pfs", "combined", pfs, "combined", "In the combined lung adenocarcinoma analysis, an STK11 mutation was linked to shorter time without progression on immunotherapy after adjustment."],
    ["ric-stk-adj-os", "combined", os, "combined", "In the combined lung adenocarcinoma analysis, an STK11 mutation was linked to shorter survival on immunotherapy after adjustment."],
    ["ric-kea-adj-pfs", "kea", pfs, "adjusted", "After adjustment, a KEAP1 mutation was still linked to shorter time without progression on immunotherapy in KRAS-mutant lung adenocarcinoma."],
    ["ric-kea-adj-os", "kea", os, "adjusted", "After adjustment, a KEAP1 mutation was still linked to shorter survival on immunotherapy in KRAS-mutant lung adenocarcinoma."],
    ["ric-stk-only-pfs", "stkOnly", pfs, "subset", "When lung adenocarcinoma had a KRAS mutation and no KEAP1 mutation, an STK11 mutation was linked to shorter time without progression on immunotherapy."],
    ["ric-stk-only-os", "stkOnly", os, "subset", "When lung adenocarcinoma had a KRAS mutation and no KEAP1 mutation, an STK11 mutation was linked to shorter survival on immunotherapy."],
    ["ric-kea-only-pfs", "keaOnly", pfs, "subset", "When lung adenocarcinoma had a KRAS mutation and no STK11 mutation, a KEAP1 mutation was linked to shorter time without progression on immunotherapy."],
    ["ric-kea-only-os", "keaOnly", os, "subset", "When lung adenocarcinoma had a KRAS mutation and no STK11 mutation, a KEAP1 mutation was linked to shorter survival on immunotherapy."],
    ["arb-os", "all", os, "median", "In this series of KRAS-mutant lung cancers, median survival was 17 months from diagnosis of metastatic or recurrent disease."],
    ["arb-keadj", "pathway", os, "adjustedOs", "In KRAS-mutant lung cancer, a mutation in KEAP1 or NFE2L2 was linked to shorter survival from diagnosis of advanced disease after adjustment."],
    ["arb-stadj", "st", os, "uncertain", "After adjustment, the study found no clear link between STK11 mutations and survival from diagnosis of advanced KRAS-mutant lung cancer."],
    ["arb-tpadj", "tp", os, "uncertain", "After adjustment, the study found no clear link between TP53 mutations and survival from diagnosis of advanced KRAS-mutant lung cancer."],
    ["arb-ke", "pathway", os, "crude", "Before adjustment, people with advanced KRAS-mutant lung cancer and a KEAP1 or NFE2L2 mutation had shorter survival from diagnosis."],
    ["arb-st", "st", os, "crude", "Before adjustment, an STK11 mutation was linked to shorter survival from diagnosis of advanced KRAS-mutant lung cancer."],
    ["arb-tp", "tp", os, "crude", "Before adjustment, the study found no clear survival difference by TP53 status in advanced KRAS-mutant lung cancer."],
    ["arb-chemoadj", "chemo", stop, "duration", "After adjustment, people with KRAS-mutant lung cancer and a KEAP1 or NFE2L2 mutation spent less time on initial platinum and pemetrexed chemotherapy."],
    ["arb-chemo", "chemo", stop, "duration", "Before adjustment, people with KRAS-mutant lung cancer and a KEAP1 or NFE2L2 mutation stopped initial platinum and pemetrexed chemotherapy sooner."],
    ["arb-immune", "immune", os, "immune", "Among people with KRAS-mutant lung cancer, a KEAP1 or NFE2L2 mutation was linked to shorter survival from the start of immunotherapy after adjustment."],
    ["arb-tmb", "tmb", os, "burden", "Among people with KRAS-mutant lung cancer treated with immunotherapy alone, higher tumour mutation burden was linked to longer survival from the start of treatment."],
  ],
});
