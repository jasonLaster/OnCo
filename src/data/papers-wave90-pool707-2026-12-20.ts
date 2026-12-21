import type { PaperInput } from "@/lib/schema";

const asOf = "2026-12-20";
const paperLink = (pmid: string) => ({
  label: `PubMed ${pmid}`,
  url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/`,
});

function fulltextArticle(
  pmid: string,
  pmcid: string,
  doi: string,
  journal: string,
  year: number,
  paperType: PaperInput["paperType"] = "observational",
): Pick<
  PaperInput,
  "kind" | "paperType" | "year" | "asOf" | "pmid" | "doi" | "journal" | "reading" | "links"
> {
  const url = `https://pmc.ncbi.nlm.nih.gov/articles/${pmcid}/`;
  return {
    kind: "paper",
    paperType,
    year,
    asOf,
    pmid,
    doi,
    journal,
    reading: { version: "published", source: "PubMed Central", pmcid, url, accessed: asOf },
    links: [
      { label: journal, url: `https://doi.org/${doi}` },
      paperLink(pmid),
      { label: "Full text", url },
    ],
  };
}

export const papersWave90Pool707: PaperInput[] = [
  {
    ...fulltextArticle(
      "36074219",
      "PMC9550727",
      "10.1007/s10549-022-06717-x",
      "Breast Cancer Research and Treatment",
      2022,
      "observational",
    ),
    id: "paper-sajdik-parsortix-ctc-breast-bcrt-2022",
    name: "Comparison of microfluidic platforms for the enrichment of circulating tumor cells in breast cancer patients",
    authors: "Sajdik C, Schuster E, Holzer B, et al.",
    studyRole: "primary-report",
    participants: 60,
    cancers: ["breast-hr-positive", "breast-her2-positive", "tnbc"],
    technologies: ["parsortix-ctc-harvest", "ctc-capture", "liquid-biopsy"],
    tldr: "In 60 treatment-naive breast cancer patients (41 early, 19 metastatic) and 26 healthy female donors, single-step Parsortix GEN3D6.5 microfluidic enrichment with multi-marker qPCR detected at least one circulating tumour cell-related transcript above threshold in 38.3% (23 of 60) of breast cancer samples versus 3.8% (1 of 26) of healthy donors, with higher EpCAM (31.6% vs 7.3%, P = 0.023) and CK19 (21.1% vs 2.4%, P = 0.031) positivity in metastatic than early disease.",
    summary:
      "Sajdik and colleagues compared three Parsortix microfluidic enrichment workflows for circulating tumour cell (CTC)-related gene expression analysis by qPCR in blood samples from 60 treatment-naive breast cancer patients (41 early stage I to II and 19 metastatic stage IV) and 26 female healthy donors at Vienna General Hospital, Austria: single-step separation with the GEN3D6.5 cassette (PX6.5), two-step density gradient pre-enrichment followed by GEN3D6.5 (DG6.5), and two-step density gradient pre-enrichment followed by GEN3D10 (DG10).\n\nUsing single-step PX6.5, at least one transcript above the healthy-donor-derived cut-off threshold was detected in 23 of 60 (38.3%) breast cancer samples—14 of 41 (34.1%) early and 9 of 19 (47.4%) metastatic (Fisher exact P = 0.397)—compared with 1 of 26 (3.8%) healthy donor samples. Epithelial markers EpCAM (6 of 19 [31.6%] vs 3 of 41 [7.3%], P = 0.023) and TaqMan CK19 (4 of 19 [21.1%] vs 1 of 41 [2.4%], P = 0.031) were more prevalent in metastatic than early breast cancer, whereas CK19 measured by LightCycler FRET probes without pre-amplification was detected in 5 of 60 (8.3%) breast cancer samples (2 of 41 early, 3 of 19 metastatic in Table 1; P = 0.314). TaqMan and LightCycler CK19 assays showed substantial agreement (Cohen's kappa 0.74, 95% CI 0.34 to 1.16), as did CK19 and SCGB2A2 positivity (Cohen's kappa 0.86, 95% CI 0.46 to 1.27).\n\nIn 24 paired breast cancer samples (8 early, 16 metastatic) comparing PX6.5 with two-step DG6.5, 10 of 12 PX6.5-positive samples remained positive after DG6.5 (positive percent agreement 83.3%, negative percent agreement 33.3%, prevalence-adjusted bias-adjusted kappa 0.17, McNemar P = 0.114), while EMP2 (P = 0.008) and SCL6A8 (P = 0.027) were detected more often after DG6.5 because lower leukocyte background lowered detection thresholds. In 24 paired early breast cancer samples comparing PX6.5 with DG10, concordance was low (4 of 24 positive in both workflows, prevalence-adjusted bias-adjusted kappa 0.33, McNemar P = 0.077).",
    findings: [
      "With single-step Parsortix GEN3D6.5 (PX6.5), 23 of 60 (38.3%) breast cancer samples had at least one CTC-related transcript above threshold (14 of 41 [34.1%] early, 9 of 19 [47.4%] metastatic; Fisher exact P = 0.397) versus 1 of 26 (3.8%) healthy donors.",
      "EpCAM (31.6% vs 7.3%, P = 0.023) and TaqMan CK19 (21.1% vs 2.4%, P = 0.031) positivity were higher in metastatic than early breast cancer; TaqMan and LightCycler CK19 assays agreed substantially (Cohen's kappa 0.74, 95% CI 0.34 to 1.16), as did CK19 and SCGB2A2 (kappa 0.86, 95% CI 0.46 to 1.27).",
      "In 24 paired breast cancer samples comparing PX6.5 and two-step DG6.5, overall positive percent agreement was 83.3% (10 of 12) and negative percent agreement was 33.3% (kappa 0.17, McNemar P = 0.114), with significantly more EMP2-positive (P = 0.008) and SCL6A8-positive (P = 0.027) calls after DG6.5.",
      "In 24 paired early breast cancer samples comparing PX6.5 and two-step DG10, only 4 of 24 samples were positive in both workflows (prevalence-adjusted bias-adjusted kappa 0.33, McNemar P = 0.077).",
    ],
    whatItMeans:
      "Single-step Parsortix GEN3D6.5 enrichment supports multi-marker qPCR detection of breast cancer CTC transcripts with high specificity against healthy donors, whereas adding upfront density gradient depletion reduces leukocyte background at the expense of tumour cell loss and shifts cut-off thresholds for leukocyte-expressed genes; no clinical survival or treatment-response outcomes were evaluated.",
    caveats: [
      "Single-centre observational technical biomarker study of 60 breast cancer patients and 26 healthy donors, with small paired method-comparison subsets (n = 24 each) and no clinical outcome or longitudinal follow-up.",
      "Internal reporting discrepancies exist between text and Table 1: text prints metastatic EpCAM prevalence as 31.3% whereas Table 1 prints 6 of 19 (31.6%), and text prints LightCycler CK19-FRET as 5 of 60 (4 of 19 [21.1%] metastatic and 2 of 41 [4.9%] early, which sums to 6) whereas Table 1 prints 5 of 60 (3 of 19 [15.8%] metastatic and 2 of 41 [4.8%] early, matching the reported Fisher exact P = 0.314).",
      "In Table 3, the EMP2 contingency cells (3, 6, 2, 14) sum to 25 rather than the 24 paired early breast cancer samples stated in the table caption.",
    ],
  },
  {
    ...fulltextArticle(
      "32790691",
      "PMC7425969",
      "10.1371/journal.pone.0237308",
      "PLoS ONE",
      2020,
      "observational",
    ),
    id: "paper-drucker-ctc-enrichment-mbc-plosone-2020",
    name: "Comparative performance of different methods for circulating tumor cell enrichment in metastatic breast cancer patients",
    authors: "Drucker A, Teh EM, Kostyleva R, et al.",
    studyRole: "primary-report",
    participants: 23,
    cancers: ["breast-hr-positive", "breast-her2-positive", "tnbc"],
    technologies: ["ctc-capture", "liquid-biopsy"],
    tldr: "In 23 metastatic breast cancer patients (32 blood isolations), label-free CTC enrichment detected circulating tumour cells in 61% (14 of 23) of patients and 56% (18 of 32) of isolations overall, with ScreenCell Cyto filters detecting CTCs in 75% (6 of 8) of isolations (mean 4.2 CTCs/mL) versus 54% (15 of 28) with RosetteSep (mean 0.55 CTCs/mL; P = 0.29).",
    summary:
      "Drucker and colleagues evaluated four circulating tumour cell (CTC) enrichment methods—antigen-based immunomagnetic separation (Dynabeads and EasySep) and biophysical/label-free methods (RosetteSep density depletion and ScreenCell Cyto size filtration)—first in cell-line spiking assays and then applied the two biophysical methods to peripheral blood from 23 recurrent or newly diagnosed metastatic breast cancer patients (22 female, 1 male; median age 58 years) enrolled at the Nova Scotia Cancer Centre between September 2010 and September 2013.\n\nAcross the 23 patients, 14 (61%) had CTCs detected (Table 3). Four patients underwent repeat sampling, yielding 32 separate isolations (24 RosetteSep only, 2 ScreenCell only, and 6 paired with both methods): 18 of 32 (56%) isolations were positive for CTCs, 12 of 32 (38%) were negative, and 2 of 32 (6%) were inconclusive due to poor staining. By platform, RosetteSep (n = 28 isolations) detected CTCs in 54% (15 of 28) of isolations at a mean of 0.55 CTCs/mL, whereas ScreenCell Cyto filters (n = 8 isolations) detected CTCs in 75% (6 of 8) of isolations at a mean of 4.2 CTCs/mL; the difference in mean CTC concentration was not statistically significant (P = 0.29). Among the 6 paired isolations processed with both methods, 5 of 6 (83%) were positive by both methods (mean 0.2 CTCs/mL by RosetteSep vs 0.6 CTCs/mL by ScreenCell), and 1 of 6 (17%) was detected by ScreenCell alone (1 CTC/mL). Serial CTC monitoring alongside CT imaging was described qualitatively in two triple-negative metastatic breast cancer patients.",
    findings: [
      "CTCs were detected in 14 of 23 (61%) metastatic breast cancer patients and in 18 of 32 (56%) blood isolations overall (12 negative, 2 inconclusive).",
      "RosetteSep detected CTCs in 15 of 28 (54%) isolations (mean 0.55 CTCs/mL) and ScreenCell Cyto filters detected CTCs in 6 of 8 (75%) isolations (mean 4.2 CTCs/mL), with no statistically significant difference in mean CTCs/mL (P = 0.29).",
      "In 6 paired isolations processed by both methods, 5 of 6 (83%) were CTC-positive on both platforms (mean 0.2 vs 0.6 CTCs/mL for RosetteSep vs ScreenCell) and 1 of 6 (17%) was positive on ScreenCell only.",
    ],
    whatItMeans:
      "Both RosetteSep and ScreenCell Cyto filtration can isolate CTCs independently of EpCAM expression in metastatic breast cancer, with numerically higher detection rate and cell yield per millilitre for ScreenCell in a very small sample (n = 8 isolations), though manual immunocytochemistry enumeration and small cohort size preclude conclusions on clinical utility or prognostic accuracy.",
    caveats: [
      "Small single-centre observational study (23 patients, 32 isolations) with only 8 ScreenCell isolations and 6 head-to-head paired isolations; no formal survival or clinical-outcome association was tested.",
      "Abstract and Discussion describe the platform denominators (15 of 28 and 6 of 8) as metastatic breast cancer patients, whereas Results clarify that 28 and 8 are blood isolations/samples from 23 patients (including repeat draws and 6 paired isolations).",
      "Minor internal discrepancies appear between Results text and Table 3: text reports age range 41 to 78 years and 3 (13%) HER2-positive patients, whereas Table 3 prints age range 43 to 78 years and 4 (17%) HER2-positive patients.",
    ],
  },
];
