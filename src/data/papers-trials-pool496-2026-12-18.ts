import type { PaperInput, TrialInput } from "@/lib/schema";
import type { Spike } from "./spikes";

const asOf = "2026-12-18";
const registry = (id: string) => ({ registry: "ClinicalTrials.gov", id, url: "https://clinicaltrials.gov/study/" + id });
const trialLink = (id: string) => ({ label: "ClinicalTrials.gov " + id, url: registry(id).url });
const article = (pmid: string, pmc: string, doi: string) => ({
  kind: "paper" as const, asOf, year: 2026, pmid, doi,
  links: [
    { label: "Full text", url: "https://pmc.ncbi.nlm.nih.gov/articles/" + pmc + "/" },
    { label: "PubMed", url: "https://pubmed.ncbi.nlm.nih.gov/" + pmid + "/" },
    { label: "Journal article", url: "https://doi.org/" + doi },
  ],
});

const renal = "paper-eter100-renal-injury";
const cll = "paper-orelabrutinib-first-line-cll";
const prostate = "paper-chai-prostate";
const npc = "paper-npc-radiotherapy-after-induction";

export const trials496: TrialInput[] = [
  {
    kind: "trial", id: "nct04578613", nct: "NCT04578613", asOf, phase: "3", design: "superiority",
    name: "First-line orelabrutinib versus chlorambucil and rituximab", aka: ["ICP-CL-00111"],
    status: "positive", yearReported: 2026, sponsor: "Beijing InnoCare Pharma Tech Co., Ltd.",
    setting: "Previously untreated chronic lymphocytic leukaemia or small lymphocytic lymphoma in older adults or those with other illnesses",
    enrolled: 192, enrolledBasis: "randomised", enrolledNote: "The registry estimated 218 participants. The interim report counted 192 randomised patients.",
    tldr: "People taking orelabrutinib lived longer without their cancer getting worse than those taking chlorambucil and rituximab.",
    summary: "An independent committee assessed progression in this open-label trial in China. The planned interim analysis met the trial's threshold for a difference in progression-free survival. Follow-up for overall survival continued.",
    result: "The hazard ratio for progression or death was 0.32 (95% confidence interval 0.18 to 0.58).",
    cancers: ["cll"], drugs: ["orelabrutinib", "chlorambucil", "rituximab"], keyPapers: [cll],
    links: [trialLink("NCT04578613"), { label: "Interim report", url: "https://pubmed.ncbi.nlm.nih.gov/42402625/" }],
  },
  {
    kind: "trial", id: "nct03015727", nct: "NCT03015727", asOf, phase: "3", design: "non-inferiority",
    name: "Radiotherapy with or without cisplatin after induction for nasopharyngeal cancer",
    status: "mixed", yearReported: 2026, sponsor: "Zhejiang Cancer Hospital",
    setting: "Non-metastatic, locally advanced nasopharyngeal carcinoma after a complete or partial response to induction chemotherapy",
    enrolled: 220, enrolledBasis: "randomised", enrolledNote: "The registry planned for 440 participants. Slow recruitment led the trial to close after randomising 220.",
    tldr: "The trial closed early and could not establish whether people whose cancer responded to initial chemotherapy could safely skip cisplatin during radiotherapy.",
    summary: "After induction chemotherapy, patients had radiotherapy alone or with concurrent cisplatin. The trial enrolled half the planned number, so the researchers treated the comparison as exploratory.",
    result: "At five years, progression-free survival was 87.0% with radiotherapy alone and 80.7% with concurrent cisplatin. Several severe side effects were less frequent with radiotherapy alone.",
    cancers: ["nasopharyngeal"], drugs: ["cisplatin"], keyPapers: [npc],
    links: [trialLink("NCT03015727"), { label: "Trial report", url: "https://pubmed.ncbi.nlm.nih.gov/42436536/" }],
  },
];

export const papers496: PaperInput[] = [
  {
    ...article("42387482", "PMC13595708", "10.1186/s12916-026-05026-0"),
    id: renal, name: "Kidney injury during first-line treatment for advanced kidney cancer in ETER100",
    authors: "Li J, Tian H, Xu H, et al.", journal: "BMC Medicine", paperType: "rct", studyRole: "secondary-analysis",
    trials: ["nct04523272"], registrations: [{ ...registry("NCT04523272"), relation: "parent-trial" }],
    cancers: ["rcc"], drugs: ["benmelstobart", "anlotinib", "sunitinib"],
    tldr: "The researchers found no clear difference in kidney problems between benmelstobart plus anlotinib and sunitinib.",
    summary: "This post hoc analysis included people who received at least one dose for advanced kidney cancer with a clear cell component. The researchers compared kidney tests across treatment groups and examined recovery and survival within the combination group.",
    findings: [
      "Blood creatinine rose in 100 of 264 people on the combination and 120 of 263 on sunitinib.",
      "Protein appeared in the urine of 169 of 264 people on the combination and 156 of 263 on sunitinib.",
      "By January 2024, creatinine had returned to normal in 64 of 100 affected people on the combination. Urine protein returned to normal in 77 of 169.",
    ],
    whatItMeans: "Kidney changes were common with both treatments. After adjustment, the study found no clear link between either change and survival on the combination.",
    caveats: ["People who stayed on treatment longer had more time to develop a kidney problem. The report does not specify the starting point for the survival analyses.", "The appendix lists 164 people with proteinuria in its treatment interruption table. The main text and the percentages in that table support 169."],
  },
  {
    ...article("42402625", "PMC13334029", "10.1038/s41392-026-02818-x"),
    id: cll, name: "Orelabrutinib for previously untreated chronic lymphocytic leukaemia or small lymphocytic lymphoma",
    authors: "Li F, Zhou K, Xu W, et al.", journal: "Signal Transduction and Targeted Therapy", paperType: "rct", studyRole: "primary-report",
    trials: ["nct04578613"], registrations: [{ ...registry("NCT04578613"), relation: "primary-study" }],
    cancers: ["cll"], drugs: ["orelabrutinib", "chlorambucil", "rituximab"],
    analysisTiming: { dataCutoff: "2024-05-17", medianFollowUpMonths: 21.4 },
    sampleFlow: [{ stage: "Screened", n: 358 }, { stage: "Randomised", n: 192 }, { stage: "Received study treatment", n: 189 }],
    tldr: "Orelabrutinib delayed progression compared with chlorambucil and rituximab. It was too early to tell whether people lived longer overall.",
    summary: "At the planned interim analysis, independent reviewers counted progression or death in 16 of 91 people assigned orelabrutinib and 39 of 101 assigned chlorambucil and rituximab. The trial enrolled older adults and younger adults with other illnesses.",
    findings: ["The hazard ratio for progression or death was 0.32 (95% confidence interval 0.18 to 0.58).", "Severe treatment-related side effects affected 32 of 91 and 59 of 98 treated patients respectively. Serious events from any cause were more frequent with orelabrutinib."],
    whatItMeans: "The comparison helps distinguish disease control from overall survival. Only 16 deaths had occurred at this analysis.",
    caveats: ["The trial excluded people with a chromosome 17p deletion or a TP53 mutation.", "The response table pairs counts with percentages that do not agree in the orelabrutinib arm. The reported end of screening also falls after the stated analysis cutoff."],
  },
  {
    ...article("42418739", "PMC13374649", "10.1200/PO-26-00321"),
    id: prostate, name: "A tissue image score for prognosis in metastatic hormone-sensitive prostate cancer",
    authors: "Sweeney CJ, Krishna V, Krishna V, et al.", journal: "JCO Precision Oncology", paperType: "translational", studyRole: "biomarker-substudy",
    trials: ["chaarted", "enzamet"], registrations: ["NCT00309985", "NCT02446405"].map(id => ({ ...registry(id), relation: "parent-trial" as const })),
    cancers: ["prostate", "prostate-mhspc"], drugs: ["enzalutamide", "docetaxel"],
    cohorts: [{ name: "CHAARTED", role: "training", n: 507 }, { name: "ENZAMET", role: "external-validation", n: 684 }],
    tldr: "A score based on microscope images separated groups with different chances of surviving five years. Whether it can guide chemotherapy choices remains uncertain.",
    summary: "Researchers developed the score using diagnostic slides from 507 CHAARTED participants. They fixed the model and its threshold before testing it in 684 ENZAMET participants. This was a post hoc analysis of two trials.",
    findings: ["Five-year survival in ENZAMET was 39% in the unfavourable group and 69% in the favourable group.", "The association persisted after adjustment for clinical factors. The model initially predicted more deaths than occurred in ENZAMET."],
    whatItMeans: "The score may help estimate prognosis. A randomised comparison would help determine whether the score identifies who benefits from adding docetaxel to hormone therapy and enzalutamide.",
    caveats: ["Only participants with suitable slides and clinical data entered the analysis. Black participants were underrepresented.", "Clinicians and patients chose whether to add docetaxel. Differences between groups could explain the exploratory treatment interaction. The separate data supplement was unavailable in the article archive."],
  },
  {
    ...article("42436536", "PMC13644246", "10.1186/s12916-026-05064-8"),
    id: npc, name: "Radiotherapy after a response to induction chemotherapy for nasopharyngeal carcinoma",
    authors: "Jin T, Jiang F, Jin QF, et al.", journal: "BMC Medicine", paperType: "rct", studyRole: "primary-report",
    trials: ["nct03015727"], registrations: [{ ...registry("NCT03015727"), relation: "primary-study" }],
    cancers: ["nasopharyngeal"], drugs: ["cisplatin"],
    analysisTiming: { dataCutoff: "2025-12-31", medianFollowUpMonths: 57 },
    tldr: "Some severe side effects were less common without cisplatin during radiotherapy. The trial was too small to establish whether omitting it preserved cancer control.",
    summary: "After a complete or partial response to induction chemotherapy, researchers assigned 109 patients to radiotherapy alone and 111 to radiotherapy with cisplatin. Recruitment stopped early. Median follow-up was 57 months.",
    findings: ["Five-year progression-free survival was 87.0% with radiotherapy alone and 80.7% with concurrent cisplatin. The difference was 6.3 percentage points (95% confidence interval −3.4 to 16.0).", "Severe mouth inflammation affected 16 of 109 and 33 of 111 patients respectively."],
    whatItMeans: "The results leave open whether omitting concurrent cisplatin is safe for people whose cancer responded to induction treatment.",
    caveats: ["The planned non-inferiority comparison concerned three-year progression-free survival. The researchers reported exploratory five-year estimates and did not conduct a formal non-inferiority test.", "The two groups differed in stage and sex. The findings do not cover people whose cancer failed to respond to induction chemotherapy."],
  },
];

export const trialLinks496: Spike[] = [
  { cancerId: "rcc", entities: [], patch: {}, supplements: [{ id: "nct04523272", keyPapers: [renal] }] },
  { cancerId: "prostate", entities: [], patch: {}, supplements: [
    { id: "chaarted", keyPapers: [prostate, "paper-chaarted-docetaxel-age-2021"] }, { id: "enzamet", keyPapers: [prostate] },
  ] },
  { cancerId: "cll", entities: [], patch: { trials: ["nct04578613"] } },
  { cancerId: "nasopharyngeal", entities: [], patch: { trials: ["nct03015727"] } },
];
