import type { PaperInput, TrialInput } from "@/lib/schema";

const asOf = "2026-12-18";
function references(nct: string, pmcid: string) {
  const url = `https://pmc.ncbi.nlm.nih.gov/articles/${pmcid}/`;
  return {
    asOf,
    links: [
      { label: "Full article", url },
      { label: "ClinicalTrials.gov", url: `https://clinicaltrials.gov/study/${nct}` },
    ],
  };
}
function publication(nct: string, pmcid: string) {
  const refs = references(nct, pmcid);
  return {
    ...refs,
    trials: [nct.toLowerCase()],
    reading: { version: "published" as const, source: "PubMed Central", pmcid, url: refs.links[0].url, accessed: asOf },
    registrations: [{ registry: "ClinicalTrials.gov", id: nct, url: refs.links[1].url }],
  };
}

export const trialsPool504: TrialInput[] = [
  {
    kind: "trial", id: "nct06005558", nct: "NCT06005558", phase: "2/3",
    name: "Methylene blue for septic shock in people with cancer", enrolled: 90,
    setting: "Septic shock treated with noradrenaline in an Egyptian cancer centre",
    cancers: ["breast-cancer", "colorectal", "pancreatic"],
    tldr: "People who received methylene blue came off blood pressure support sooner. The two starting doses gave similar results.",
    summary: "The team compared saline with a lower or higher starting dose of methylene blue followed by an infusion. They counted time off blood pressure support only when it lasted at least two days.",
    arms: [
      { name: "Saline placebo", role: "placebo-comparator", n: 30 },
      { name: "Methylene blue bolus of 1 mg/kg followed by infusion", role: "experimental", n: 30 },
      { name: "Methylene blue bolus of 4 mg/kg followed by infusion", role: "experimental", n: 30 },
    ],
    keyPapers: ["paper-shaker-methylene-blue-shock-2025"], ...references("NCT06005558", "PMC11707904"),
  },
  {
    kind: "trial", id: "nct03264547", nct: "NCT03264547", phase: "3", design: "non-inferiority",
    name: "EMERALD (JBCRG-M06), eribulin or a taxane with dual HER2 blockade", enrolled: 446,
    setting: "First chemotherapy for locally advanced or metastatic HER2-positive breast cancer in Japan",
    cancers: ["breast-her2-positive"], drugs: ["eribulin", "docetaxel", "paclitaxel", "trastuzumab", "pertuzumab"],
    tldr: "With two drugs that target HER2, eribulin met the trial’s standard for controlling breast cancer about as long as a taxane.",
    summary: "Everyone received trastuzumab and pertuzumab. Researchers compared eribulin with the doctor's choice of docetaxel or paclitaxel. The main question was how long people lived without the cancer growing.",
    arms: [
      { name: "Eribulin plus trastuzumab and pertuzumab", role: "experimental", n: 224 },
      { name: "Taxane plus trastuzumab and pertuzumab", role: "active-comparator", n: 222 },
    ],
    keyPapers: ["paper-emerald-eribulin-her2-2025"], ...references("NCT03264547", "PMC11974627"),
  },
  {
    kind: "trial", id: "nct04878016", nct: "NCT04878016", phase: "3", design: "superiority",
    name: "Socazolimab with first-line chemotherapy for extensive-stage small-cell lung cancer", enrolled: 498,
    setting: "Previously untreated extensive-stage small-cell lung cancer in China",
    cancers: ["extensive-stage-sclc"], drugs: ["socazolimab", "carboplatin", "etoposide"],
    tldr: "People who received socazolimab alongside chemotherapy had longer median survival than those who received chemotherapy with a placebo.",
    summary: "The trial compared socazolimab with a placebo during carboplatin and etoposide treatment and then as maintenance. The final survival analysis included people who received at least one dose.",
    arms: [
      { name: "Socazolimab plus carboplatin and etoposide", role: "experimental", n: 250 },
      { name: "Placebo plus carboplatin and etoposide", role: "placebo-comparator", n: 248 },
    ],
    keyPapers: ["paper-chen-socazolimab-sclc-2025"], ...references("NCT04878016", "PMC11725569"),
  },
  {
    kind: "trial", id: "nct02354313", nct: "NCT02354313", phase: "3", enrolled: 300,
    name: "FIL MCL0208, lenalidomide after transplant for mantle cell lymphoma",
    setting: "First treatment of advanced mantle cell lymphoma in adults fit for transplant",
    cancers: ["mantle-cell-lymphoma"], drugs: ["lenalidomide", "rituximab"],
    tldr: "This study asked whether taking lenalidomide after a stem cell transplant could keep mantle cell lymphoma under control longer.",
    summary: "Patients who responded and recovered blood counts after transplant could enter the randomised comparison of lenalidomide with observation. A separate study used stored samples to examine whether changes in blood cells tracked with later outcomes.",
    arms: [{ name: "Lenalidomide maintenance", role: "experimental" }, { name: "Observation", role: "no-intervention" }],
    keyPapers: ["paper-ragaini-mcl0208-clones-2025"], ...references("NCT02354313", "PMC12008534"),
  },
];

export const papersPool504: PaperInput[] = [
  {
    kind: "paper", id: "paper-shaker-methylene-blue-shock-2025",
    name: "Methylene blue dose and time on blood pressure support in cancer patients with septic shock",
    ...publication("NCT06005558", "PMC11707904"), pmid: "39780053", doi: "10.1186/s12871-024-02792-3",
    authors: "Shaker EH, Soliman AM, Bedewy AAE, Elrawas MM", journal: "BMC Anesthesiology", year: 2025,
    paperType: "rct", studyRole: "primary-report", cancers: ["breast-cancer", "colorectal", "pancreatic"],
    tldr: "Patients given either dose of methylene blue needed blood pressure drugs for less time. Whether more people survived remains uncertain.",
    summary: "All three groups received noradrenaline for septic shock. The two methylene blue groups received different starting doses followed by the same infusion for 72 hours. Researchers followed patients for 28 days.",
    cohorts: [{ name: "Patients with cancer and septic shock", role: "study-cohort", n: 90 }],
    findings: [
      "Mean time to stopping blood pressure support was 94.3 hours with saline, 73.6 hours with the lower dose and 70.1 hours with the higher dose.",
      "By day 28, 14 of 30, 9 of 30 and 6 of 30 patients had died, respectively. The comparison across groups gave P = 0.083.",
    ],
    whatItMeans: "The study gives clearer evidence about how long patients needed blood pressure support than about survival.",
    caveats: [
      "This was one centre. Blue discolouration made it difficult to keep treatment assignments hidden.",
      "The authors call mortality estimates from logistic regression hazard ratios. The model and effect label disagree, so the estimates are omitted. The printed percentages for temporary heart tracing changes also disagree with the group sizes.",
      "The abstract says fewer days free of blood pressure drugs. The results table and conclusion report more.",
    ],
  },
  {
    kind: "paper", id: "paper-emerald-eribulin-her2-2025",
    name: "EMERALD, eribulin or a taxane with trastuzumab and pertuzumab in advanced HER2-positive breast cancer",
    ...publication("NCT03264547", "PMC11974627"), pmid: "39787453", doi: "10.1200/JCO-24-01888",
    authors: "Yamashita T, Saji S, Takano T, et al.", journal: "Journal of Clinical Oncology", year: 2025,
    paperType: "rct", studyRole: "primary-report", cancers: ["breast-her2-positive"],
    drugs: ["eribulin", "docetaxel", "paclitaxel", "trastuzumab", "pertuzumab"],
    analysisTiming: { dataCutoff: "2023-06-30", medianFollowUpMonths: 35.7 },
    cohorts: [{ name: "Randomised patients", role: "study-cohort", n: 446 }, { name: "Patients who reported quality of life", role: "reanalysis", n: 437 }],
    tldr: "Eribulin met the study’s goal for keeping breast cancer under control compared with a taxane. The treatments had different side effects.",
    summary: "The Japanese trial compared chemotherapy partners for trastuzumab and pertuzumab. It included locally advanced and metastatic disease. Some patients had already received treatment for recurrence. Investigators measured time from enrolment to progression or death.",
    findings: [
      "Median time without progression was 14.0 months with eribulin and 12.9 months with a taxane. The upper confidence limit of 1.19 was below the noninferiority limit of 1.33.",
      "Severe sensory nerve problems affected 22 of 224 people on eribulin and 9 of 218 on a taxane.",
    ],
    whatItMeans: "The comparison helps weigh side effects when choosing chemotherapy. A survival advantage remains uncertain.",
    caveats: [
      "The trial enrolled fewer people than planned. Investigators knew treatment assignments and most patients on a taxane received docetaxel.",
      "For time to worse quality of life, the confidence interval excludes one but the reported P value is 0.08. The time origin is unclear.",
      "The abstract and Results give different recruitment end dates. Subgroup estimates appear in plots and are omitted here.",
    ],
  },
  {
    kind: "paper", id: "paper-chen-socazolimab-sclc-2025",
    name: "Socazolimab with carboplatin and etoposide for extensive-stage small-cell lung cancer",
    ...publication("NCT04878016", "PMC11725569"), pmid: "39800716", doi: "10.1038/s41392-024-02115-5",
    authors: "Chen Z, Chen J, Huang D, et al.", journal: "Signal Transduction and Targeted Therapy", year: 2025,
    paperType: "rct", studyRole: "primary-report", cancers: ["extensive-stage-sclc"], drugs: ["socazolimab", "carboplatin", "etoposide"],
    analysisTiming: { dataCutoff: "2023-10-13" },
    sampleFlow: [{ stage: "Screened", n: 636 }, { stage: "Randomised", n: 498 }, { stage: "Received study treatment", n: 496 }],
    cohorts: [{ name: "Treated patients analysed by assignment for efficacy", role: "study-cohort", n: 496 }],
    tldr: "Adding socazolimab to first-line chemotherapy extended median survival by just over two months in this Chinese trial.",
    summary: "The interim analysis fell short of the early stopping threshold. At the final analysis after 382 deaths, survival favoured socazolimab. The trial assigned 498 patients and assessed efficacy in the 496 who received treatment.",
    findings: [
      "Median survival was 13.90 months with socazolimab and 11.58 months with placebo. Both groups received carboplatin and etoposide.",
      "Severe treatment-related side effects affected 200 of 249 patients given socazolimab and 187 of 247 given placebo.",
    ],
    whatItMeans: "The study found longer survival with socazolimab. Severe side effects were common with both combinations.",
    caveats: [
      "One person assigned placebo received socazolimab and changed groups for safety reporting. Response rates use evaluable patients only.",
      "The Results and the survival figure give different follow-up times. Supplementary tables disagree on severe immune reactions with socazolimab, with 14 in one table and 15 in another.",
      "The authors describe differences by sex and age. The plots alone cannot establish whether treatment effects differ between groups.",
    ],
  },
  {
    kind: "paper", id: "paper-ragaini-mcl0208-clones-2025",
    name: "Large blood cell clones and outcomes in mantle cell lymphoma in FIL MCL0208",
    ...publication("NCT02354313", "PMC12008534"), pmid: "39808795", doi: "10.1182/bloodadvances.2024014948",
    authors: "Ragaini S, Galli A, Genuardi E, et al.", journal: "Blood Advances", year: 2025,
    paperType: "translational", studyRole: "biomarker-substudy", cancers: ["mantle-cell-lymphoma"],
    registrations: [{ registry: "ClinicalTrials.gov", id: "NCT02354313", relation: "parent-trial", statedIn: "abstract", note: "The Methods print an extra digit. The abstract and registry agree on the trial and its European identifier." }],
    cohorts: [{ name: "Baseline samples", role: "study-cohort", n: 254 }, { name: "Paired samples", role: "reanalysis", n: 191 }],
    biomarkerDefinitions: [{ name: "Myeloid clonal haematopoiesis", method: "TruSight myeloid sequencing panel", panelSize: 54, specimen: "Blood or bone marrow", positivity: "Variant allele frequency of at least 2%, with 10% as the threshold for large clones" }],
    tldr: "People with large groups of blood cells carrying the same mutation tended to have earlier lymphoma progression. Very few people had these large groups of cells.",
    summary: "Researchers tested samples taken at diagnosis from 254 of 300 trial participants. They measured whether groups of blood cells shared a mutation, a finding called clonal haematopoiesis. They followed outcomes from enrolment and examined paired samples after transplant.",
    findings: [
      "Researchers found clones in 34 of 254 people. Only 8 had large clones. Detecting a clone of any size showed no clear link to survival.",
      "After adjustment, the hazard ratio for progression or death with large clones was 2.27 (95% confidence interval 1.03 to 5.01). The corresponding estimate for death was 1.87 (0.71 to 4.87).",
    ],
    whatItMeans: "This association needs confirmation. It cannot tell us who benefits from lenalidomide after transplant.",
    caveats: [
      "Patients with samples differed from those without them. The study measured clone status before the maintenance randomisation.",
      "The abstract and Results disagree on the comparison group for large clones and on the frequency of DNMT3A mutations. The adjusted analysis leaves its reference group unclear.",
      "The paper gives the size of the large clone group but leaves the total in each fitted model unclear.",
    ],
  },
];
