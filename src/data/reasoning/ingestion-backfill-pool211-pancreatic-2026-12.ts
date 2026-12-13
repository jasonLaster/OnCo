import batch from "../paper-results-fulltext-pool211-pancreatic-2026-12.json";
import { definePool } from "./ingestion-pool";
import { PDAC } from "./pancreatic-first/situations";

// SHA-256 of the cached PMC JATS before parsing.
// PMC9541577  cec2206be0e8dce199d481306790eecd54ea00d6fc4a20e10ae1af4bfa6bc981
// PMC6120797  70e5c0d02afd8f0d4b73a7fc373b7dea0d49a605f848a96c8f7852f7ba8b1e28

// The exposure in each survival contrast is mutation status. Neither chemotherapy
// group is a control for the other. Keep marker frequencies and CAPS screening
// outcomes at paper level. The treatment slice has no high-risk screening population.
const survival = { slice: "pancreatic-first", population: PDAC, regimen: "KRAS wild type versus KRAS mutant" };

export const pool211 = definePool({
  pool: 211, results: batch, prefix: "p211-",
  additions: {
    "pancreatic-first": {
      bindings: [], claims: [], defeaters: [],
      cohorts: [
        { id: "p211-caris-os-all", description: "Caris pancreatic cancer survival cohort with insurance records", n: 5324 },
        { id: "p211-caris-os-met", description: "Distant metastases profiled", containedIn: "p211-caris-os-all" },
        { id: "p211-caris-os-fu", description: "Received fluorouracil and oxaliplatin", containedIn: "p211-caris-os-all" },
        { id: "p211-caris-os-gem", description: "Received gemcitabine and nab-paclitaxel", containedIn: "p211-caris-os-all" },
        { id: "p211-caris-os-tp53", description: "KRAS wild-type group in the survival analysis", n: 705, containedIn: "p211-caris-os-all" },
        { id: "p211-caris-overall", description: "Caris pancreatic tumours profiled across histologies", n: 2483, containedIn: "p211-caris-os-all" },
        { id: "p211-caris-acinar", description: "Acinar cell carcinomas", n: 11, containedIn: "p211-caris-overall" },
        { id: "p211-caris-pdac", description: "Adenocarcinomas, NOS", n: 2297, containedIn: "p211-caris-overall" },
        { id: "p211-caris-wt", description: "KRAS wild-type ductal adenocarcinomas", n: 233, containedIn: "p211-caris-pdac" },
        { id: "p211-caris-braf", description: "BRAF mutations in KRAS wild-type ductal adenocarcinomas", containedIn: "p211-caris-wt" },
        { id: "p211-caps", description: "Johns Hopkins CAPS participants at high risk of pancreatic cancer", n: 354 },
        { id: "p211-caps-incidence", description: "Post-baseline incidence analysis", n: 339, containedIn: "p211-caps" },
        { id: "p211-caps-imaging", description: "No solid mass or cyst with worrisome features at baseline", containedIn: "p211-caps" },
        { id: "p211-caps-worrisome", description: "Worrisome features on imaging", n: 68, containedIn: "p211-caps" },
        { id: "p211-caps-pathology", description: "Diagnostic pathology available", n: 54, containedIn: "p211-caps-worrisome" },
        { id: "p211-caps-neoplasia", description: "Ductal adenocarcinoma or high-grade precursor", n: 24, containedIn: "p211-caps-pathology" },
        { id: "p211-caps-pdac", description: "Ductal adenocarcinoma diagnosed", n: 14, containedIn: "p211-caps-neoplasia" },
      ],
    },
  },
  designs: {
    all: survival,
    met: { ...survival, population: { ...PDAC, resectability: ["metastatic"] } },
    fu: { ...survival, regimen: "KRAS wild type versus mutant among people given fluorouracil and oxaliplatin" },
    gem: { ...survival, regimen: "KRAS wild type versus mutant among people given gemcitabine and nab-paclitaxel" },
    tp53: { ...survival, regimen: "TP53 wild type versus mutant among people with KRAS wild-type tumours" },
  },
  rules: { kind: () => "prognosis", inference: () => "prognostic-association" },
  limits: {
    overall: "The researchers tracked survival from tissue collection to last contact in insurance records. Other differences between the groups could explain the association.",
    met: "The researchers selected people whose distant metastases were tested. They did not report a test of whether the association differed by sampling site.",
    treatment: "People in this comparison received the same drugs. Other differences between the groups could explain the finding. It cannot tell us which chemotherapy works better.",
    tp53: "The researchers looked for genetic differences after grouping people by survival. This exploratory finding needs confirmation in a separate group.",
  },
  readings: [
    ["os-all", "all", "overall-survival", "overall", "In the insurance records, people whose pancreatic cancer lacked a KRAS mutation had longer survival than those whose cancer carried a KRAS mutation."],
    ["os-met", "met", "overall-survival", "met", "Among people whose distant metastases were tested, longer survival was associated with having no KRAS mutation in the tumour."],
    ["os-fu", "fu", "overall-survival", "treatment", "Among people given fluorouracil and oxaliplatin, those whose tumours lacked a KRAS mutation had longer survival than those with a KRAS mutation."],
    ["os-gem", "gem", "overall-survival", "treatment", "Among people given gemcitabine and nab-paclitaxel, those whose tumours lacked a KRAS mutation had longer survival than those with a KRAS mutation."],
    ["os-tp53", "tp53", "overall-survival", "tp53", "Among people whose tumours lacked a KRAS mutation, a TP53 mutation in the tumour was associated with shorter survival."],
  ],
});
