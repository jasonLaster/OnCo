import batch from "../paper-results-fulltext-pool222-colorectal-2026-12.json";
import { definePool, type PoolDesign } from "./ingestion-pool";

// SHA-256 of the cached PMC JATS before parsing.
// PMC5844818  06394489fb540f1f3833bedf9fce864ec19269a5ec4bf1e9c29167a3ce242a28
// PMC6839794  a0b5d44d8a1159d268f007072fe4a0430a887b9ae734e6e40d017b6454645760

// Site is the measured exposure in these prognostic comparisons, never a treatment.
// The expression cohort spans stages. European registry trends and tumour profiles
// have no matching treatment endpoint. The small anti-EGFR series cannot be extended
// to the whole right colon, and the Results and Discussion disagree on its outcomes.
const prognosis = (regimen: string): PoolDesign => ({
  slice: "metastatic-colorectal",
  population: { cancer: "colorectal", phase: ["metastatic-first-line", "metastatic-later-line"] },
  intervention: [], comparator: [], comparatorKind: "none", regimen,
});

export const pool222 = definePool({
  pool: 222, results: batch, prefix: "p222-os-",
  additions: {
    "metastatic-colorectal": {
      cohorts: [
        { id: "p222-ngs", n: 1876, description: "Patients with metastatic colorectal cancer who had tumour sequencing at MD Anderson" },
        { id: "p222-site", containedIn: "p222-ngs", description: "Patients whose records identified the exact primary site. The authors could assign a side but no exact site for 51 patients." },
        { id: "p222-right-site", containedIn: "p222-site", description: "Right colon primaries with a known site, including the transverse colon" },
        { id: "p222-transverse", n: 86, containedIn: "p222-right-site", description: "Transverse colon primaries in the sequencing cohort" },
        { id: "p222-egfr", n: 17, containedIn: "p222-transverse", description: "Patients with RAS and BRAF V600 wild-type transverse colon cancer assessed for response to later-line anti-EGFR therapy with chemotherapy" },
        { id: "p222-cimp", n: 457, description: "Separate ATTACC cohort with metastatic colorectal cancer assessed for CpG island methylation" },
      ],
      claims: [], bindings: [], defeaters: [],
    },
  },
  designs: {
    right: prognosis("Right colon compared with rectum"),
    left: prognosis("Left colon compared with rectum"),
    cecum: prognosis("Cecum compared with rectum"),
    ascending: prognosis("Ascending colon compared with rectum"),
    hepatic: prognosis("Hepatic flexure compared with rectum"),
    transverse: prognosis("Transverse colon compared with rectum"),
    withinRight: prognosis("Transverse colon compared with the rest of the right colon"),
  },
  limits: {
    crude: "The groups differed in age and tumour characteristics. The unadjusted comparison cannot separate these differences from the primary site.",
    adjusted: "The analysis adjusted for measured differences in a single centre. Other differences between patients could still explain part of the association.",
    site: "Only patients with a known primary site could enter this comparison. The groups differed in other ways and the analysis did not adjust for those differences.",
    adjustedSite: "This analysis used patients with a known primary site. Adjustment can account only for measured differences. It does not show which treatment works better.",
    transverse: "The adjusted comparison did not show a clear difference. The paper gives a test for the adjusted comparison but no adjusted hazard ratio in the text.",
    uncertain: "The confidence interval allows for a higher or lower hazard of death. These data cannot establish that survival was the same.",
  },
  readings: [
    ["right-crude", "right", "overall-survival", "crude", "After diagnosis of metastatic disease, people with right colon tumours had a higher hazard of death than those with rectal tumours in the unadjusted analysis."],
    ["left-crude", "left", "overall-survival", "uncertain", "The unadjusted analysis found no clear difference in survival between people with left colon and rectal tumours."],
    ["right-adjusted", "right", "overall-survival", "adjusted", "People with right colon tumours had a higher hazard of death than those with rectal tumours even after adjustment for measured differences."],
    ["cecum-crude", "cecum", "overall-survival", "site", "In the unadjusted analysis, people with tumours in the cecum had a higher hazard of death than those with rectal tumours."],
    ["ascending-crude", "ascending", "overall-survival", "site", "In the unadjusted analysis, people with ascending colon tumours had a higher hazard of death than those with rectal tumours."],
    ["hepatic-crude", "hepatic", "overall-survival", "site", "In the unadjusted analysis, people with tumours at the hepatic flexure had a higher hazard of death than those with rectal tumours."],
    ["transverse-crude", "transverse", "overall-survival", "transverse", "People with transverse colon tumours had a higher hazard of death than those with rectal tumours before adjustment."],
    ["cecum-adjusted", "cecum", "overall-survival", "adjustedSite", "After adjustment, tumours in the cecum were still associated with a higher hazard of death than rectal tumours."],
    ["ascending-adjusted", "ascending", "overall-survival", "adjustedSite", "After adjustment, ascending colon tumours were still associated with a higher hazard of death than rectal tumours."],
    ["hepatic-adjusted", "hepatic", "overall-survival", "adjustedSite", "After adjustment, tumours at the hepatic flexure were still associated with a higher hazard of death than rectal tumours."],
    ["transverse-adjusted", "transverse", "overall-survival", "transverse", "After adjustment, the study found no clear survival difference between people with transverse colon and rectal tumours."],
    ["transverse-right-crude", "withinRight", "overall-survival", "uncertain", "Before adjustment, survival did not clearly differ between people with tumours in the transverse colon and those with tumours elsewhere in the right colon."],
    ["transverse-right-adjusted", "withinRight", "overall-survival", "uncertain", "After adjustment, survival did not clearly differ between people with tumours in the transverse colon and those with tumours elsewhere in the right colon."],
  ],
  rules: {
    kind: () => "prognosis",
    inference: () => "prognostic-association",
    applicability: (row, { limit }): Record<string, string> => row.subgroup ? { subgroup: limit } : {},
  },
});
