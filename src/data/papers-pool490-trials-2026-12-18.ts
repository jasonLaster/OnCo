import type { PaperInput, TrialInput } from "@/lib/schema";

const asOf = "2026-12-18";
const registry = (nct: string) => ({ label: "ClinicalTrials.gov", url: "https://clinicaltrials.gov/study/" + nct });

function report(pmid: string, pmcid: string, doi: string, trial: string, nct: string, studyRole: PaperInput["studyRole"]) {
  const url = "https://pmc.ncbi.nlm.nih.gov/articles/" + pmcid + "/";
  return {
    kind: "paper" as const, asOf, year: 2026, paperType: "rct" as const, studyRole, pmid, doi, trials: [trial],
    reading: { version: "published" as const, source: "PubMed Central", accessed: asOf, pmcid, url },
    registrations: [{ registry: "ClinicalTrials.gov", id: nct, url: registry(nct).url,
      relation: studyRole === "primary-report" ? "primary-study" as const : "parent-trial" as const }],
    links: [{ label: "Full text", url }, { label: "PubMed", url: "https://pubmed.ncbi.nlm.nih.gov/" + pmid + "/" },
      { label: "Journal article", url: "https://doi.org/" + doi }, registry(nct)],
  };
}

export const rezorTrial: TrialInput = {
  kind: "trial", id: "rezor", name: "REZOR", asOf, nct: "NCT03866499", phase: "3",
  sponsor: "Beta Pharma Shanghai", enrolled: 369, enrolledBasis: "randomised", cancers: ["nsclc"], drugs: ["gefitinib"],
  setting: "Untreated locally advanced or metastatic non-small-cell lung cancer with an EGFR exon 19 deletion or L858R mutation",
  tldr: "Researchers compared rezivertinib with gefitinib as first treatment for advanced lung cancer with specific changes in the EGFR gene.",
  summary: "The trial at 50 hospitals in China included people with stable brain metastases who had no symptoms from them. An independent team assessed progression without knowing which treatment each person took. The registry lists recruitment status as unknown.",
  result: "The updated analysis found a longer median time to progression in the central nervous system or death with rezivertinib in people with central nervous system metastases at enrolment.",
  keyPapers: ["paper-rezor-cns"], links: [registry("NCT03866499"), { label: "Central nervous system analysis", url: "https://pubmed.ncbi.nlm.nih.gov/41924561/" }],
};

export const papersPool490: PaperInput[] = [
  {
    ...report("41924561", "PMC13036320", "10.34133/cancomm.0018", "rezor", "NCT03866499", "updated-analysis"),
    id: "paper-rezor-cns", name: "REZOR and lung cancer that had spread to the central nervous system",
    authors: "Yang S, Zhao Y, Sun M, et al.", journal: "Cancer Communications", cancers: ["nsclc"], drugs: ["gefitinib"],
    tldr: "Among people whose lung cancer had spread to the central nervous system, the median time to worsening there or death was longer with rezivertinib than with gefitinib.",
    summary: "This update examined central nervous system outcomes in advanced non-small-cell lung cancer with an EGFR mutation. Independent reviewers assessed brain scans. The parent trial measured progression anywhere in the body.",
    sampleFlow: [{ stage: "Randomised", n: 369 }, { stage: "Central nervous system metastases at baseline", n: 159 }, { stage: "Measurable lesions there", n: 25 }],
    findings: ["Median time to progression in the central nervous system or death was 24.9 months with rezivertinib and 15.2 months with gefitinib. The hazard ratio was 0.58 (95% confidence interval 0.34 to 0.99).", "Among those with measurable lesions, 10 of 12 and 10 of 13 respectively had a response."],
    whatItMeans: "The scan results concern control of cancer in the central nervous system. This analysis cannot tell us how long people lived overall.",
    caveats: ["The small group with measurable disease leaves the response comparison uncertain. The paper gives no clear statement about advance planning of this analysis.", "For rezivertinib, the text counts five people stopping for adverse events. Supplementary Table S5 counts eight for events during treatment and five for events attributed to treatment. The gefitinib disease control interval in Table 2 has reversed limits."],
  },
  {
    ...report("41949390", "PMC13263684", "10.1182/bloodadvances.2025017738", "quantum-first", "NCT02668653", "secondary-analysis"),
    id: "paper-quantum-first-maintenance", name: "Survival among people who reached maintenance in QuANTUM-First",
    authors: "Levis MJ, Erba HP, Montesinos P, et al.", journal: "Blood Advances", cancers: ["aml"], drugs: ["quizartinib"],
    tldr: "Among people with acute myeloid leukaemia who reached maintenance treatment, the difference in overall survival between the quizartinib and placebo groups was uncertain.",
    summary: "The trial assigned treatment at diagnosis of leukaemia with an internal tandem duplication in FLT3. People continued their original assignment into maintenance. Researchers planned exploratory survival analyses in maintenance recipients and later looked at transplant and residual disease groups.",
    sampleFlow: [{ stage: "Randomised", n: 539 }, { stage: "Received maintenance", n: 208 }, { stage: "Residual disease result before maintenance", n: 170 }],
    findings: ["The hazard ratio for death from randomisation was 0.683 (95% confidence interval 0.395 to 1.183) among maintenance recipients. Among those without a prior transplant it was 0.401 (0.192 to 0.838).", "During maintenance, 91 of 116 people on quizartinib and 53 of 92 on placebo had an adverse event of grade 3 or worse."],
    whatItMeans: "Different proportions reached maintenance in the two arms. These results cannot isolate the effect of maintenance or establish who can safely skip a transplant.",
    caveats: ["The trial had limited power for these comparisons and the tests had no adjustment for multiple comparisons. Some subgroup sizes and estimates appear only in figures.", "The text counts 19 stops for adverse events on quizartinib and Table S10 counts 18 associated with treatment-emergent events. The residual disease paragraph gives 134 as a total although the negative groups alone total 134. The post-trial therapy paragraph gives 209 maintenance recipients while the disposition section gives 208."],
  },
  {
    ...report("41955993", "PMC13091123", "10.1016/j.breast.2026.104784", "nct03711877", "NCT03711877", "primary-report"),
    id: "paper-cohair-cooling", name: "COHAIR comparison of two ways to cool the scalp during breast cancer chemotherapy",
    authors: "Zhang J, Wang L, He Y, et al.", journal: "The Breast", cancers: ["breast-cancer"], technologies: ["scalp-cooling"],
    tldr: "The trial could not establish which of two cooling methods helped more women keep at least half their hair during chemotherapy for early breast cancer.",
    summary: "Women used either a chemical cold cap or a machine that cooled the scalp continuously. Researchers assessed photographs after the anthracycline course and again after taxane treatment. Women also rated how satisfied they were with hair preservation.",
    sampleFlow: [{ stage: "Randomised", n: 152 }, { stage: "Completed observation", n: 117 }],
    findings: ["After eight cycles the main analysis reported hair preservation in 66.2% with the chemical cap and 50.7% with the machine (P = 0.057). Among completers the figures were 47 of 66 and 38 of 51 respectively.", "The chemical cap group reported lower anxiety after treatment. The global quality of life comparison in Table 5 was inconclusive."],
    whatItMeans: "The abstract highlights women who completed observation. Excluding women who stopped early changes the comparison. Everyone used cooling, so the study cannot estimate its benefit over no cooling.",
    caveats: ["The trial planned for 256 women. The analysis labelled intention to treat excluded six and counted later withdrawals as failures. Table 2 omits arm sizes for that analysis. The cap counts and percentages imply different denominators across visits.", "For machine users who completed treatment, the text gives 37.3% satisfaction after eight cycles and Table 2 gives 31.3%. The quality of life medians in the text match the role function row in Table 5. The survival analysis gives no group sizes."],
  },
  {
    ...report("42033030", "PMC13650380", "10.1093/jnci/djag122", "paola-1", "NCT02477644", "secondary-analysis"),
    id: "paper-paola-1-quality-of-life", name: "Quality of life during maintenance treatment in PAOLA-1",
    authors: "Joly F, Anota A, Chabaud S, et al.", journal: "Journal of the National Cancer Institute", cancers: ["ovarian"], drugs: ["olaparib", "bevacizumab"],
    tldr: "Adding olaparib to bevacizumab after initial ovarian cancer treatment made little difference to average global quality of life. Some symptoms worsened sooner with olaparib.",
    summary: "The trial included people with advanced ovarian, fallopian tube or primary peritoneal cancer. Participants completed questionnaires every 12 weeks for up to two years. The planned secondary analyses measured changes in scores and time to lasting deterioration or death.",
    sampleFlow: [{ stage: "Randomised", n: 806 }, { stage: "Baseline and follow-up scores", n: 770 }],
    findings: ["The adjusted difference in global health score change was 1.65 points (95% confidence interval −0.27 to 3.56). The trial defined 10 points as clinically important.", "The hazard ratio for lasting deterioration in global health or death was 0.88 (95% confidence interval 0.72 to 1.07). The estimates for appetite loss and for nausea and vomiting favoured placebo."],
    whatItMeans: "An average score can hide changes in individual symptoms and differences between visits.",
    caveats: ["The analyses by tumour DNA repair status and after progression were post hoc. Of 465 people whose cancer progressed, 103 provided questionnaires afterwards. Only some scales have time to deterioration estimates in the text."],
  },
];
