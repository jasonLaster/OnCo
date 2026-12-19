import type { PaperInput, TrialInput } from "@/lib/schema";
import type { Spike } from "./index";

// PubMed identities, DOIs, registry numbers and abstracts checked 2026-12-11 against Europe PMC, PubMed and
// ClinicalTrials.gov. The pivotal reports of VIALE-A, AGILE, RATIFY, QuANTUM-First, CPX-351 Study 301, QUAZAR AML-001 and
// ADMIRAL are already in the corpus; this file adds their later data cuts, VIALE-C, AUGMENT-101's two cohort reports and
// PARADIGM, and supplies the PubMed ids the corpus lacked for three of the pivotal reports. Every number below is one the
// abstract prints; the full texts were not read.
function paper({ nct, ...p }: Omit<PaperInput, "kind" | "asOf" | "links"> & {
  pmid: string; doi: string; nct: string;
}): PaperInput {
  return {
    ...p, kind: "paper", asOf: "2026-12-11", tags: ["reasoning-pilot"],
    links: [
      { label: p.journal, url: `https://doi.org/${p.doi}` },
      { label: "PubMed", url: `https://pubmed.ncbi.nlm.nih.gov/${p.pmid}/` },
      { label: `ClinicalTrials.gov ${nct}`, url: `https://clinicaltrials.gov/study/${nct}` },
    ],
  };
}

const papers: PaperInput[] = [
  paper({
    id: "paper-viale-a-venetoclax-azacitidine-ajh-2024", name: "Long-term follow-up of VIALE-A: venetoclax and azacitidine in chemotherapy-ineligible untreated acute myeloid leukemia",
    pmid: "38343151", doi: "10.1002/ajh.27246", journal: "Am J Hematol", year: 2024,
    authors: "Pratz KW, Jonas BA, Pullarkat V, et al.", nct: "NCT02993523",
    paperType: "rct", studyRole: "updated-analysis", cancers: ["aml", "aml-older-unfit"], drugs: ["venetoclax", "azacitidine"], trials: ["viale-a"],
    tldr: "With more than three years of follow-up, adding venetoclax to azacitidine still lengthened survival in older or unfit people with newly diagnosed acute myeloid leukaemia.",
    summary: "The final analysis was done when all 360 predefined overall survival events had occurred. At 43.2 months median follow-up, median overall survival was 14.7 months with venetoclax-azacitidine and 9.6 months with placebo-azacitidine (hazard ratio 0.58, 95% CI 0.47 to 0.72), and 24-month survival was 37.5% against 16.9%. The complete remission rate was similar to the interim analysis and no new safety signals were identified.",
    whatItMeans: "The survival benefit seen in the first report held at the final analysis, with the median survival of each arm unchanged.",
    caveats: ["The comparator was azacitidine with placebo, not intensive chemotherapy.", "The abstract does not give subgroup hazard ratios for TP53 or FLT3 mutations."],
  }),
  paper({
    id: "paper-agile-ivosidenib-azacitidine-blood-adv-2025", name: "Long-term results from the AGILE study of azacitidine plus ivosidenib vs placebo in newly diagnosed IDH1-mutated AML",
    pmid: "40706052", doi: "10.1182/bloodadvances.2025016399", journal: "Blood Adv", year: 2025,
    authors: "Montesinos P, Marchione DM, Recher C, et al.", nct: "NCT03173248",
    paperType: "rct", studyRole: "updated-analysis", cancers: ["aml", "aml-idh"], drugs: ["ivosidenib", "azacitidine"], trials: ["agile"],
    tldr: "After more than two years of follow-up, people with IDH1-mutated leukaemia who took ivosidenib with azacitidine were still living much longer than those given placebo with azacitidine.",
    summary: "This post hoc analysis reports long-term follow-up after a median of 28.6 months in 148 randomised patients, 73 given ivosidenib-azacitidine and 75 given placebo-azacitidine. Median overall survival was 29.3 months with ivosidenib and 7.9 months with placebo (hazard ratio 0.42, 95% CI 0.27 to 0.65). Conversion to transfusion independence was 53.8% against 17.1%.",
    whatItMeans: "The survival difference seen in the primary report persisted with longer follow-up, in a trial of fewer than 150 patients.",
    caveats: ["The analysis was post hoc.", "The comparator was placebo with azacitidine, not venetoclax with azacitidine."],
  }),
  paper({
    id: "paper-viale-c-venetoclax-ldac-blood-2020", name: "Venetoclax plus LDAC for newly diagnosed AML ineligible for intensive chemotherapy: a phase 3 randomized placebo-controlled trial",
    pmid: "32219442", doi: "10.1182/blood.2020004856", journal: "Blood", year: 2020,
    authors: "Wei AH, Montesinos P, Ivanov V, et al.", nct: "NCT03069352",
    paperType: "rct", studyRole: "primary-report", cancers: ["aml", "aml-older-unfit"], drugs: ["venetoclax", "cytarabine"], trials: ["viale-c"],
    tldr: "Adding venetoclax to low-dose cytarabine did not significantly lengthen survival in the planned analysis, though more people reached remission and a later, unplanned analysis favoured it.",
    summary: "VIALE-C randomised 211 adults 2:1 to venetoclax (143) or placebo (68) with low-dose cytarabine. The planned primary analysis showed a hazard ratio for death of 0.75 (95% CI 0.52 to 1.07; P = .11), not statistically significant, with median survival of 7.2 against 4.1 months. An unplanned analysis with 6 more months of follow-up reported a hazard ratio of 0.70 (95% CI 0.50 to 0.98; P = .04). Complete remission plus remission with incomplete blood count recovery was 48% against 13%.",
    whatItMeans: "The trial did not meet its primary survival endpoint; the significant survival result comes from an analysis the authors call unplanned.",
    caveats: ["The primary overall survival analysis was not statistically significant.", "The later significant analysis was unplanned.", "Thirty-eight per cent of patients had secondary disease and 20% had received a hypomethylating agent before."],
  }),
  paper({
    id: "paper-viale-c-venetoclax-ldac-blood-cancer-j-2021", name: "6-month follow-up of VIALE-C demonstrates improved and durable efficacy in patients with untreated AML ineligible for intensive chemotherapy",
    pmid: "34599139", doi: "10.1038/s41408-021-00555-8", journal: "Blood Cancer J", year: 2021,
    authors: "Wei AH, Panayiotidis P, Montesinos P, et al.", nct: "NCT03069352",
    paperType: "rct", studyRole: "updated-analysis", cancers: ["aml", "aml-older-unfit"], drugs: ["venetoclax", "cytarabine"], trials: ["viale-c"],
    tldr: "With six more months of follow-up, survival with venetoclax and low-dose cytarabine was longer than with placebo and low-dose cytarabine, after a first analysis that had missed its survival target.",
    summary: "At the primary analysis the study did not meet its primary endpoint of a statistically significant improvement in overall survival, and about 60% of patients had been on study for 6 months or less. With an additional 6 months of follow-up (median 17.5 months), median overall survival was 8.4 against 4.1 months (hazard ratio 0.70, 95% CI 0.50 to 0.99; P = 0.040). Median event-free survival was 4.9 against 2.1 months (hazard ratio 0.61).",
    whatItMeans: "The abstract itself states that the primary analysis was not significant; this report extends follow-up and does not replace that finding.",
    caveats: ["The 2020 report prints the upper limit of the survival interval as 0.98; this report prints 0.99."],
  }),
  paper({
    id: "paper-cpx-351-study-301-lancet-haematol-2021", name: "CPX-351 versus 7+3 cytarabine and daunorubicin chemotherapy in older adults with newly diagnosed high-risk or secondary acute myeloid leukaemia: 5-year results of a randomised, open-label, multicentre, phase 3 trial",
    pmid: "34171279", doi: "10.1016/s2352-3026(21)00134-4", journal: "Lancet Haematol", year: 2021,
    authors: "Lancet JE, Uy GL, Newell LF, et al.", nct: "NCT01696084",
    paperType: "rct", studyRole: "updated-analysis", cancers: ["aml", "aml-secondary"], drugs: ["cpx-351", "cytarabine", "daunorubicin"], trials: ["cpx-351-301"],
    tldr: "Five years on, people aged 60 to 75 with high-risk or secondary leukaemia who had CPX-351 still lived longer than those given standard 7+3 chemotherapy.",
    summary: "At a median follow-up of about 60 months, median overall survival was 9.33 months with CPX-351 and 5.95 months with 7+3 (hazard ratio 0.70, 95% CI 0.55 to 0.91). Five-year overall survival was 18% (95% CI 12 to 25) with CPX-351 and 8% (4 to 13) with 7+3. Progressive leukaemia was the most common cause of death in both groups.",
    whatItMeans: "The survival difference in the primary report was maintained at the prospectively planned final analysis, and no further adverse events were collected after the primary report except deaths.",
    caveats: ["The trial was open label.", "It enrolled patients aged 60 to 75 only."],
  }),
  paper({
    id: "paper-augment-101-revumenib-kmt2a-jco-2025", name: "Menin inhibition with revumenib for KMT2A-rearranged relapsed or refractory acute leukemia (AUGMENT-101)",
    pmid: "39121437", doi: "10.1200/jco.24.00826", journal: "J Clin Oncol", year: 2025,
    authors: "Issa GC, Aldoss I, Thirman MJ, et al.", nct: "NCT04065399",
    paperType: "nonrandomized-trial", studyRole: "primary-report", cancers: ["aml", "aml-npm1-kmt2a"], drugs: ["revumenib"], trials: ["augment-101"],
    tldr: "In a single-arm study of people whose KMT2A-rearranged leukaemia had come back or not responded, about one in five reached a remission with revumenib, and more than three in five had some response.",
    summary: "The phase 2 portion treated 94 patients with relapsed or refractory KMT2A-rearranged acute leukaemia; efficacy was assessed in 57 with centrally confirmed rearrangement. The complete remission or complete remission with partial haematologic recovery rate was 22.8% (95% CI 12.7 to 35.8), above the null hypothesis of 10%. Overall response was 63.2%. Grade 3 or higher adverse events included febrile neutropenia (37.2%), differentiation syndrome (16.0%) and QTc prolongation (13.8%).",
    whatItMeans: "The study had no comparison group, so it shows what happened to people given revumenib and not what they would have gained over another treatment.",
    caveats: ["Single-arm study with a prespecified interim analysis.", "Enrolment included children as young as 30 days and acute leukaemias other than AML."],
  }),
  paper({
    id: "paper-augment-101-revumenib-npm1-blood-2025", name: "Menin inhibition with revumenib for NPM1-mutated relapsed or refractory acute myeloid leukemia: the AUGMENT-101 study",
    pmid: "40332046", doi: "10.1182/blood.2025028357", journal: "Blood", year: 2025,
    authors: "Arellano ML, Thirman MJ, DiPersio JF, et al.", nct: "NCT04065399",
    paperType: "nonrandomized-trial", studyRole: "primary-report", cancers: ["aml", "aml-npm1-kmt2a"], drugs: ["revumenib"], trials: ["augment-101"],
    tldr: "In a single-arm study of older, heavily treated people with NPM1-mutated leukaemia, about one in four reached remission with revumenib, and the remissions were short.",
    summary: "By 18 September 2024, 84 patients had received at least one dose; the protocol-defined efficacy population was 64 adults, 75.0% of whom had previously received venetoclax. The CR + CRh rate was 23.4% (1-sided P = .0014) and the overall response rate 46.9%. Median duration of CR + CRh was 4.7 months. Treatment-related adverse events led to discontinuation in 4 patients (4.8%).",
    whatItMeans: "Remissions enabled stem-cell transplantation in some responders, but the study had no comparison group and the median remission was short.",
    caveats: ["Single-arm study.", "Among the 84 patients who received revumenib, 16 developed differentiation syndrome and 36 had a prolonged QTcF interval on an electrocardiogram. These counts include events of any grade, regardless of whether the drug was judged to be the cause."],
  }),
  paper({
    id: "paper-paradigm-azacitidine-venetoclax-nejm-2026", name: "Azacitidine-venetoclax or induction chemotherapy for acute myeloid leukemia (PARADIGM)",
    pmid: "42685316", doi: "10.1056/nejmoa2602804", journal: "N Engl J Med", year: 2026,
    authors: "Fathi AT, Perl AE, Fell GG, et al.", nct: "NCT04801797",
    paperType: "rct", studyRole: "primary-report", cancers: ["aml"], drugs: ["venetoclax", "azacitidine"], trials: ["paradigm-aml"],
    tldr: "In adults fit enough for intensive chemotherapy, azacitidine with venetoclax kept leukaemia from returning or progressing longer than standard induction chemotherapy, in a randomised phase 2 trial.",
    summary: "This multicentre phase 2 trial randomised 172 previously untreated adults eligible for induction chemotherapy, 86 to each group; patients with core binding factor fusions, FLT3 mutations, or NPM1 mutations (unless 60 or older) were excluded, and 72% had adverse-risk disease. At a median follow-up of 21.9 months, median event-free survival was 14.5 months with azacitidine-venetoclax and 6.2 months with induction chemotherapy (hazard ratio 0.57, 95% CI 0.39 to 0.84; P = 0.002). Grade 3 or higher infection occurred in 28% and 41%, and grade 3 or higher haemorrhage in 2% and 12%.",
    whatItMeans: "For fit adults without FLT3 or CBF disease, a lower-intensity regimen gave longer event-free survival in a phase 2 trial; the abstract reports no overall survival result.",
    caveats: ["Phase 2 trial with 172 patients.", "Event-free survival was the primary endpoint and the abstract gives no overall survival result.", "FLT3-mutated and core binding factor disease were excluded."],
  }),
];

const trial = (x: Omit<TrialInput, "kind" | "asOf">): TrialInput => ({ kind: "trial", asOf: "2026-12-11", ...x });

const trials: TrialInput[] = [
  trial({
    id: "viale-c", name: "VIALE-C", nct: "NCT03069352", phase: "3", status: "mixed", yearReported: 2020, sponsor: "AbbVie", enrolled: 211,
    setting: "Newly diagnosed AML ineligible for intensive chemotherapy: venetoclax or placebo with low-dose cytarabine",
    tldr: "Adding venetoclax to low-dose cytarabine did not significantly lengthen survival at the planned analysis, but remission was more common and a later, unplanned analysis favoured it.",
    summary: "VIALE-C randomised 211 adults 2:1 to venetoclax or placebo with low-dose cytarabine. The planned primary analysis gave a hazard ratio for death of 0.75 (95% CI 0.52 to 1.07; P = .11), not statistically significant; an unplanned analysis with 6 more months of follow-up gave 0.70 (95% CI 0.50 to 0.98; P = .04).",
    result: "Planned analysis: hazard ratio for death 0.75 (95% CI 0.52 to 1.07), median overall survival 7.2 versus 4.1 months; unplanned analysis with 6 more months of follow-up: hazard ratio 0.70.",
    drugs: ["venetoclax", "cytarabine"], cancers: ["aml", "aml-older-unfit"], technologies: ["bcl2-inhibitors"],
    keyPapers: ["paper-viale-c-venetoclax-ldac-blood-2020", "paper-viale-c-venetoclax-ldac-blood-cancer-j-2021"],
    links: [{ label: "ClinicalTrials.gov NCT03069352", url: "https://clinicaltrials.gov/study/NCT03069352" }, { label: "Blood 2020", url: "https://doi.org/10.1182/blood.2020004856" }],
  }),
  trial({
    id: "paradigm-aml", name: "PARADIGM (azacitidine-venetoclax in AML)", nct: "NCT04801797", phase: "2", status: "positive", yearReported: 2026, sponsor: "Massachusetts General Hospital", enrolled: 172,
    setting: "Newly diagnosed acute myeloid leukaemia (AML) in adults eligible for induction chemotherapy, without core binding factor fusions or FLT3 mutations: azacitidine with venetoclax versus induction chemotherapy",
    tldr: "In fit adults, azacitidine with venetoclax gave longer event-free survival than induction chemotherapy in a randomised phase 2 trial.",
    summary: "PARADIGM randomised 172 previously untreated adults eligible for induction chemotherapy to azacitidine-venetoclax or induction chemotherapy. Median event-free survival was 14.5 against 6.2 months (hazard ratio 0.57, 95% CI 0.39 to 0.84).",
    result: "Event-free survival hazard ratio 0.57 (95% CI 0.39 to 0.84); median 14.5 versus 6.2 months.",
    drugs: ["venetoclax", "azacitidine"], cancers: ["aml"], technologies: ["bcl2-inhibitors"],
    keyPapers: ["paper-paradigm-azacitidine-venetoclax-nejm-2026"],
    links: [{ label: "ClinicalTrials.gov NCT04801797", url: "https://clinicaltrials.gov/study/NCT04801797" }, { label: "NEJM report", url: "https://doi.org/10.1056/nejmoa2602804" }],
  }),
];

const spike: Spike = {
  cancerId: "aml",
  entities: [...trials, ...papers],
  patch: { keyPapers: papers.map(p => p.id) },
  supplements: [
    { id: "nct04778397", keyPapers: ["paper-enhance-2-blood-2025"] },
    // Pivotal reports the corpus holds without a PubMed id.
    { id: "paper-viale-a-venetoclax-azacitidine-nejm-2020", pmid: "32786187" },
    { id: "paper-admiral-gilteritinib-flt3-nejm-2019", pmid: "31665578" },
    { id: "paper-agile-ivosidenib-azacitidine-nejm-2022", pmid: "35443108" },
    { id: "viale-a", keyPapers: ["paper-viale-a-venetoclax-azacitidine-ajh-2024"] },
    { id: "agile", keyPapers: ["paper-agile-ivosidenib-azacitidine-blood-adv-2025"] },
    { id: "cpx-351-301", keyPapers: ["paper-cpx-351-study-301-lancet-haematol-2021"] },
    { id: "augment-101", keyPapers: ["paper-augment-101-revumenib-kmt2a-jco-2025", "paper-augment-101-revumenib-npm1-blood-2025"] },
  ],
};
export default spike;
