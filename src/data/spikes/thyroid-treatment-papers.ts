import type { PaperInput } from "@/lib/schema";
import type { Spike } from "./index";

// PubMed identities, authors and abstracts read on 11 December 2026. Every paper here is new to the corpus, and each
// is reachable from its trial through the supplements below.
function paper(p: Omit<PaperInput, "kind" | "asOf" | "paperType" | "links"> & { doi: string; pmid: string }): PaperInput {
  return {
    ...p, paperType: "rct", kind: "paper", asOf: "2026-12-11",
    links: [{ label: p.journal, url: `https://doi.org/${p.doi}` }, { label: "PubMed", url: `https://pubmed.ncbi.nlm.nih.gov/${p.pmid}/` }],
  };
}

const dtc = ["thyroid"];
const mtc = ["medullary-thyroid-cancer"];

const spike: Spike = {
  cancerId: "thyroid",
  patch: {},
  entities: [
    paper({
      id: "paper-estimabl2-five-year-lancet-diabetes-endocrinol-2025",
      name: "Thyroidectomy without radioiodine in patients with low-risk thyroid cancer: 5 years of follow-up of the prospective randomised ESTIMABL2 trial",
      authors: "Leboulleux S, Bournaud C, Chougnet CN, et al.", journal: "Lancet Diabetes Endocrinol", year: 2025,
      doi: "10.1016/S2213-8587(24)00276-6", pmid: "39586309", participants: 776, studyRole: "updated-analysis", cancers: dtc,
      trials: ["estimabl2"],
      tldr: "Five years on, people with low-risk thyroid cancer who skipped radioactive iodine after total thyroidectomy did about as well as those who had it.",
      summary: "ESTIMABL2 randomised patients with low-risk differentiated thyroid cancer (pT1am or pT1b with no known involved nodes) after total thyroidectomy to no radioactive iodine or to 1.1 GBq after thyrotropin alfa. Of 776 enrolled, 698 could be evaluated at five years. 93.2% of the no-radioiodine group and 94.8% of the radioiodine group had no event, a difference that met the non-inferiority margin.",
      findings: ["The difference was -1.6% with a 90% confidence interval of -4.5 to 1.4.", "Events were structural or functional abnormalities in 11 patients and biological abnormalities in 31."],
      whatItMeans: "The result at three years held at five, supporting follow-up without routine ablation in this group.",
      caveats: ["It does not cover lobectomy or larger tumours.", "Events included blood test and ultrasound findings as well as structural disease."],
    }),
    paper({
      id: "paper-hilo-nejm-2012",
      name: "Ablation with low-dose radioiodine and thyrotropin alfa in thyroid cancer",
      authors: "Mallick U, Harmer C, Yap B, et al.", journal: "N Engl J Med", year: 2012,
      doi: "10.1056/NEJMoa1109589", pmid: "22551128", participants: 438, studyRole: "primary-report", cancers: dtc,
      trials: ["hilo"],
      tldr: "A low activity of radioactive iodine cleared leftover thyroid tissue about as often as a high activity, with fewer side effects.",
      summary: "HiLo randomised 438 patients with differentiated thyroid cancer, stages T1 to T3 without distant spread, to 1.1 or 3.7 GBq of radioactive iodine, prepared with thyrotropin alfa or by stopping thyroid hormone. Ablation succeeded in 85.0% with low activity and 88.9% with high activity.",
      findings: ["Adverse events occurred in 21% with low activity and 33% with high activity.", "Hospital stays of three days or more were more common with high activity."],
      whatItMeans: "When ablation is wanted for this group, the lower activity is the reasonable choice.",
      caveats: ["The primary outcome was ablation success at six to nine months, not recurrence or survival."],
    }),
    paper({
      id: "paper-hilo-long-term-lancet-diabetes-endocrinol-2019",
      name: "Recurrence after low-dose radioiodine ablation and recombinant human thyroid-stimulating hormone for differentiated thyroid cancer (HiLo): long-term results of an open-label, non-inferiority randomised controlled trial",
      authors: "Dehbi HM, Mallick U, Wadsley J, et al.", journal: "Lancet Diabetes Endocrinol", year: 2019,
      doi: "10.1016/S2213-8587(18)30306-1", pmid: "30501974", participants: 434, studyRole: "updated-analysis", cancers: dtc,
      trials: ["hilo"],
      tldr: "After more than six years, recurrence was no higher with the low activity of radioactive iodine than with the high one.",
      summary: "Median follow-up was 6.5 years in 434 HiLo patients. Confirmed recurrences occurred in 11 given 1.1 GBq and 10 given 3.7 GBq. Recurrence was also similar after preparation with thyrotropin alfa or thyroid hormone withdrawal.",
      findings: ["Cumulative recurrence at five years was 2.1% with low activity and 2.7% with high activity.", "The hazard ratio was 1.10 with a 95% confidence interval of 0.47 to 2.59."],
      whatItMeans: "It adds longer follow-up to the case for the lower activity.",
      caveats: ["Recurrences were few, so the confidence interval is wide.", "Adverse events were not collected during follow-up."],
    }),
    paper({
      id: "paper-ion-lancet-2025",
      name: "Thyroidectomy with or without postoperative radioiodine for patients with low-risk differentiated thyroid cancer in the UK (IoN): a randomised, multicentre, non-inferiority trial",
      authors: "Mallick U, Newbold K, Beasley M, et al.", journal: "Lancet", year: 2025,
      doi: "10.1016/S0140-6736(25)00629-4", pmid: "40543520", participants: 504, studyRole: "primary-report", cancers: dtc,
      trials: ["ion-trial"],
      tldr: "Leaving out radioactive iodine after total thyroidectomy did not increase recurrence in low-risk thyroid cancer.",
      summary: "IoN randomised 504 patients with completely removed pT1, pT2 or pT3 differentiated thyroid cancer, with no or only central neck node involvement, to no ablation or 1.1 GBq of radioactive iodine. Five-year recurrence-free survival was 97.9% without ablation and 96.3% with it.",
      findings: ["There were 17 recurrences, eight without ablation and nine with it.", "Recurrence was more frequent with pT3 tumours and with involved central neck nodes."],
      whatItMeans: "The authors conclude that ablation can be avoided for pT1 and pT2 tumours without involved nodes or other adverse features.",
      caveats: ["The authors do not extend the conclusion to pT3 tumours or involved nodes.", "The trial is still in follow-up."],
    }),
    paper({
      id: "paper-cosmic-311-lancet-oncol-2021",
      name: "Cabozantinib for radioiodine-refractory differentiated thyroid cancer (COSMIC-311): a randomised, double-blind, placebo-controlled, phase 3 trial",
      authors: "Brose MS, Robinson B, Sherman SI, et al.", journal: "Lancet Oncol", year: 2021,
      doi: "10.1016/S1470-2045(21)00332-6", pmid: "34237250", participants: 187, studyRole: "primary-report", cancers: dtc,
      trials: ["nct03690388"], drugs: ["cabozantinib"],
      tldr: "After lenvatinib or sorafenib stopped working, cabozantinib delayed progression of radioiodine-refractory thyroid cancer compared with placebo.",
      summary: "COSMIC-311 randomised patients who had progressed after lenvatinib or sorafenib to cabozantinib 60 mg or placebo, with crossover allowed. The interim analysis of 187 patients met its progression-free survival endpoint. The response-rate endpoint in the first 100 patients did not meet its significance level.",
      findings: ["The hazard ratio for progression or death was 0.22 with a 96% confidence interval of 0.13 to 0.36.", "Grade 3 or 4 adverse events occurred in 57% with cabozantinib and 26% with placebo."],
      whatItMeans: "It gave a tested option after the first targeted drug.",
      caveats: ["Follow-up was short at this analysis."],
    }),
    paper({
      id: "paper-cosmic-311-updated-cancer-2022",
      name: "Cabozantinib for previously treated radioiodine-refractory differentiated thyroid cancer: Updated results from the phase 3 COSMIC-311 trial",
      authors: "Brose MS, Robinson BG, Sherman SI, et al.", journal: "Cancer", year: 2022,
      doi: "10.1002/cncr.34493", pmid: "36259380", participants: 258, studyRole: "updated-analysis", cancers: dtc,
      trials: ["nct03690388"], drugs: ["cabozantinib"],
      tldr: "With more patients and longer follow-up, cabozantinib still delayed progression compared with placebo.",
      summary: "At the extended data cut, 258 patients had been randomised. Median progression-free survival was 11.0 months with cabozantinib and 1.9 months with placebo. A later correction changed a footnote of the baseline table and no result.",
      findings: ["The hazard ratio for progression or death was 0.22 with a 96% confidence interval of 0.15 to 0.32.", "Forty placebo patients crossed over to cabozantinib."],
      whatItMeans: "The benefit seen at the interim analysis was maintained.",
      caveats: ["The extended analysis was exploratory."],
    }),
    paper({
      id: "paper-exam-final-os-ann-oncol-2017",
      name: "Overall survival analysis of EXAM, a phase III trial of cabozantinib in patients with radiographically progressive medullary thyroid carcinoma",
      authors: "Schlumberger M, Elisei R, Müller S, et al.", journal: "Ann Oncol", year: 2017,
      doi: "10.1093/annonc/mdx479", pmid: "29045520", participants: 330, studyRole: "updated-analysis", cancers: mtc,
      trials: ["exam"], drugs: ["cabozantinib"],
      tldr: "Cabozantinib delayed progression of medullary thyroid cancer but the final analysis did not show that it lengthened life overall.",
      summary: "Median overall survival was 26.6 months with cabozantinib and 21.1 months with placebo, a difference that was not statistically significant. An exploratory analysis suggested more benefit in tumours with the RET M918T mutation.",
      findings: ["The stratified hazard ratio for death was 0.85 with a 95% confidence interval of 0.64 to 1.12.", "In RET M918T-positive disease the hazard ratio was 0.60, and in disease without that mutation it was 1.12."],
      whatItMeans: "The benefit shown for cabozantinib against placebo rests on time without progression.",
      caveats: ["The mutation analysis was exploratory and not adjusted for multiple comparisons."],
    }),
    paper({
      id: "paper-select-age-subgroup-jco-2017",
      name: "Effect of Age on the Efficacy and Safety of Lenvatinib in Radioiodine-Refractory Differentiated Thyroid Cancer in the Phase III SELECT Trial",
      authors: "Brose MS, Worden FP, Newbold KL, et al.", journal: "J Clin Oncol", year: 2017,
      doi: "10.1200/JCO.2016.71.6472", pmid: "28613956", participants: 392, studyRole: "secondary-analysis", cancers: dtc,
      trials: ["select-lenvatinib"], drugs: ["lenvatinib"],
      tldr: "People over 65 with radioiodine-refractory thyroid cancer lived longer with lenvatinib than with placebo, and also had more serious side effects.",
      summary: "This prespecified analysis of SELECT compared patients aged 65 or younger with those over 65. Progression-free survival improved in both groups. Overall survival improved in the older group.",
      findings: ["In patients over 65 the hazard ratio for death was 0.53 with a 95% confidence interval of 0.31 to 0.91.", "Grade 3 or higher treatment-related adverse events occurred in 89% of older and 67% of younger patients given lenvatinib."],
      whatItMeans: "Age alone is not a reason to withhold lenvatinib, and older patients need closer watching for side effects.",
      caveats: ["It is a subgroup of a trial whose overall survival comparison was not significant."],
    }),
    paper({
      id: "paper-libretto-531-tolerability-thyroid-2025",
      name: "Patient-Reported Tolerability of Selpercatinib Compared to Cabozantinib/Vandetanib: A Secondary Analysis of the LIBRETTO-531 Randomized-Controlled Trial in RET-Mutant Medullary Thyroid Cancer",
      authors: "Elisei R, Wirth LJ, Capdevila J, et al.", journal: "Thyroid", year: 2025,
      doi: "10.1177/10507256251367352", pmid: "40828665", participants: 242, studyRole: "secondary-analysis", cancers: mtc,
      trials: ["libretto-531"], drugs: ["selpercatinib"],
      tldr: "Patients given selpercatinib reported being bothered by side effects far less of the time than those given cabozantinib or vandetanib.",
      summary: "Patients in LIBRETTO-531 rated each week how bothered they were by side effects. Among 242 evaluable patients, the share of time on treatment with a high side-effect burden was 8% with selpercatinib and 24% with the multikinase inhibitors.",
      findings: ["The comparison of time with a high side-effect burden had p below 0.0001.", "Time with severe diarrhoea, fatigue and taste change was also lower with selpercatinib."],
      whatItMeans: "The difference in side effects is one patients notice and report themselves.",
      caveats: ["The trial was open-label, so patients knew which drug they were taking."],
    }),
  ],
  supplements: [
    { id: "estimabl2", keyPapers: ["paper-estimabl2-five-year-lancet-diabetes-endocrinol-2025"] },
    { id: "hilo", keyPapers: ["paper-hilo-nejm-2012", "paper-hilo-long-term-lancet-diabetes-endocrinol-2019"] },
    { id: "ion-trial", keyPapers: ["paper-ion-lancet-2025"] },
    { id: "nct03690388", keyPapers: ["paper-cosmic-311-lancet-oncol-2021", "paper-cosmic-311-updated-cancer-2022"] },
    { id: "exam", keyPapers: ["paper-exam-final-os-ann-oncol-2017"] },
    { id: "select-lenvatinib", keyPapers: ["paper-select-age-subgroup-jco-2017"] },
    { id: "libretto-531", keyPapers: ["paper-libretto-531-tolerability-thyroid-2025"] },
  ],
};

export default spike;
