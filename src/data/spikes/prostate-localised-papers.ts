import type { PaperInput } from "@/lib/schema";
import { PROSTATE, doi, pubmed } from "./prostate-evidence-shared";

// Europe PMC abstracts, plus the six-year ProtecT report in full (PMC5134995).
const paper = (p: Omit<PaperInput, "kind" | "asOf" | "cancers" | "paperType" | "links"> & { doi: string; pmid: string; links?: PaperInput["links"] }): PaperInput => ({
  kind: "paper", asOf: "2026-12-11", paperType: "rct", cancers: [PROSTATE],
  tags: ["prostate-evidence", "reasoning-pilot"], links: [doi(p.doi, p.journal), pubmed(p.pmid)], ...p,
});

export const localisedPilotPapers: PaperInput[] = [
  paper({
    id: "paper-donovan-protect-function-2016",
    name: "Patient-Reported Outcomes after Monitoring, Surgery, or Radiotherapy for Prostate Cancer",
    authors: "Donovan JL, Hamdy FC, Lane JA, et al.", journal: "N Engl J Med", year: 2016,
    doi: "10.1056/nejmoa1606221", pmid: "27626365", trials: ["protect"], participants: 1643, studyRole: "secondary-analysis",
    tldr: "Men assigned to surgery reported more urine leakage and more trouble with erections through six years.",
    summary: "In ProtecT, men answered questions before diagnosis and again after randomisation. Surgery had the largest effect on continence and sexual function. Bowel symptoms were worse at six months with radiotherapy and then partly improved.",
    findings: ["At six months, 46 percent of men assigned to surgery used pads, compared with 4 percent assigned to monitoring and 5 percent assigned to radiotherapy."],
    whatItMeans: "Ask separately about needing pads and how much leakage affects daily life. These measures give different answers.",
    caveats: ["Pad use and how much leakage bothered people were separate questions. Radiotherapy included hormone treatment."],
  }),
  paper({
    id: "paper-donovan-protect-function-2023",
    name: "Patient-Reported Outcomes 12 Years after Localized Prostate Cancer Treatment",
    authors: "Donovan JL, Hamdy FC, Lane JA, et al.", journal: "NEJM Evidence", year: 2023,
    doi: "10.1056/evidoa2300018", pmid: "38320051", trials: ["protect"], participants: 1643, studyRole: "updated-analysis",
    tldr: "More men still needed pads after surgery. By year twelve, bowel leakage was more common after radiotherapy.",
    summary: "ProtecT followed men by the treatment they were originally assigned. General quality of life scores looked similar across groups in years seven to twelve, even though urinary, sexual and bowel problems differed.",
    findings: ["Between years seven and twelve, 18 to 24 percent in the surgery group needed pads for leakage."],
    whatItMeans: "The choice can affect bladder and bowel function for years even when general quality of life scores look similar.",
    caveats: ["The ranges span several years of questionnaires. Some men initially assigned to monitoring went on to treatment."],
  }),
  paper({
    id: "paper-wilt-pivot-extended-2020",
    name: "Radical Prostatectomy or Observation for Clinically Localized Prostate Cancer: Extended Follow-up of the Prostate Cancer Intervention Versus Observation Trial (PIVOT)",
    authors: "Wilt TJ, Vo TN, Langsetmo L, et al.", journal: "Eur Urol", year: 2020,
    doi: "10.1016/j.eururo.2020.02.009", pmid: "32089359", trials: ["pivot"], participants: 731, studyRole: "updated-analysis",
    tldr: "Longer follow-up suggested a small survival gain with surgery in men fit for an operation.",
    summary: "The extended PIVOT analysis followed deaths from any cause. Its estimate favoured surgery, with uncertainty about the size of the difference. The investigators could no longer assess individual causes of death.",
    findings: ["The hazard ratio for death was 0.84, with a 95 percent confidence interval of 0.70 to 1.00."],
    whatItMeans: "This update changes the discussion of overall survival. The earlier report remains the source for deaths attributed to prostate cancer or treatment.",
    caveats: ["The abstract gives a surgery denominator inconsistent with the earlier report. A corrigendum is indexed without an abstract, so we have left the arm counts out."],
    related: ["paper-wilt-pivot-prostatectomy-observation-nejm-2017"],
    links: [doi("10.1016/j.eururo.2020.02.009", "Eur Urol"), pubmed("32089359"), doi("10.1016/j.eururo.2021.11.009", "Corrigendum")],
  }),
  paper({
    id: "paper-krauss-rtog-0815-2023",
    name: "Dose-Escalated Radiotherapy Alone or in Combination With Short-Term Androgen Deprivation for Intermediate-Risk Prostate Cancer: Results of a Phase III Multi-Institutional Trial",
    authors: "Krauss DJ, Karrison T, Martinez AA, et al.", journal: "J Clin Oncol", year: 2023,
    doi: "10.1200/jco.22.02390", pmid: "37104748", trials: ["nct00936390"], studyRole: "primary-report",
    tldr: "Adding six months of hormone treatment reduced distant spread and increased severe early side effects. The trial found no clear overall survival gain.",
    summary: "Men with intermediate-risk disease received higher-dose external beam radiotherapy or external beam treatment with a brachytherapy boost. The trial compared those treatments with and without short-term hormone therapy.",
    findings: ["Five-year overall survival was 90 percent with radiotherapy alone and 91 percent with added hormone therapy."],
    whatItMeans: "Discuss the lower risk of distant spread alongside the higher chance of severe early side effects.",
    caveats: ["The trial used stage, Gleason score or PSA for entry. Its intermediate-risk group does not identify an individual Cambridge Prognostic Group."],
  }),
  paper({
    id: "paper-bolla-eortc-22961-2009",
    name: "Duration of androgen suppression in the treatment of prostate cancer",
    authors: "Bolla M, de Reijke TM, Van Tienhoven G, et al.", journal: "N Engl J Med", year: 2009,
    doi: "10.1056/nejmoa0810095", pmid: "19516032", trials: ["eortc-22961"], participants: 970, studyRole: "primary-report",
    tldr: "For men with locally advanced disease, survival was worse when hormone treatment stopped after six months than when it continued to three years.",
    summary: "Randomisation took place after radiotherapy and six months of hormone treatment. One group stopped and the other continued for another two and a half years. Men in both groups reported fatigue, hot flushes and reduced sexual function.",
    findings: ["Five-year mortality was 19.0 percent with the shorter course and 15.2 percent with the longer course."],
    whatItMeans: "For someone already receiving hormone treatment with radiotherapy, the duration of treatment can affect survival.",
    caveats: ["Both groups had already received hormone therapy. This trial addresses how long to continue it."],
  }),
  paper({
    id: "paper-james-stampede-docetaxel-m0-2022",
    name: "Docetaxel for Nonmetastatic Prostate Cancer: Long-Term Survival Outcomes in the STAMPEDE Randomized Controlled Trial",
    authors: "James ND, Ingleby FC, Clarke NW, et al.", journal: "JNCI Cancer Spectrum", year: 2022,
    doi: "10.1093/jncics/pkac043", pmid: "35877084", trials: ["stampede"], drugs: ["docetaxel"], studyRole: "updated-analysis",
    tldr: "Docetaxel delayed progression in men whose cancer had no distant spread. A survival gain remained uncertain.",
    summary: "STAMPEDE compared standard care with and without upfront docetaxel. Standard care included long-term hormone therapy, with or without prostate radiotherapy. The earlier improvement in disease control did not establish a benefit for overall survival.",
    findings: ["The hazard ratio for death was 0.88, with a 95 percent confidence interval of 0.64 to 1.21."],
    whatItMeans: "A delay in progression and a gain in life expectancy are different outcomes to discuss when considering chemotherapy.",
    caveats: ["This report covers the nonmetastatic patients in the comparison. The primary outcome combined new metastases, skeletal events and prostate cancer death."],
  }),
];
