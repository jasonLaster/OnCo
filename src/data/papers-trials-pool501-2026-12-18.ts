import type { PaperInput, TrialInput } from "@/lib/schema";

const asOf = "2026-12-18";
const registry = (id: string) => ({ registry: "ClinicalTrials.gov", id, url: "https://clinicaltrials.gov/study/" + id });
const reading = (pmcid: string) => ({
  version: "published" as const, source: "PubMed Central", pmcid, accessed: asOf,
  url: "https://pmc.ncbi.nlm.nih.gov/articles/" + pmcid + "/",
});
const links = (nct: string, pmcid: string) => [
  { label: "ClinicalTrials.gov", url: registry(nct).url },
  { label: "Full report", url: reading(pmcid).url },
];

const preserve = {
  asOf, cancers: ["colorectal"], drugs: ["trilaciclib", "folfoxiri", "bevacizumab"],
  links: links("NCT04607668", "PMC11708780"),
  tldr: "Giving trilaciclib before chemotherapy reduced severe drops in white blood cells, but fewer people saw their tumours shrink and the cancer progressed sooner.",
  summary: "PRESERVE 1 randomly assigned 326 people with untreated metastatic colorectal cancer to trilaciclib or placebo before FOLFOXIRI and bevacizumab. The cancers had proficient mismatch repair or were microsatellite stable. The main analysis included 296 people after the war in Ukraine disrupted data collection.\n\nBoth measures of severe neutropenia favoured trilaciclib. The trial ended early when measures of cancer control favoured placebo. There were too few deaths for the planned overall survival analysis.",
};
const leap = {
  asOf, cancers: ["advanced-recurrent-endometrial-cancer"], drugs: ["lenvatinib", "pembrolizumab", "paclitaxel", "carboplatin"],
  links: links("NCT03884101", "PMC11936476"),
  tldr: "For advanced endometrial cancer with working DNA mismatch repair, the trial could not show that starting with lenvatinib and pembrolizumab controlled cancer longer or preserved survival as well as chemotherapy.",
  summary: "LEAP-001 compared lenvatinib and pembrolizumab with paclitaxel and carboplatin in 842 people with advanced or recurrent endometrial cancer. Of these, 642 had tumours with proficient mismatch repair.\n\nIn that group the combination missed the trial’s targets for longer progression-free survival and for ruling out an unacceptable loss of overall survival. More people stopped at least one drug because of treatment-related side effects with the combination.",
};
const field = {
  asOf, terms: ["actinic-keratosis"], technologies: ["photodynamic-therapy-lasers"],
  links: links("NCT01966120", "PMC12291023"),
  tldr: "More people had all treated patches of sun-damaged skin clear and stay clear for a year with aminolevulinic acid gel and red light than with placebo gel and the same light.",
  summary: "The trial treated a field of mild to moderate actinic keratoses on the face or scalp. Participants had one or two sessions of photodynamic therapy. The initial assessment took place 12 weeks after the last session.\n\nThe follow-up report combined initial clearance with the chance of staying clear. The researchers also counted recurrences separately among people and lesions that had already cleared.",
};

export const trialsPool501: TrialInput[] = [
  {
    ...preserve, kind: "trial", id: "preserve-1", name: "PRESERVE 1", nct: "NCT04607668",
    phase: "3", status: "mixed", enrolled: 326, setting: "First-line treatment of unresectable metastatic colorectal cancer",
    result: "Trilaciclib reduced severe neutropenia, but tumour response and progression-free survival favoured placebo.",
    keyPapers: ["paper-preserve-1"],
  },
  {
    ...leap, kind: "trial", id: "leap-001", name: "LEAP-001", aka: ["ENGOT-en9"], nct: "NCT03884101",
    phase: "3", status: "negative", enrolled: 842, setting: "First-line treatment of advanced or recurrent endometrial cancer",
    result: "Neither primary endpoint met its statistical criterion in the mismatch repair-proficient population.",
    keyPapers: ["paper-leap-001"],
  },
  {
    ...field, kind: "trial", id: "ala-ak-ct007", name: "ALA-AK-CT007", nct: "NCT01966120",
    phase: "3", status: "completed", enrolled: 87, setting: "Field treatment of actinic keratoses on the face or scalp",
    result: "Initial clearance followed by sustained clearance at one year was more frequent with active gel.",
    keyPapers: ["paper-ala-ak-ct007-follow-up"],
  },
];

export const papersPool501: PaperInput[] = [
  {
    ...preserve, kind: "paper", id: "paper-preserve-1", name: "Trilaciclib before chemotherapy and bevacizumab in metastatic colorectal cancer",
    journal: "JNCI Cancer Spectrum", year: 2025, authors: "Lenz HJ, Liu T, et al.",
    pmid: "39579142", doi: "10.1093/jncics/pkae116", reading: reading("PMC11708780"),
    paperType: "rct", studyRole: "primary-report", trials: ["preserve-1"], registrations: [registry("NCT04607668")],
    findings: ["Severe neutropenia during induction affected 2 of 149 people with trilaciclib and 29 of 147 with placebo.",
      "Among people assessed for response, 41.6% responded with trilaciclib and 57.1% with placebo."],
    whatItMeans: "Protecting blood cells came with poorer cancer control in this particular regimen.",
    caveats: ["The trial stopped early. Only 277 people could be assessed for tumour response.",
      "Some counts and percentages in the safety table disagree, including those for low white blood cell counts. The overall severe side-effect figures come from the results text."],
  },
  {
    ...leap,
    links: [...leap.links, { label: "LEAP-001 protocol, amendment 7, section 9.4", url: "https://cdn.clinicaltrials.gov/large-docs/01/NCT03884101/Prot_SAP_000.pdf#page=126" }],
    kind: "paper", id: "paper-leap-001", name: "First-line lenvatinib and pembrolizumab compared with chemotherapy in advanced endometrial cancer",
    journal: "Journal of Clinical Oncology", year: 2025, authors: "Marth C, Moore RG, et al.",
    pmid: "39591551", doi: "10.1200/JCO-24-01326", reading: reading("PMC11936476"),
    paperType: "rct", studyRole: "primary-report", trials: ["leap-001"], registrations: [registry("NCT03884101")],
    analysisTiming: { dataCutoff: "2023-10-02" },
    findings: ["With proficient mismatch repair, median overall survival was 30.9 months with lenvatinib and pembrolizumab and 29.4 months with chemotherapy.",
      "Treatment-related side effects of grade 3 or higher affected 331 of 420 and 274 of 411 treated participants, respectively."],
    whatItMeans: "The results leave uncertainty about replacing first-line chemotherapy in this population.",
    caveats: ["The later progression analysis was descriptive. The trial could not establish differences by tumour subtype. The public protocol counts progression-free and overall survival from randomisation. This amendment postdates the final data cutoff. We could not compare it with the journal’s protocol attachment."],
  },
  {
    asOf, kind: "paper", id: "paper-aspen-neuropathy", name: "Peripheral neuropathy during treatment for Waldenström macroglobulinaemia in ASPEN",
    journal: "Blood Advances", year: 2025, authors: "Heyman BM, Opat SS, et al.",
    pmid: "39626287", doi: "10.1182/bloodadvances.2024014115", reading: reading("PMC11869863"),
    paperType: "rct", studyRole: "secondary-analysis", trials: ["aspen-wm"], registrations: [registry("NCT03053440")],
    analysisTiming: { dataCutoff: "2022-06-21" }, cancers: ["waldenstrom"], drugs: ["zanubrutinib", "ibrutinib"],
    links: links("NCT03053440", "PMC11869863"),
    tldr: "Nerve symptoms went away in 35 of 49 people who had them at the start of treatment for Waldenström macroglobulinaemia.",
    summary: "Researchers looked back at people in ASPEN whose doctors linked their nerve symptoms to Waldenström macroglobulinaemia. They included both the randomised comparison of zanubrutinib with ibrutinib and a separate group that received zanubrutinib alone.\n\nPeople whose cancer responded were more likely to report relief. In some people nerve symptoms cleared before the cancer response.",
    findings: ["The median time to symptom resolution was 10.1 months.", "People whose symptoms resolved reported better physical functioning at the final assessment than at baseline."],
    whatItMeans: "This analysis describes symptom relief during treatment. It cannot establish which drug works better for nerve symptoms.",
    caveats: ["This was a small ad hoc analysis. The trial did not require a neurologist’s diagnosis or electrical tests of nerve function."],
  },
  {
    ...field, kind: "paper", id: "paper-ala-ak-ct007-follow-up", name: "Sustained clearance of actinic keratoses after field photodynamic therapy",
    journal: "Journal of the European Academy of Dermatology and Venereology", year: 2025, authors: "Reinhold U, Philipp-Dormston WG, et al.",
    pmid: "39666443", doi: "10.1111/jdv.20452", reading: reading("PMC12291023"),
    paperType: "rct", studyRole: "updated-analysis", trials: ["ala-ak-ct007"],
    registrations: [registry("NCT01966120"), { registry: "EudraCT", id: "2013-002510-12" }],
    findings: ["The estimated chance of complete clearance lasting a year was 57.4% with active gel and 20.0% with placebo.",
      "Four people in the active gel group and none in the placebo group developed new lesions in the treated area.",
      "Among initial complete responders, 18 of 49 and 1 of 7 respectively had a recurrence by one year."],
    whatItMeans: "The chance of clearing all lesions and staying clear depends heavily on the initial response.",
    caveats: ["Only seven placebo recipients entered follow-up completely clear. Several lesions could belong to one person. The study did not establish whether treatment prevents skin cancer."],
  },
];
