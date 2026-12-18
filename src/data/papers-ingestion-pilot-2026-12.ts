import type { PaperInput } from "@/lib/schema";

const asOf = "2026-12-11";
const p = (x: Omit<PaperInput, "kind" | "asOf">): PaperInput => ({ kind: "paper", asOf, ...x });
const doi = (label: string, d: string) => ({ label, url: `https://doi.org/${d}` });
const pubmed = (id: string) => ({ label: "PubMed", url: `https://pubmed.ncbi.nlm.nih.gov/${id}/` });
const pmc = (id: string) => ({ label: "PubMed Central", url: `https://pmc.ncbi.nlm.nih.gov/articles/${id}/` });
const ct = (nct: string) => ({ label: `ClinicalTrials.gov ${nct}`, url: `https://clinicaltrials.gov/study/${nct}` });

/**
 * Two papers ingested on 11 December 2026 to practise the article-ingestion workflow (docs/INGESTION-WORKFLOW.md).
 * Both are open-access reports of trials the corpus already holds, and both were absent from it: the PubMed ids were
 * looked up against every paper record, and the DOIs against the corpus's own DOI index, before these were written.
 * Each DOI was resolved through Crossref and each PubMed id through PubMed and Europe PMC; the full text was read as
 * raw XML from Europe PMC, and the registry id of the ASCENT trial was read from the ClinicalTrials.gov API. Every
 * figure that other records rest on sits in src/data/paper-results-backfill-2026-12.json with the sentence it came from.
 */
export const papersIngestionPilot202612: PaperInput[] = [
  p({
    id: "paper-ascent-final-results-jco-2024",
    name: "Final Results From the Randomized Phase III ASCENT Clinical Trial in Metastatic Triple-Negative Breast Cancer and Association of Outcomes by Human Epidermal Growth Factor Receptor 2 and Trophoblast Cell Surface Antigen 2 Expression",
    aka: ["ASCENT final analysis", "ASCENT clinical trial update"],
    tldr: "In the final analysis of 529 people with triple-negative breast cancer that had come back after earlier treatment, sacituzumab govitecan kept people alive longer than single-agent chemotherapy: 11.8 months against 6.9 months. The benefit held at every level of the Trop-2 marker and in both HER2 groups, though these were exploratory comparisons.",
    summary: "This Clinical Trial Update reports the final efficacy secondary end points of the phase 3 ASCENT trial, which randomly assigned patients with relapsed or refractory metastatic triple-negative breast cancer 1:1 to sacituzumab govitecan (267 patients) or to the single-agent chemotherapy chosen by their physician (262 patients). Unlike the first report, this analysis includes patients with brain metastases at baseline.\n\nSacituzumab govitecan improved median progression-free survival (4.8 versus 1.7 months; hazard ratio 0.41, 95% CI 0.33 to 0.52) and median overall survival (11.8 versus 6.9 months; hazard ratio 0.51, 95% CI 0.42 to 0.63). Post hoc analyses by Trop-2 expression, divided into quartiles, and by HER2 status are also reported; the authors state that they are exploratory, not powered, and used archival tissue. Discontinuations because of adverse events were 5 percent or fewer, with no treatment-related deaths.\n\nSource: the abstract and full text on Europe PMC, read as raw text on 11 December 2026.",
    journal: "Journal of Clinical Oncology", year: 2024, doi: "10.1200/jco.23.01409", pmid: "38422473",
    authors: "Bardia A, Rugo HS, Tolaney SM, et al.", paperType: "rct", studyRole: "updated-analysis", participants: 529,
    findings: [
      "Median progression-free survival 4.8 months with sacituzumab govitecan against 1.7 months with physician's-choice chemotherapy; hazard ratio 0.41 (95% CI 0.33 to 0.52), in all 529 randomized patients.",
      "Median overall survival 11.8 months against 6.9 months; hazard ratio 0.51 (95% CI 0.42 to 0.63).",
      "Post hoc: no significant interaction between treatment and Trop-2 expression for progression-free survival; for overall survival the interaction with Trop-2 H-score quartile was P = .054.",
    ],
    whatItMeans: "The first ASCENT report counted only patients without brain metastases. This update counts everyone randomized and reaches the same conclusion: the antibody-drug conjugate beat chemotherapy for people with metastatic triple-negative breast cancer who had already had at least two earlier chemotherapy regimens. The Trop-2 and HER2 analyses are descriptive, so they do not decide who should or should not receive the drug.",
    caveats: [
      "The Trop-2 and HER2 subgroup analyses were post hoc, not prespecified, and not powered; the authors list this among the study's limitations.",
      "Median follow-up was 6.3 months in the chemotherapy arm and 11.2 months in the sacituzumab govitecan arm, so the two arms were observed for different lengths of time.",
      "The adverse-event rates quoted in the discussion restate the earlier analysis; this update gives no new safety table in its text.",
    ],
    links: [doi("J Clin Oncol 2024", "10.1200/JCO.23.01409"), pubmed("38422473"), pmc("PMC11107894"), ct("NCT02574455")],
    tags: ["europepmc-ingest", "ingestion-pilot"], trials: ["ascent"], journals: ["jco"],
    registrations: [{ registry: "ClinicalTrials.gov", id: "NCT02574455", url: "https://clinicaltrials.gov/study/NCT02574455", relation: "primary-study" }],
  }),
  p({
    id: "paper-keynote-522-asia-subgroup-jama-netw-open-2023",
    name: "Pembrolizumab Plus Chemotherapy Followed by Pembrolizumab in Patients With Early Triple-Negative Breast Cancer: A Secondary Analysis of the KEYNOTE-522 Randomized Clinical Trial",
    aka: ["KEYNOTE-522 Asia subgroup", "KEYNOTE-522 East and Southeast Asia"],
    tldr: "In the 216 people with early triple-negative breast cancer who joined KEYNOTE-522 in Korea, Japan, Taiwan and Singapore, adding pembrolizumab to chemotherapy raised the rate of no cancer left at surgery from 40.0 to 58.7 percent and lowered the risk of recurrence or death (hazard ratio 0.35). The numbers are small and the authors call them descriptive.",
    summary: "This secondary analysis reports the 216 of 1,174 KEYNOTE-522 patients who were enrolled in East and Southeast Asia: 136 given pembrolizumab with chemotherapy and 80 given placebo with chemotherapy, then pembrolizumab or placebo after surgery. The trial was powered for the global population and no alpha was assigned to this subgroup, so the authors call its results descriptive only.\n\nPathologic complete response was 58.7 percent (95% CI 46.7 to 69.9) with pembrolizumab and 40.0 percent (95% CI 26.4 to 54.8) with placebo; benefit was seen regardless of PD-L1 status. At the interim analysis with a median follow-up of about 40 months, event-free survival events occurred in 13 of 136 patients (9.6 percent) and 20 of 80 (25.0 percent) (hazard ratio 0.35, 95% CI 0.17 to 0.71), and 36-month event-free survival was 91.2 and 77.2 percent. Grade 3 or 4 treatment-related adverse events occurred in 80.1 and 81.0 percent; grade 3 or 4 immune-mediated events and infusion reactions in 12.5 and 1.3 percent.\n\nSource: the full text on Europe PMC, read as raw text on 11 December 2026.",
    journal: "JAMA Network Open", year: 2023, doi: "10.1001/jamanetworkopen.2023.42107", pmid: "37966841",
    authors: "Takahashi M, Cortés J, Dent R, et al.", paperType: "rct", studyRole: "secondary-analysis", participants: 216,
    findings: [
      "Pathologic complete response 58.7 percent (44 of 75) with pembrolizumab plus chemotherapy against 40.0 percent (20 of 50) with placebo plus chemotherapy, at the first interim analysis.",
      "Event-free survival: 13 of 136 events (9.6 percent) against 20 of 80 (25.0 percent); hazard ratio 0.35 (95% CI 0.17 to 0.71); 36-month rate 91.2 against 77.2 percent.",
      "Overall survival at the interim analysis: 6 of 136 deaths (4.4 percent) against 14 of 80 (17.5 percent); hazard ratio 0.24 (95% CI 0.09 to 0.62).",
    ],
    whatItMeans: "These results fit the main KEYNOTE-522 findings and support using the same treatment in Asian countries. They do not show that pembrolizumab works better in Asia: the subgroup is small, has no assigned alpha, and its confidence intervals are wide.",
    caveats: [
      "No alpha was assigned to the Asia subgroup, and the authors say the results are descriptive only.",
      "The event-free survival and overall survival figures come from an interim analysis, and median event-free survival was not reached in either group.",
      "Event-free survival by pathologic complete response is a prespecified but nonrandomized, exploratory analysis; the groups were formed by an outcome seen at surgery.",
    ],
    links: [doi("JAMA Netw Open 2023", "10.1001/jamanetworkopen.2023.42107"), pubmed("37966841"), pmc("PMC10652156"), ct("NCT03036488")],
    tags: ["europepmc-ingest", "ingestion-pilot"], trials: ["keynote-522"],
    registrations: [{ registry: "ClinicalTrials.gov", id: "NCT03036488", url: "https://clinicaltrials.gov/study/NCT03036488", relation: "primary-study" }],
  }),
  /*
   * Added 17 December 2026. The claims pembrolizumab-asia-efs and pembrolizumab-asia-os, and four results in
   * src/data/paper-results-backfill-2026-12.json, cited this paper by PubMed id without a paper record, so their proofs
   * reported a dangling source. The PubMed id was resolved through Europe PMC and the DOI through Crossref. Both name
   * this paper, and its abstract carries every figure those results quote. The record rests on the abstract alone,
   * because Europe PMC's full-text service returned a server error when it was written.
   */
  {
    ...p({
      id: "paper-keynote-522-asia-updated-breast-2026",
      name: "Pembrolizumab plus chemotherapy followed by pembrolizumab in participants in Asia with early triple-negative breast cancer: An updated subgroup analysis of the KEYNOTE-522 randomized clinical trial",
      aka: ["KEYNOTE-522 Asia subgroup, updated analysis", "KEYNOTE-522 Asia overall survival"],
      tldr: "With longer follow-up of the 216 people in KEYNOTE-522 who were enrolled in Asia, adding pembrolizumab to chemotherapy lowered the risk of recurrence or death (hazard ratio 0.43) and the risk of death (hazard ratio 0.41). At 5 years, 91.9 percent were alive with pembrolizumab and 81.1 percent with placebo. The group is small, so the intervals are wide.",
      summary: "This updated subgroup analysis reports overall survival, updated event-free survival and safety for the 216 of 1,174 KEYNOTE-522 participants who were enrolled in Asia, at a data cutoff of 22 March 2024. Participants with newly diagnosed, high-risk, early-stage triple-negative breast cancer were randomized 2:1 to neoadjuvant pembrolizumab or placebo with chemotherapy, then adjuvant pembrolizumab or placebo after surgery.\n\nEvent-free survival events occurred in 18 of 136 participants (13.2 percent) given pembrolizumab with chemotherapy and 22 of 80 (27.5 percent) given placebo with chemotherapy (hazard ratio 0.43, 95% CI 0.23 to 0.81); 60-month event-free survival was 87.4 and 72.1 percent. Deaths were 12 of 136 (8.8 percent) and 16 of 80 (20.0 percent) (hazard ratio 0.41, 95% CI 0.19 to 0.86); 60-month overall survival was 91.9 and 81.1 percent. Treatment-related adverse events led to stopping treatment in 19 of 136 (14.0 percent) and 7 of 79 (8.9 percent).\n\nSource: the abstract on Europe PMC, read as raw text on 17 December 2026. The full text could not be read that day.",
      journal: "The Breast", year: 2026, doi: "10.1016/j.breast.2026.104904", pmid: "42743832",
      authors: "Park YH, Hui R, Im SA, et al.", paperType: "rct", studyRole: "updated-analysis", participants: 216,
      findings: [
        "Event-free survival: 18 of 136 events (13.2 percent) with pembrolizumab plus chemotherapy against 22 of 80 (27.5 percent) with placebo plus chemotherapy; hazard ratio 0.43 (95% CI 0.23 to 0.81); 60-month rate 87.4 against 72.1 percent.",
        "Overall survival: 12 of 136 deaths (8.8 percent) against 16 of 80 (20.0 percent); hazard ratio 0.41 (95% CI 0.19 to 0.86); 60-month rate 91.9 against 81.1 percent.",
        "Treatment-related adverse events led to stopping treatment in 19 of 136 (14.0 percent) with pembrolizumab plus chemotherapy and 7 of 79 (8.9 percent) with placebo plus chemotherapy.",
      ],
      whatItMeans: "This is the later look at the same Asia subgroup that the 2023 secondary analysis reported at an interim cut. With more follow-up, the direction is unchanged and matches the whole trial: fewer recurrences and fewer deaths with pembrolizumab. It supports using the same treatment in Asia. It does not show that the effect there is larger or smaller than elsewhere.",
      caveats: [
        "A regional subgroup of 216 of 1,174 randomized participants. The hazard ratios rest on 40 event-free survival events and 28 deaths, so their confidence intervals are wide.",
        "The 2023 report of this subgroup (PubMed 37966841) states that no alpha was assigned to it and that its results are descriptive only.",
        "Written from the abstract alone: follow-up time, PD-L1 subgroups and the full safety table are not recorded here.",
      ],
      links: [doi("Breast 2026", "10.1016/j.breast.2026.104904"), pubmed("42743832"), pmc("PMC13597290"), ct("NCT03036488")],
      tags: ["europepmc-ingest", "ingestion-pilot"], trials: ["keynote-522"], journals: ["the-breast"],
      registrations: [{ registry: "ClinicalTrials.gov", id: "NCT03036488", url: "https://clinicaltrials.gov/study/NCT03036488", relation: "primary-study" }],
    }),
    asOf: "2026-12-17",
  },
];
