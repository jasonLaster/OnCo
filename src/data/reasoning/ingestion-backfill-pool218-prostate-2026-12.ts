import batch from "../paper-results-fulltext-pool218-prostate-2026-12.json";
import { definePool, type PoolDesign } from "./ingestion-pool";
import { MCRPC, MHSPC } from "./metastatic-prostate/situations";

// SHA-256 of the cached PMC JATS before parsing.
// PMC4201502  220a2b0234b7d817f27d5a78ba6813f9799e33b8c387798b7284dd230e2e2fb1
// PMC7334067  0626e0ef03b43924432b897769a91a77d256f7c7d2a7bd0ca00670a8088b6867

const slice = "metastatic-prostate";
const cohorts = [
  { id: "p218-arv7", n: 62, description: "Prospective metastatic castration-resistant prostate cancer cohort. Men without detectable circulating tumour cells were excluded. The baseline assay detected AR-V7 messenger RNA by quantitative RT-PCR within 36 cycles. Prior chemotherapy was allowed." },
  { id: "p218-enza", n: 31, containedIn: "p218-arv7", description: "Starting enzalutamide with continued androgen deprivation. Twenty men had received abiraterone and eleven had not." },
  { id: "p218-abi", n: 31, containedIn: "p218-arv7", description: "Starting abiraterone plus prednisone with continued androgen deprivation. Four men had received enzalutamide and the rest had not." },
  { id: "p218-conversion", n: 42, containedIn: "p218-arv7", description: "AR-V7 undetectable at baseline and at least one further blood sample available during treatment." },
  { id: "p218-persistence", n: 16, containedIn: "p218-arv7", description: "AR-V7 detected at baseline and at least one further blood sample available during treatment." },
  { id: "p218-msk", n: 424, description: "Metastatic castration-sensitive prostate cancer at biopsy for MSK-IMPACT sequencing at a referral centre. Some men were already receiving continuous androgen deprivation. Follow-up began at tissue collection." },
];

// The exposures are observations within a cohort. Keep the drug in the regimen
// so the marker contrast cannot be read as a comparison between drugs.
function contrast(population: PoolDesign["population"], exposed: string, reference: string, regimen: string): PoolDesign {
  return {
    slice, population, regimen, comparatorKind: "active",
    intervention: [{ kind: "observation", id: exposed }],
    comparator: [{ kind: "observation", id: reference }],
  };
}

const designs = {
  enza: contrast(MCRPC, "ctc-ar-v7-mrna-detected", "ctc-ar-v7-mrna-undetectable", "Baseline circulating tumour cell RNA assay before enzalutamide, with or without prior abiraterone"),
  abi: contrast(MCRPC, "ctc-ar-v7-mrna-detected", "ctc-ar-v7-mrna-undetectable", "Baseline circulating tumour cell RNA assay before abiraterone plus prednisone, with or without prior enzalutamide"),
  volume: contrast(MHSPC, "high-volume-modified", "low-volume-modified", "Disease volume at biopsy using the study's modified definition"),
  timing: contrast(MHSPC, "metastatic-at-diagnosis", "metastatic-recurrence", "Timing of metastases in men with castration-sensitive disease at biopsy"),
  brca: contrast(MHSPC, "brca2-altered", "brca2-unaltered", "BRCA2 alteration status in the sequencing cohort at biopsy"),
  pten: contrast(MHSPC, "pten-altered", "pten-unaltered", "PTEN alteration status in the sequencing cohort at biopsy"),
};

const limits = {
  response: "The study measured messenger RNA in circulating tumour cells. Men with a positive test more often had prior treatment with the other hormone drug. These small groups cannot establish whether the test predicts more benefit from one drug than another.",
  progression: "The model accounted for full-length androgen receptor RNA and previous use of the other hormone drug. The estimate was imprecise and disease burden could still explain some of the association.",
  early: "Few deaths had occurred, so the researchers could not adjust for prior treatment or disease burden. The study did not test whether choosing a drug by the blood test improved survival.",
  volume: "The study counted visceral spread or at least four bone metastases as high volume regardless of bone location. This referral cohort describes prognosis from biopsy and cannot establish who benefits from more treatment.",
  timing: "The interval allows for a difference in either direction. Hormone treatment at biopsy differed between groups and the study did not randomise treatment.",
  gene: "The researchers examined individual genes after the main pathway analysis. The survival estimates were imprecise and cannot establish which treatment works better by gene status.",
};

// PSA-only progression and the onset of castration resistance have no exact
// endpoint in the slice. Keep those, assay frequencies, treatment history and
// genomic prevalence on the papers, separate from clinical progression.
export const pool218 = definePool({
  pool: 218, prefix: "p218-", results: batch,
  additions: { [slice]: { cohorts, bindings: [], claims: [], defeaters: [] } },
  designs, limits,
  readings: [
    ["enza-response", "enza", "psa-response", "response", "On enzalutamide, none of the men with detectable AR-V7 in circulating tumour cells had a sustained PSA response, compared with 53% of those who tested negative."],
    ["abi-response", "abi", "psa-response", "response", "On abiraterone plus prednisone, none of the men with detectable AR-V7 in circulating tumour cells had a sustained PSA response, compared with 68% of those who tested negative."],
    ["enza-pfs", "enza", "progression-free-survival", "progression", "On enzalutamide, men with detectable AR-V7 tended to have earlier progression on scans or by symptoms, or earlier death. The adjusted interval included no difference."],
    ["abi-pfs", "abi", "progression-free-survival", "progression", "On abiraterone plus prednisone, detectable AR-V7 was linked to earlier progression on scans or by symptoms, or earlier death. The adjusted interval reached the point of no difference."],
    ["enza-os", "enza", "overall-survival", "early", "In the preliminary enzalutamide analysis, men with detectable AR-V7 in circulating tumour cells had a higher rate of death than men who tested negative."],
    ["abi-os", "abi", "overall-survival", "early", "In the preliminary abiraterone analysis, men with detectable AR-V7 in circulating tumour cells had a higher rate of death than men who tested negative."],
    ["enza-median", "enza", "overall-survival", "early", "On enzalutamide, median survival was 5.5 months in men with detectable AR-V7. The group that tested negative had yet to reach its median."],
    ["abi-median", "abi", "overall-survival", "early", "On abiraterone plus prednisone, median survival was 10.6 months in men with detectable AR-V7. The group that tested negative had yet to reach its median."],
    ["msk-vol-os", "volume", "overall-survival", "volume", "In metastatic castration-sensitive prostate cancer, men with high-volume disease at biopsy had a higher rate of death than those with low-volume disease."],
    ["msk-volume-survival-difference", "volume", "overall-survival", "volume", "Over 36 months from biopsy, men with high-volume castration-sensitive disease lived an average of 4.8 months less than those with low-volume disease."],
    ["msk-time-os", "timing", "overall-survival", "timing", "In the castration-sensitive cohort, adjusted survival from biopsy showed no clear difference between men with metastases at diagnosis and those whose cancer spread later."],
    ["msk-brca-os", "brca", "overall-survival", "gene", "Among men with metastatic castration-sensitive disease, the study found no clear difference in survival from biopsy according to BRCA2 alteration status."],
    ["msk-pten-os", "pten", "overall-survival", "gene", "Among men with metastatic castration-sensitive disease, the adjusted analysis found no clear link between PTEN alterations and survival from biopsy."],
  ],
  rules: {
    kind: () => "prognosis",
    inference: () => "prognostic-association",
    // Interval crossing is an applicability gap only on treatment effects.
    applicability(r, { limit }) {
      const notes: Record<string, string> = {};
      if (r.analysis === "post-hoc") notes.analysis = limit;
      if (r.maturity?.final === false) notes.immature = limit;
      return notes;
    },
  },
});
