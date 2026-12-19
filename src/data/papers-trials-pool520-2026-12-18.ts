import type { PaperInput, TrialInput } from "@/lib/schema";

const asOf = "2026-12-18";
function publication(pmid: string, pmcid: string, doi: string, trial: string, nct: string) {
  const url = `https://pmc.ncbi.nlm.nih.gov/articles/${pmcid}/`;
  return {
    kind: "paper" as const, paperType: "rct" as const, asOf, year: 2025, pmid, doi, trials: [trial],
    registrations: [{ registry: "ClinicalTrials.gov", id: nct, url: `https://clinicaltrials.gov/study/${nct}` }],
    reading: { version: "published" as const, source: "PubMed Central", accessed: asOf, url, pmcid },
    links: [{ label: "Full text", url }, { label: "Journal article", url: `https://doi.org/${doi}` }],
  };
}

export const papersPool520: PaperInput[] = [
  {
    ...publication("40491042", "PMC12479128", "10.1002/cac2.70041", "song-tcx-tac", "NCT01354522"),
    id: "paper-song-tcx-tac", name: "Capecitabine or an anthracycline after surgery for high-risk HER2-negative breast cancer",
    authors: "Song Y, Wang Y, et al.", journal: "Cancer Communications", studyRole: "primary-report",
    cancers: ["breast-hr-positive", "tnbc"], drugs: ["capecitabine", "docetaxel", "cyclophosphamide", "doxorubicin", "epirubicin"],
    participants: 204, analysisTiming: { dataCutoff: "2023-07-19", medianFollowUpMonths: 124.4 },
    tldr: "More women were alive at ten years with capecitabine. The difference in survival without disease was uncertain.",
    summary: "At a single hospital in Beijing, women with high-risk early breast cancer received docetaxel and cyclophosphamide after surgery. The third drug was capecitabine or an anthracycline. The investigators measured both survival outcomes from surgery.",
    findings: [
      "At ten years, disease-free survival was 71.5% with capecitabine and 67.6% with an anthracycline. Overall survival was 91.0% and 77.2%, respectively.",
      "Grade 3 or 4 side effects affected 29 of 68 and 92 of 136 women, respectively. Severe hand-foot syndrome was more common with capecitabine.",
    ],
    whatItMeans: "The two primary outcomes gave different answers. A larger study could help establish whether the survival difference holds up.",
    caveats: ["Slow recruitment stopped the trial at 204 of the planned 582 participants. The exploratory subgroup estimates appear in a forest plot and could not be verified as text."],
  },
  {
    ...publication("40504550", "PMC12160816", "10.1093/oncolo/oyaf101", "tang-pld-adjuvant", "NCT03949634"),
    id: "paper-tang-pld-adjuvant", name: "Heart safety of liposomal and conventional doxorubicin after breast cancer surgery",
    authors: "Tang L, He M, et al.", journal: "The Oncologist", studyRole: "primary-report", participants: 272,
    cancers: ["breast-cancer"], drugs: ["pegylated-liposomal-doxorubicin", "doxorubicin", "cyclophosphamide", "docetaxel", "paclitaxel"],
    sampleFlow: [{ stage: "Randomised", n: 272 }, { stage: "Received chemotherapy and entered the efficacy and safety analyses", n: 247 }],
    analysisTiming: { arms: [{ name: "Pegylated liposomal doxorubicin", medianFollowUpMonths: 55.4 }, { name: "Doxorubicin", medianFollowUpMonths: 55.2 }] },
    tldr: "Severe side effects were less common with liposomal doxorubicin. Too few women had heart problems to establish a difference in heart safety.",
    summary: "After surgery for high-risk early breast cancer, women received either form of doxorubicin with cyclophosphamide, then a taxane. The primary outcome combined a fall in the heart’s pumping function with congestive heart failure, counting either event.",
    findings: [
      "Table 2 reports heart toxicity in 0 of 131 women on liposomal doxorubicin and 3 of 116 on conventional doxorubicin.",
      "Grade 3 or 4 side effects affected 43.5% and 61.2%, respectively. Five-year overall survival was 90.4% and 91.6%.",
    ],
    whatItMeans: "A rise in troponin, a marker of heart injury, was less common with liposomal doxorubicin. The clinical importance of this finding remains uncertain.",
    caveats: [
      "The abstract calls 247 women enrolled. The report says 272 were randomised and only the 247 who started chemotherapy entered the analyses.",
      "The discussion also gives 2.3% versus 4.3% for heart toxicity without reconciling these figures with Table 2. The table’s composite P value does not reproduce with a two-sided Fisher exact test.",
    ],
  },
  {
    ...publication("40505060", "PMC12496241", "10.1182/bloodadvances.2025016160", "prevapix-all", "NCT02369653"),
    id: "paper-prevapix-obesity", name: "Apixaban and blood clots in children with obesity in PREVAPIX-ALL",
    authors: "Rodriguez V, O'Brien SH, et al.", journal: "Blood Advances", studyRole: "secondary-analysis",
    participants: 82, cancers: ["all-leukemia", "non-hodgkin-lymphoma"], drugs: ["apixaban"],
    tldr: "Among children with obesity, fewer had blood clots with apixaban during the first phase of chemotherapy. Bleeding estimates were uncertain.",
    summary: "PREVAPIX-ALL compared apixaban with no preventive anticoagulation during induction for acute lymphoblastic leukaemia or lymphoblastic lymphoma. All children had a central line and received asparaginase. Imaging could detect clots that caused no symptoms.",
    findings: [
      "Among children with obesity, the clotting outcome occurred in 1 of 42 with apixaban and 10 of 40 with usual care. Major bleeding affected 1 and 2 children, respectively.",
      "Without obesity, the risk ratio for clotting was 0.85 (95% confidence interval 0.53 to 1.37). The treatment by obesity interaction had P = 0.03.",
    ],
    whatItMeans: "The possible benefit in children with obesity needs confirmation. The overall trial left a benefit uncertain.",
    caveats: [
      "The plan identified obesity in advance. The methods describe the comparisons within that group as post hoc with nominal tests. Randomisation did not account for obesity.",
      "Children without symptoms or evaluable imaging counted as having no clot. The two weight groups do not cover the entire trial. The analysis excluded children under two.",
      "Table 3 identifies the combined bleeding outcome that the text calls secondary efficacy. Table 4 gives unusual P values for bleeding. The pooled estimates should be read with caution.",
    ],
  },
  {
    ...publication("40590325", "PMC12226315", "10.3802/jgo.2025.36.e110", "keynote-826", "NCT03635567"),
    id: "paper-keynote-826-east-asia", name: "Pembrolizumab for advanced cervical cancer in East Asia in the final KEYNOTE-826 analysis",
    authors: "Kim YM, Nishio S, et al.", journal: "Journal of Gynecologic Oncology", studyRole: "secondary-analysis",
    participants: 97, cancers: ["cervical", "recurrent-metastatic-cervical-cancer"], drugs: ["pembrolizumab", "paclitaxel", "cisplatin", "carboplatin", "bevacizumab"],
    analysisTiming: { dataCutoff: "2022-10-03", medianFollowUpMonths: 39.8 },
    tldr: "Participants in East Asia who received pembrolizumab with chemotherapy lived longer without their cancer getting worse in this exploratory analysis.",
    summary: "This analysis covered Japan, the Republic of Korea and Taiwan. Participants received pembrolizumab or placebo with platinum and paclitaxel, with optional bevacizumab. The researchers also looked separately at the participants whose tumours had a PD-L1 combined positive score of at least one.",
    findings: [
      "Median progression-free survival was 18.0 months with pembrolizumab and 10.4 months with placebo. The hazard ratio for death was 0.53 (95% confidence interval 0.28 to 0.99).",
      "Side effects led 51% and 33%, respectively, to stop at least one study treatment.",
    ],
    whatItMeans: "These estimates describe the East Asian participants in the global trial. They cannot establish whether the benefit varies by region.",
    caveats: ["The trial reserved no statistical error allowance for these exploratory comparisons. The PD-L1 subgroup overlaps the regional group. The paper counts follow-up from randomisation but does not explicitly define the starting points for progression-free or overall survival. The supplementary exposure spreadsheet could not be verified."],
  },
];

function trial(i: number) {
  const paper = papersPool520[i];
  const { id: nct, url } = paper.registrations![0];
  return {
    id: paper.trials![0], nct, kind: "trial" as const, phase: "3" as const, asOf,
    keyPapers: [paper.id], cancers: paper.cancers, drugs: paper.drugs,
    links: [{ label: "ClinicalTrials.gov", url: url! }, paper.links![0]],
  };
}

export const trialsPool520: TrialInput[] = [
  {
    ...trial(0), name: "TCX versus TAC after breast cancer surgery", sponsor: "Peking Union Medical College Hospital", enrolled: 204,
    setting: "High-risk HER2-negative early breast cancer after surgery", yearReported: 2025,
    allocation: { method: "randomized", ratio: "2:1", masking: "open-label", stratifiedBy: ["Tumour size", "Lymph node status"], country: "China" },
    sampleSize: { target: 582, powerPercent: 80, alpha: 0.05, sidedness: "two-sided" },
    arms: [{ name: "TAC", role: "active-comparator", n: 136, description: "Docetaxel, doxorubicin or epirubicin, and cyclophosphamide" }, { name: "TCX", role: "experimental", n: 68, description: "Docetaxel, cyclophosphamide and capecitabine" }],
    tldr: "The capecitabine group had higher overall survival. The difference in disease-free survival remained uncertain.",
    summary: "This trial tested replacing an anthracycline with capecitabine in six cycles of treatment after surgery. Slow recruitment meant the study closed well short of its target.",
    result: "Ten-year overall survival was 91.0% with TCX and 77.2% with TAC.",
  },
  {
    ...trial(1), name: "Adjuvant liposomal doxorubicin and heart safety in early breast cancer", sponsor: "Fudan University", enrolled: 272,
    setting: "High-risk early breast cancer after surgery", yearReported: 2025,
    allocation: { method: "randomized", masking: "open-label", sites: 14, country: "China" },
    arms: [{ name: "Pegylated liposomal doxorubicin", role: "experimental", n: 136 }, { name: "Doxorubicin", role: "active-comparator", n: 136 }],
    tldr: "The study found few heart problems with either form of doxorubicin.",
    summary: "Women received cyclophosphamide with either formulation of doxorubicin, then a taxane. The primary analysis assessed heart function and heart failure among those who started treatment.",
    result: "Table 2 reports three cases of heart toxicity, all on conventional doxorubicin. The discussion gives conflicting rates.",
  },
  {
    ...trial(2), name: "PREVAPIX-ALL", sponsor: "Bristol-Myers Squibb", enrolled: 512,
    setting: "Clot prevention during asparaginase induction for childhood acute lymphoblastic leukaemia or lymphoblastic lymphoma",
    allocation: { method: "randomized", masking: "open-label" },
    arms: [{ name: "Apixaban", role: "experimental", n: 256 }, { name: "No anticoagulation", role: "no-intervention", n: 256 }],
    tldr: "The trial left uncertainty about whether apixaban prevents blood clots across the whole group of children.",
    summary: "The trial compared preventive apixaban with usual care during induction chemotherapy. Researchers looked for clots on scans as well as investigating symptoms and monitored major bleeding.",
    result: "The composite clot outcome occurred in 31 of 256 children on apixaban and 45 of 256 on usual care.",
  },
];
