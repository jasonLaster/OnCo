import type { PaperInput, TrialInput } from "@/lib/schema";

const asOf = "2026-12-20";
function report(pmid: string, pmcid: string, doi: string, trial: string, id: string, studyRole: PaperInput["studyRole"]) {
  const url = `https://pmc.ncbi.nlm.nih.gov/articles/${pmcid}/`;
  return {
    kind: "paper" as const, paperType: "rct" as const, year: 2021, asOf, pmid, doi, studyRole,
    trials: [trial], registrations: [{ registry: "ClinicalTrials.gov", id, relation: "primary-study" as const }],
    reading: { version: "published" as const, source: "PubMed Central", pmcid, url, accessed: asOf },
    links: [{ label: "Full article", url }, { label: "PubMed", url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/` },
      { label: "ClinicalTrials.gov", url: `https://clinicaltrials.gov/study/${id}` }],
  };
}

export const pool665Papers = [
  {
    ...report("33984672", "PMC8134736", "10.1016/j.esmoop.2021.100152", "saul", "NCT02928406", "secondary-analysis"),
    paperType: "nonrandomized-trial", id: "paper-saul-platinum-prognosis-2021",
    name: "SAUL outcomes after platinum chemotherapy for advanced urinary tract cancer",
    authors: "Bamias A, Merseburger AS, Loriot Y, et al.", journal: "ESMO Open",
    cancers: ["urothelial"], drugs: ["atezolizumab"], participants: 969,
    tldr: "Survival after starting atezolizumab varied with patients’ health and how recently they had received chemotherapy.",
    summary: "Researchers studied 969 people with advanced urinary tract cancer who had previously received cisplatin or carboplatin. They grouped patients by risk factors including anaemia, liver metastases and difficulty with everyday activities.",
    findings: ["Median survival was 8.6 months overall and 17.9, 8.9 and 3.3 months with zero, one and two or three Bellmunt risk factors, respectively."],
    whatItMeans: "These groups describe prognosis among people who received atezolizumab.",
    caveats: ["This was a post hoc analysis without a control arm. It included non-urothelial cancers. Some patients lacked risk scores or tumour marker results."],
  },
  {
    ...report("34007017", "PMC8599519", "10.1038/s41391-021-00389-2", "chaarted", "NCT00309985", "secondary-analysis"),
    id: "paper-chaarted-docetaxel-age-2021", name: "CHAARTED outcomes by age in metastatic hormone-sensitive prostate cancer",
    authors: "Lage DE, Michaelson MD, Lee RJ, et al.", journal: "Prostate Cancer and Prostatic Diseases",
    cancers: ["prostate", "prostate-mhspc"], drugs: ["docetaxel"], participants: 790,
    tldr: "Most older men in CHAARTED completed all six planned cycles of docetaxel.",
    summary: "Researchers compared docetaxel plus hormone therapy with hormone therapy alone in men with metastatic hormone-sensitive prostate cancer. They analysed 177 men aged 70 or older and 613 younger men.",
    findings: ["The hazard ratio for death was 0.45 in older men and 0.71 in younger men. The overall test for a difference by age gave P = 0.125."],
    whatItMeans: "The results leave uncertainty about whether age changes the survival benefit of docetaxel.",
    caveats: ["The analysis was post hoc. Participants had adequate organ function for chemotherapy. The report gives a data cutoff without defining the survival time origin."],
  },
  {
    ...report("34014555", "PMC8295119", "10.1007/s40259-021-00484-9", "hlx04-mcrc", "NCT03511963", "primary-report"),
    id: "paper-hlx04-bevacizumab-mcrc-2021", name: "HLX04 and reference bevacizumab with first-line chemotherapy for colorectal cancer",
    authors: "Qin S, Li J, Bai Y, et al.", journal: "BioDrugs", cancers: ["colorectal"], drugs: ["bevacizumab"], participants: 677,
    tldr: "The trial met its planned criteria for equivalence in the proportion of patients alive without progression at 36 weeks.",
    summary: "Researchers randomly assigned 677 people with recurrent or metastatic colorectal cancer to receive HLX04 or reference bevacizumab with chemotherapy. The main analysis included 675 people and the safety analysis included 676.",
    findings: ["At 36 weeks, 46.4% versus 50.7% were progression-free by central review. The adjusted difference was -4.2 percentage points (90% confidence interval -10.6 to 2.1) and the ratio was 0.92 (90% confidence interval 0.80 to 1.05)."],
    whatItMeans: "The trial tested whether the difference stayed within limits set in advance, from -11 to 15 percentage points for the difference and 0.8 to 1.25 for the ratio.",
    caveats: ["Equivalence concerned the week 36 outcome. The trial did not establish equivalence for overall survival or individual side effects."],
  },
  {
    ...report("34018029", "PMC8195966", "10.1007/s00277-021-04536-6", "illuminate", "NCT02264574", "biomarker-substudy"),
    id: "paper-illuminate-infusion-reactions-2021", name: "iLLUMINATE infusion reactions and inflammatory signals after obinutuzumab",
    authors: "Greil R, Tedeschi A, Moreno C, et al.", journal: "Annals of Hematology",
    cancers: ["cll"], drugs: ["ibrutinib", "chlorambucil", "obinutuzumab"], participants: 183,
    tldr: "In the group with blood measurements, fewer people had an infusion reaction after taking ibrutinib than after taking chlorambucil.",
    summary: "People with previously untreated chronic lymphocytic leukaemia or small lymphocytic lymphoma received either drug before obinutuzumab. Researchers measured changes in inflammatory proteins around the first infusion.",
    findings: ["On the first day, 15 of 95 people receiving ibrutinib and 45 of 88 receiving chlorambucil had a reaction."],
    whatItMeans: "Changes in inflammatory proteins may help explain why some patients had reactions.",
    caveats: ["Only 183 of 228 treated patients had cytokine measurements. Associations with reactions cannot establish their cause."],
  },
] satisfies PaperInput[];

export const hlx04Trial = {
  id: "hlx04-mcrc", kind: "trial", name: "HLX04 in metastatic colorectal cancer", nct: "NCT03511963",
  phase: "3", sponsor: "Shanghai Henlius Biotech", yearReported: 2021, enrolled: 677, asOf,
  cancers: ["colorectal"], drugs: ["bevacizumab"], keyPapers: ["paper-hlx04-bevacizumab-mcrc-2021"],
  setting: "First-line treatment of recurrent or metastatic colorectal cancer",
  tldr: "Researchers compared two forms of bevacizumab given with chemotherapy.",
  summary: "In this double-blind trial, participants received HLX04 or reference bevacizumab with oxaliplatin and either capecitabine or a fluorouracil-based regimen.",
  result: "The proportion alive without progression at 36 weeks met the prespecified criteria for equivalence.",
  links: pool665Papers[2].links,
} satisfies TrialInput;
