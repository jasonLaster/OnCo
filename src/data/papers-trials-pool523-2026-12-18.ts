import type { PaperInput, TrialInput } from "@/lib/schema";

const asOf = "2026-12-18";
const registry = (id: string) => ({ label: id, url: `https://clinicaltrials.gov/study/${id}` });
const registration = (id: string) => ({ registry: "ClinicalTrials.gov", id, url: registry(id).url });
const reading = (pmcid: string) => ({
  version: "published" as const, source: "PubMed Central", pmcid, accessed: asOf,
  url: `https://pmc.ncbi.nlm.nih.gov/articles/${pmcid}/`,
});
const asap = { label: "ASAP long-term follow-up in Blood", url: "https://doi.org/10.1182/blood.2025028730" };
const tiffany = { label: "TIFFANY final progression analysis in JAMA Oncology", url: "https://doi.org/10.1001/jamaoncol.2025.2092" };

export const trialsPool523: TrialInput[] = [
  {
    kind: "trial", id: "asap-aml", name: "ASAP", aka: ["ETAL3-ASAP"], asOf, phase: "3", status: "completed",
    nct: "NCT02461537", design: "non-inferiority", enrolled: 281,
    setting: "Acute myeloid leukaemia with a poor response to induction or a first untreated relapse, with a donor available",
    tldr: "ASAP asked whether people could go straight to a donor stem cell transplant instead of having intensive chemotherapy to bring the leukaemia into remission first.",
    summary: "The immediate transplant group could receive low intensity treatment while waiting for a donor transplant. The other group received high dose cytarabine and mitoxantrone before transplant. The primary outcome was complete remission on day 56 after transplant.",
    result: "The original comparison did not establish non-inferiority. Long-term follow-up found similar survival in the two groups.",
    allocation: { method: "randomized", ratio: "1:1", masking: "open-label", stratifiedBy: ["Disease status", "Age", "Disease risk"] },
    arms: [
      { name: "DisC", n: 140, role: "experimental", kind: "strategy", description: "Disease control followed by immediate transplant with sequential conditioning" },
      { name: "RIST", n: 141, role: "active-comparator", kind: "strategy", description: "Remission induction before transplant", regimen: [{ agent: "Cytarabine", drugId: "cytarabine" }, { agent: "Mitoxantrone", drugId: "mitoxantrone" }] },
    ],
    cancers: ["aml"], drugs: ["cytarabine", "mitoxantrone"], keyPapers: ["paper-asap-aml-survival"], links: [registry("NCT02461537"), asap],
  },
  {
    kind: "trial", id: "tiffany", name: "TIFFANY", asOf, phase: "3", status: "positive",
    nct: "NCT05433480", enrolled: 274, yearReported: 2025,
    setting: "Hormone receptor positive, HER2-negative locally advanced or metastatic breast cancer that progressed after endocrine therapy",
    tldr: "TIFFANY tested whether adding tibremciclib to fulvestrant could delay the growth of advanced breast cancer after hormone treatment stopped working.",
    summary: "The trial enrolled women in China who had never received a CDK4/6 inhibitor. Investigators tracked how long women lived without the cancer getting worse. An independent committee also assessed scans.",
    result: "Adding tibremciclib prolonged progression-free survival. Overall survival was still uncertain.",
    allocation: { method: "randomized", ratio: "2:1", masking: "double-blind", sites: 69, country: "China", stratifiedBy: ["Endocrine resistance", "Visceral metastasis status"] },
    arms: [
      { name: "Tibremciclib plus fulvestrant", role: "experimental", n: 184, regimen: [{ agent: "Tibremciclib", dose: "400 mg", schedule: "Once daily" }, { agent: "Fulvestrant", drugId: "fulvestrant", dose: "500 mg" }] },
      { name: "Placebo plus fulvestrant", role: "placebo-comparator", n: 90, regimen: [{ agent: "Placebo" }, { agent: "Fulvestrant", drugId: "fulvestrant", dose: "500 mg" }] },
    ],
    outcomes: [{ endpoint: "Investigator-assessed progression-free survival", primary: true, unit: "months", arms: [{ name: "Tibremciclib plus fulvestrant", value: 16.5 }, { name: "Placebo plus fulvestrant", value: 5.6 }], hr: 0.37, ci: [0.27, 0.52], p: "<0.001", source: tiffany.url }],
    cancers: ["breast-hr-positive"], drugs: ["fulvestrant"], keyPapers: ["paper-tiffany-fulvestrant"], links: [registry("NCT05433480"), tiffany],
  },
];

export const papersPool523: PaperInput[] = [
  {
    kind: "paper", id: "paper-asap-aml-survival", asOf, name: "ASAP long-term survival after two strategies for donor transplant in acute myeloid leukaemia",
    authors: "Stelljes M, Middeke JM, Bug G, et al.", journal: "Blood", year: 2025, pmid: "40737595", doi: "10.1182/blood.2025028730",
    reading: reading("PMC12824691"), paperType: "rct", studyRole: "updated-analysis", participants: 281,
    trials: ["asap-aml"], cancers: ["aml"], drugs: ["cytarabine", "mitoxantrone"], links: [asap, registry("NCT02461537")],
    registrations: [{ ...registration("NCT02461537"), relation: "primary-study", statedIn: "multiple" }],
    analysisTiming: { dataCutoff: "2024-07-12", medianFollowUpMonths: 61, method: "reverse-kaplan-meier", spread: { type: "iqr", lower: 44, upper: 76 } },
    tldr: "About half the people in each group were alive five years after joining the trial. Everyone had a donor available and had leukaemia that responded poorly to initial treatment or had returned for the first time.",
    summary: "Survival from randomisation was a planned secondary outcome. The investigators also revisited genetic risk using updated criteria and studied outcomes among people who reached transplant.",
    findings: ["Estimated five-year survival was 46% with disease control and prompt transplant and 48% with intensive chemotherapy before transplant.", "Of those assigned to the two strategies, 137 of 140 and 132 of 141 respectively received a transplant."],
    whatItMeans: "The follow-up found no clear survival advantage to giving intensive salvage chemotherapy first. The primary analysis could not rule out a clinically important loss in remission success with prompt transplant.",
    caveats: ["The abstract reports P = .82 for five-year survival. The Results give P = .51 for the log-rank comparison of survival curves.", "Genetic subgroup analyses were exploratory and had no adjustment for multiple testing. The text singles out NPM1, although Table 3 also shows a difference in the favourable risk group."],
  },
  {
    kind: "paper", id: "paper-resonate-2-final", asOf, name: "RESONATE-2 final follow-up of first-line ibrutinib in chronic lymphocytic leukaemia and small lymphocytic lymphoma",
    authors: "Burger JA, Barr PM, Robak T, et al.", journal: "Blood", year: 2025, pmid: "40737596", doi: "10.1182/blood.2024028205",
    reading: reading("PMC12824676"), paperType: "rct", studyRole: "updated-analysis", participants: 269,
    trials: ["resonate-2"], cancers: ["cll", "cll-treatment-naive"], drugs: ["ibrutinib", "chlorambucil"],
    links: [{ label: "Final RESONATE-2 analysis in Blood", url: "https://doi.org/10.1182/blood.2024028205" }, registry("NCT01722487"), registry("NCT01724346")],
    registrations: [{ ...registration("NCT01722487"), relation: "primary-study", statedIn: "abstract" }, { ...registration("NCT01724346"), statedIn: "abstract", note: "Open-label extension" }],
    tldr: "Older people who took ibrutinib as their first treatment lived longer without their cancer getting worse than those who took chlorambucil.",
    summary: "The trial enrolled people aged 65 or older without deletion of chromosome 17p. Investigators assessed long-term responses. After progression, people assigned to chlorambucil could switch to ibrutinib.",
    findings: ["Median progression-free survival was 8.9 years with ibrutinib and 1.3 years with chlorambucil.", "Estimated nine-year survival was 68% in the ibrutinib arm.", "Of 135 people who started ibrutinib, 44 stopped because of adverse events."],
    whatItMeans: "The final report shows how long disease control lasted and how often side effects led people to stop ibrutinib.",
    caveats: ["After the protocol changed, only the ibrutinib group continued overall survival follow-up. A nine-year survival comparison is unavailable.", "The report gives a starting point for survival after crossover but does not define the starting point for the first-line survival estimates.", "The abstract uses all 136 assigned patients for dose reductions. Table 1 counts 135 who started treatment."],
  },
  {
    kind: "paper", id: "paper-tiffany-fulvestrant", asOf, name: "TIFFANY final progression analysis of tibremciclib with fulvestrant after endocrine therapy for advanced breast cancer",
    authors: "Tao Z, Zhang J, Zheng Q, et al.", journal: "JAMA Oncology", year: 2025, pmid: "40742733", doi: "10.1001/jamaoncol.2025.2092",
    reading: reading("PMC12314770"), paperType: "rct", studyRole: "primary-report", participants: 274,
    trials: ["tiffany"], cancers: ["breast-hr-positive"], drugs: ["fulvestrant"], links: [tiffany, registry("NCT05433480")],
    registrations: [{ ...registration("NCT05433480"), relation: "primary-study", statedIn: "multiple" }],
    analysisTiming: { dataCutoff: "2024-03-31", medianFollowUpMonths: 12.9, population: "Both arms" },
    tldr: "Women who took tibremciclib with fulvestrant lived longer without breast cancer worsening than those who took placebo with fulvestrant. Severe side effects were more common with tibremciclib.",
    summary: "This was the final planned analysis of progression-free survival in women with hormone receptor positive, HER2-negative advanced breast cancer after endocrine therapy. Investigators assessed the primary outcome. An independent committee reviewed scans separately.",
    findings: ["Median progression-free survival was 16.5 months with tibremciclib and 5.6 months with placebo, both with fulvestrant.", "Grade 3 or higher adverse events occurred in 93 of 184 women and 19 of 90 women respectively."],
    whatItMeans: "The trial shows a delay in progression. With 54 deaths at the cutoff, the effect on length of life remains uncertain.",
    caveats: ["All participants were in China and none had previously received a CDK4/6 inhibitor.", "Subgroup estimates in the supplementary figure could not be verified from the text layer."],
  },
];
