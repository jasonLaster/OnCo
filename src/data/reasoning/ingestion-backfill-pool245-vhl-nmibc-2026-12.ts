import batch from "../paper-results-fulltext-pool245-vhl-nmibc-2026-12.json";
import { definePool, type PoolDesign } from "./ingestion-pool";
import { all, cis, unresponsive } from "./nmibc-treatment/situations";

// Cached PMC JATS SHA-256 before parsing.
// PMC9275515  6c016021cefbbc301cb1de42ba64f157ba67311c131b471693f0282f17121bbe
// PMC7988888  4a5f2871d9cbd7bb5e6d2b372a2ad7f0e7ca3f8579efa79e786521411c94d663

// The kidney slice cannot select germline VHL with localised, unresected disease.
// Keep these organ-specific results on the paper, separate from advanced and adjuvant claims.
// The retinal denominator is eyes, so it is not a patient subset of the treated group.
const trial = "nadofaragene-cs-003";
const treatment: Omit<PoolDesign, "population"> = {
  slice: "nmibc-treatment", intervention: ["nadofaragene-firadenovec"], comparator: [],
  comparatorKind: "none", regimen: "Intravesical nadofaragene firadenovec with repeat doses only in the absence of high-grade recurrence",
};
const designs = {
  cis: { ...treatment, population: cis },
  pap: { ...treatment, population: { ...unresponsive, nmibcBcgStatus: ["unresponsive-papillary"] } },
  both: { ...treatment, population: unresponsive },
  // The treated group includes people found after dosing to fall outside the protocol definition.
  treated: { ...treatment, population: all },
} satisfies Record<string, PoolDesign>;

export const pool245 = definePool({
  pool: 245, prefix: "p245-", results: batch,
  additions: {
    "rcc-treatment": {
      bindings: [], claims: [], defeaters: [],
      cohorts: [
        { id: "p245-vhl", n: 61, description: "Belzutifan for localised kidney cancer in von Hippel-Lindau disease. All participants had pancreatic lesions." },
        { id: "p245-renal-response", n: 30, containedIn: "p245-vhl", description: "Confirmed renal responders" },
        { id: "p245-pancreas-response", n: 47, containedIn: "p245-vhl", description: "Confirmed responders across all pancreatic lesions" },
        { id: "p245-pnet", n: 22, containedIn: "p245-vhl", description: "Participants with pancreatic neuroendocrine tumours" },
        { id: "p245-pnet-response", n: 20, containedIn: "p245-pnet", description: "Participants with a pancreatic neuroendocrine tumour response" },
        { id: "p245-cns", n: 50, containedIn: "p245-vhl", description: "Participants with central nervous system haemangioblastomas" },
        { id: "p245-cns-response", n: 15, containedIn: "p245-cns", description: "Participants with a central nervous system haemangioblastoma response" },
        { id: "p245-eyes", n: 16, description: "Evaluable eyes with retinal haemangioblastomas in twelve participants" },
      ],
    },
    "nmibc-treatment": {
      bindings: [], claims: [], defeaters: [],
      cohorts: [
        { id: "p245-treated", trial, n: 157, description: "All participants given nadofaragene firadenovec" },
        { id: "p245-treated-cis", trial, n: 107, containedIn: "p245-treated", description: "Treated participants with carcinoma in situ" },
        { id: "p245-treated-pap", trial, n: 50, containedIn: "p245-treated", description: "Treated participants with high-grade papillary disease alone" },
        { id: "p245-pp", trial, n: 151, containedIn: "p245-treated", description: "Participants meeting the protocol definition of BCG-unresponsive disease" },
        { id: "p245-pap", trial, n: 48, containedIn: ["p245-pp", "p245-treated-pap"], description: "Per-protocol high-grade papillary disease without carcinoma in situ" },
        { id: "p245-cis-responders", trial, n: 55, containedIn: "nmibc-gene", description: "Complete response at the first quarterly assessment" },
        { id: "p245-pap-responders", trial, n: 35, containedIn: "p245-pap", description: "Papillary disease alone and free of high-grade recurrence at the first quarterly assessment" },
      ],
    },
  },
  designs,
  limits: {
    visits: "The study assessed recurrence every three months and stopped treatment for high-grade recurrence.",
    biopsy: "The study required a bladder biopsy at one year. Some recurrences were visible only on biopsy.",
    pooled: "This exploratory analysis combined two disease groups with different starting points.",
    treated: "This estimate includes everyone treated, even those later excluded from the analysis of how well treatment worked.",
    attribution: "The study counted events after treatment began. Investigators assessed whether an event was related to the drug.",
  },
  // The primary response is already bound as nmibc-nado. Keep conditional responder
  // outcomes, cystectomy and duration on the paper where the endpoint or population
  // cannot be distinguished from a whole-cohort recurrence-free survival claim.
  readings: [
    ["cis-6", "cis", "recurrence-free-survival", "visits", "At 6 months, 42 of 103 people with carcinoma in situ were free of high-grade recurrence after nadofaragene firadenovec."],
    ["cis-9", "cis", "recurrence-free-survival", "visits", "At 9 months, 36 of 103 people with carcinoma in situ were free of high-grade recurrence after nadofaragene firadenovec."],
    ["cis-12", "cis", "recurrence-free-survival", "biopsy", "At 12 months, 25 of 103 people with carcinoma in situ were free of high-grade recurrence after nadofaragene firadenovec."],
    ["pap-3", "pap", "recurrence-free-survival", "visits", "At 3 months, 35 of 48 people with high-grade papillary disease alone were free of high-grade recurrence after nadofaragene firadenovec."],
    ["pap-6", "pap", "recurrence-free-survival", "visits", "At 6 months, 30 of 48 people with high-grade papillary disease alone were free of high-grade recurrence after nadofaragene firadenovec."],
    ["pap-9", "pap", "recurrence-free-survival", "visits", "At 9 months, 28 of 48 people with high-grade papillary disease alone were free of high-grade recurrence after nadofaragene firadenovec."],
    ["pap-12", "pap", "recurrence-free-survival", "biopsy", "At 12 months, 21 of 48 people with high-grade papillary disease alone were free of high-grade recurrence after nadofaragene firadenovec."],
    ["both-6", "both", "recurrence-free-survival", "visits", "Across both groups meeting the study criteria, 72 of 151 people were free of high-grade recurrence at 6 months."],
    ["both-9", "both", "recurrence-free-survival", "visits", "Across both groups meeting the study criteria, 64 of 151 people were free of high-grade recurrence at 9 months."],
    ["both-12", "both", "recurrence-free-survival", "pooled", "Across both groups meeting the study criteria, 46 of 151 people were free of high-grade recurrence at 12 months."],
    ["all-os", "treated", "overall-survival", "treated", "Among everyone treated in the nadofaragene firadenovec study, estimated survival at 24 months was 91.9%."],
    ["cs-severe", "treated", "adverse-event", "attribution", "In the nadofaragene firadenovec study, 29 of 157 people had a grade 3 or 4 adverse event of any cause."],
    ["cs-related", "treated", "adverse-event", "attribution", "Investigators attributed grade 3 or 4 adverse events to nadofaragene firadenovec in 6 of 157 people."],
    ["cs-serious", "treated", "adverse-event", "attribution", "In the nadofaragene firadenovec study, 14 of 157 people had a serious adverse event."],
    ["cs-stop", "treated", "treatment-discontinuation", "treated", "In the nadofaragene firadenovec study, 3 of 157 people stopped the drug because of adverse events."],
  ],
  rules: {
    kind: r => r.endpointType === "safety" ? "safety" : "rate",
    inference: r => r.endpointType === "safety" ? "rate-description" : "single-arm",
    uncontrolled: { when: () => true, note: "There was no control group. " },
  },
});
