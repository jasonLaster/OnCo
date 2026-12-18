import type { PaperInput } from "@/lib/schema";

/**
 * Two open-access papers read in full from PubMed Central JATS XML for pool 449 (wave 2026-12-w80). Identifiers were
 * resolved through Europe PMC before use and every extracted figure sits in
 * src/data/paper-results-fulltext-pool449-w80-2026-12.json. The two papers study different questions and do not link to
 * each other: the whole-genome sequencing technology lists the sequencing comparison among its key papers, and the
 * robotic surgery technology lists the mastectomy series (both in src/data/technologies.ts).
 */
export const papersWave80Pool449: PaperInput[] = [
  {
    kind: "paper", id: "paper-ramarao-milne-wgs-wes-panel-actionable-events-esmo-open-2022", asOf: "2026-12-17",
    name: "Comparison of actionable events detected in cancer genomes by whole-genome sequencing, in silico whole-exome and mutation panels",
    authors: "Ramarao-Milne P, Kondrashova O, Patch AM, et al.", journal: "ESMO Open", year: 2022,
    doi: "10.1016/j.esmoop.2022.100540", pmid: "35849877", paperType: "translational", studyRole: "primary-report",
    links: [
      { label: "Full text", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC9463385/" },
      { label: "PubMed", url: "https://pubmed.ncbi.nlm.nih.gov/35849877/" },
    ],
    cancers: ["melanoma", "mucosal-melanoma", "breast-cancer", "ovarian", "pancreatic", "pancreatic-net", "oesophageal-adenocarcinoma", "mesothelioma", "lung-adenocarcinoma"],
    technologies: ["wes-wgs", "cgp"], terms: ["tmb", "msi"],
    tldr: "Researchers took whole-genome sequencing results from 726 tumours and filtered them by computer to imitate narrower tests. For approved drugs, the narrower tests found most of the same targets. Whole-genome sequencing found more targets for drugs that are still in clinical trials.",
    summary: "The study covered ten sets of tumours, including melanoma, breast, ovarian, pancreatic, oesophageal and lung cancers and mesothelioma. The researchers matched the DNA changes in each tumour to a public database that pairs biomarkers with drugs. They then filtered the whole-genome results down to the regions read by a whole-exome kit, a large gene panel and a small hotspot panel. They also compared tumour mutation burden and microsatellite instability across the methods. Both measures are used to select people for immunotherapy.",
    participants: 726,
    cohorts: [
      { name: "Ten whole-genome sequencing datasets", role: "study-cohort", n: 726, unit: "tumours",
        composition: "High-grade serous ovarian cancer (76), familial breast cancer (77), breast cancer from The Cancer Genome Atlas (98), cutaneous melanoma (97), mucosal melanoma (49), pancreatic ductal adenocarcinoma (133), pancreatic neuroendocrine tumour (93), oesophageal adenocarcinoma (45), mesothelioma (49) and lung adenocarcinoma (9)",
        dataType: "Whole-genome sequencing of primary tumours, filtered by computer to the regions of a whole-exome kit, a comprehensive gene panel and a hotspot gene panel" },
    ],
    studyDesign: { allocation: { method: "non-randomized", designType: "cohort", retrospective: true } },
    analysisStatus: { note: "Analysis of published whole-genome datasets, with nine lung adenocarcinomas whose collection and sequencing the article describes. Whole-exome and panel results were simulated, not sequenced." },
    biomarkerDefinitions: [
      { name: "Actionable variant", method: "Cancer Genome Interpreter annotation of somatic variants, with approved biomarker and drug pairs added from OncoKB",
        positivity: "Driver alterations matching a biomarker and drug pair. Copy number of six or more counted as amplification and below one as homozygous deletion." },
      { name: "Tumour mutation burden", method: "Somatic single-nucleotide variants and indels per megabase of the region covered by each method",
        positivity: "A threshold of 10 mutations per megabase was used for the comparison across methods." },
      { name: "Microsatellite instability", method: "MSIsensor on matched tumour and normal sequencing files" },
    ],
    endpoints: [
      { name: "Tumours with an actionable variant, by sequencing method", endpointType: "biomarker", definedBy: "retrospective" },
      { name: "Tumour mutation burden and microsatellite instability, by sequencing method", endpointType: "biomarker", definedBy: "retrospective" },
    ],
    safetyReporting: { status: "not-assessed", note: "No treatment was given in this study." },
    findings: [
      "A biomarker for a drug approved in the same cancer type was found in 28.8% of cutaneous melanomas, 26.5% of breast cancers from The Cancer Genome Atlas, 22.2% of lung adenocarcinomas, 13.3% of oesophageal cancers, 13% of familial breast cancers and 11.8% of ovarian cancers.",
      "Counting drugs approved only in other cancer types added a further 12% of cutaneous melanomas, 11.1% of lung adenocarcinomas, 8.9% of oesophageal cancers, 6.6% of ovarian cancers and 6.1% of breast cancers.",
      "In mucosal melanoma, 10.2% of tumours had KIT mutations and 4.1% had BRAF mutations. The authors describe the mesothelioma dataset as showing a distinct lack of actionable biomarkers.",
      "For approved drugs, the simulated exome and panel tests performed well in most tumour types. Whole-genome sequencing identified more people with biomarkers for drugs in clinical trials. The authors attribute this to structural changes such as gene fusions.",
      "One oesophageal tumour had an NTRK1 fusion, another had an FGFR2 fusion and one pancreatic tumour had an RET fusion.",
      "Tumour mutation burden from the large panel tracked whole-genome sequencing closely in cutaneous melanoma (R = 0.98) and poorly in mesothelioma (R = 0.25) and pancreatic ductal adenocarcinoma (R = 0.48).",
      "At a cut-off of 10 mutations per megabase, eight oesophageal and nine cutaneous melanoma samples were above the cut-off by whole-genome sequencing and below it by the simulated exome and panel.",
    ],
    whatItMeans: "In this simulation, narrower tests found most of the targets for approved drugs that whole-genome sequencing found. The study did not test whether treatment chosen this way helps people. A mutation burden result near a cut-off can fall on either side of it depending on the test used.",
    caveats: [
      "The exome and panel results were simulated by filtering whole-genome data. No tumour was sequenced with an exome kit or a panel. The authors name as a key limitation their assumption that every method detects each type of DNA change equally well.",
      "The authors assumed that a biomarker suggests benefit from a drug across cancer types. They state that this is often not the case in practice and give trastuzumab in pancreatic cancer as an example.",
      "The lung adenocarcinoma dataset had nine tumours.",
      "The biomarker database was last updated in February 2018, with approved pairs added from OncoKB.",
      "The article prints 3.3% for TSC1 or TSC2 mutations among 93 pancreatic neuroendocrine tumours, which does not match a whole number of tumours. The Methods and the Results describe the copy-number threshold for amplification differently.",
      "One sentence reports that 16.3% of patients had a candidate off-label target without naming the dataset. That figure was not extracted.",
      "The extracted results quote the article text. The percentages for each sequencing method appear only in figures and supplementary spreadsheets, which were not extracted.",
    ],
    studyLimitations: [{ kind: "retrospective" }, { kind: "hypothesis-generating" }, { kind: "small-sample", detail: "Nine lung adenocarcinomas." }],
  },
  {
    kind: "paper", id: "paper-lee-da-vinci-sp-robotic-nipple-sparing-mastectomy-sci-rep-2025", asOf: "2026-12-17",
    name: "Use of the Da Vinci SP surgical system in robot-assisted nipple-sparing mastectomy: a single-center, retrospective study",
    authors: "Lee SB, Kim J, Chung IY, et al.", journal: "Scientific Reports", year: 2025,
    doi: "10.1038/s41598-024-84807-0", pmid: "39747503", paperType: "observational", studyRole: "primary-report",
    links: [
      { label: "Full text and supplementary material", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC11696119/" },
      { label: "PubMed", url: "https://pubmed.ncbi.nlm.nih.gov/39747503/" },
    ],
    cancers: ["breast-cancer"], technologies: ["robotic-surgery"], terms: ["mastectomy"],
    tldr: "At one Korean hospital, 60 women with breast cancer had a nipple-sparing mastectomy done with a single-port surgical robot, followed by immediate reconstruction. No operation had to be converted to another method. Twelve women had a complication in the first month. There was no comparison group.",
    summary: "Surgeons at Asan Medical Center reviewed the records of 60 women who had a nipple-sparing mastectomy with the Da Vinci SP robot between October 2020 and August 2021. Six women had surgery on both sides, so there were 66 procedures. Every woman had breast reconstruction in the same operation, with an implant or with her own tissue. The researchers recorded how long surgery took, complications in the first month and at six months, and whether the cancer came back.",
    participants: 60,
    cohorts: [
      { name: "Single-port robot-assisted nipple-sparing mastectomy with immediate reconstruction", role: "study-cohort", n: 60, unit: "patients",
        period: "October 2020 to August 2021",
        description: "Women aged 19 or older with breast cancer at Asan Medical Center, Republic of Korea. Six had bilateral surgery, giving 66 procedures. Women whose cancer directly invaded the nipple or skin were not eligible." },
    ],
    studyDesign: { allocation: { method: "non-randomized", designType: "single-arm", retrospective: true } },
    analysisStatus: { note: "Retrospective review of medical records. The article names no primary endpoint." },
    endpoints: [
      { name: "Conversion to multiport robotic or open surgery", endpointType: "clinical", definedBy: "retrospective" },
      { name: "Adverse events within 1 month and 6 months", endpointType: "safety", definedBy: "retrospective", definition: "Graded by the Clavien–Dindo classification." },
      { name: "Duration of surgery, drain removal and hospital stay", endpointType: "clinical", definedBy: "retrospective" },
      { name: "Recurrence", endpointType: "clinical", definedBy: "retrospective", clockStart: "Surgery" },
    ],
    safetyReporting: { status: "tabulated" },
    findings: [
      "No operation was converted to another method, no intraoperative adverse event was recorded and no one needed a transfusion during surgery.",
      "The median duration of the mastectomy was 154.0 minutes and of the reconstruction 133.0 minutes. The median time using the robot was 30.0 minutes.",
      "Postoperative adverse events were observed in 12 patients within 1 month. The table lists nipple-areolar complex necrosis in 5 and haematoma in 6.",
      "Three patients (5.0%) had an unplanned reoperation within 1 month, two for bleeding and one for wound debridement. One patient (1.7%) was admitted to intensive care after surgery.",
      "The median hospital stay was 5.5 days.",
      "One patient (1.7%) had a recurrence during the 36-month follow-up. It was found in the nipple 12 months after surgery.",
    ],
    whatItMeans: "Experienced surgeons at one hospital were able to complete this operation with the single-port robot in every case. The study cannot show whether the robot gives better or worse results than a conventional nipple-sparing mastectomy, because it did not include one.",
    caveats: [
      "There was no comparison group. The authors compare their figures with earlier published reports, not with patients treated at the same time.",
      "All operations were done at one centre by breast surgeons with more than 10 years of experience who had already performed robotic mastectomies with an earlier system.",
      "The article counts some results by patient (60) and others by procedure (66), and several printed percentages match the other denominator. The Discussion gives adverse events in 18.2% of the 60 patients, while 12 of 60 is 20.0%.",
      "The Discussion states that twenty-five adverse events were observed within 1 month. The adverse event table lists 12.",
      "The Results give radiotherapy alone in three patients as 11.7% and the follow-up table gives 16.7%. Three of 60 is 5.0%. These treatment figures were not extracted.",
      "The article reports p-values for factors linked to skin and nipple necrosis without effect sizes or the number of events, and the text lists four factors against three p-values. These were not extracted.",
      "The authors state that the sample was small and the learning curve was not analysed.",
    ],
    studyLimitations: [{ kind: "retrospective" }, { kind: "single-centre" }, { kind: "small-sample" }, { kind: "unblinded-or-unrandomized", detail: "No comparison group." }],
  },
];
