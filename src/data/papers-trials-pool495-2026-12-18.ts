import type { PaperInput, TrialInput } from "@/lib/schema";

const asOf = "2026-12-18";
const api = "paper-api-cat-anticoagulation-decisions-2026";
const transform = "paper-transform-1-navitoclax-myelofibrosis-2026";
const deauville = "paper-hd18-hd21-deauville-pet-2026";
const chart = "paper-chart-rezvilutamide-toxicity-2026";

const registry = (id: string) => ({ label: "ClinicalTrials.gov " + id, url: "https://clinicaltrials.gov/study/" + id });
function source(pmid: string, pmcid: string, doi: string, ids: string[], primary = false) {
  const url = "https://pmc.ncbi.nlm.nih.gov/articles/" + pmcid + "/";
  return {
    kind: "paper", asOf, year: 2026, pmid, doi,
    reading: { version: "published", source: "PubMed Central", pmcid, url, accessed: asOf },
    registrations: ids.map(id => ({
      registry: "ClinicalTrials.gov", id, url: registry(id).url,
      relation: primary ? "primary-study" as const : "parent-trial" as const,
    })),
    links: [{ label: "Full text", url }, { label: "Journal article", url: "https://doi.org/" + doi },
      { label: "PubMed", url: "https://pubmed.ncbi.nlm.nih.gov/" + pmid + "/" }, ...ids.map(registry)],
  } satisfies Partial<PaperInput>;
}

export const trialsPool495: TrialInput[] = [
  {
    id: "api-cat", kind: "trial", name: "API-CAT", asOf, phase: "3", nct: "NCT03692065",
    sponsor: "Assistance Publique - Hôpitaux de Paris", enrolled: 1766, design: "non-inferiority",
    setting: "Active cancer with a venous blood clot after at least six months of anticoagulation",
    tldr: "This trial tested whether a lower dose of apixaban could prevent another blood clot in people with cancer.",
    summary: "Participants took either a reduced or full dose of apixaban for a further year. Researchers also recorded what doctors prescribed when the study treatment ended, before anyone knew the results.",
    arms: [
      { name: "Reduced-dose apixaban", role: "experimental", regimen: [{ agent: "Apixaban", drugId: "apixaban", dose: "2.5 mg", schedule: "Twice daily" }] },
      { name: "Full-dose apixaban", role: "active-comparator", regimen: [{ agent: "Apixaban", drugId: "apixaban", dose: "5 mg", schedule: "Twice daily" }] },
    ],
    drugs: ["apixaban"], keyPapers: [api], links: [registry("NCT03692065"), { label: "Prescribing analysis", url: "https://doi.org/10.1093/ehjcvp/pvag046" }],
  },
  {
    id: "transform-1-mf", kind: "trial", name: "TRANSFORM-1", asOf, phase: "3", nct: "NCT04472598",
    sponsor: "AbbVie", enrolled: 252, yearReported: 2026, status: "positive",
    setting: "Myelofibrosis with an enlarged spleen and no previous JAK inhibitor",
    tldr: "Adding navitoclax to ruxolitinib shrank the spleen in more people with myelofibrosis. The trial found no clear extra relief from symptoms.",
    summary: "The trial compared navitoclax with placebo alongside ruxolitinib. Scans showed a spleen response more often with navitoclax, but low platelet and neutrophil counts were also more common.",
    arms: [
      { name: "Navitoclax plus ruxolitinib", n: 125, role: "experimental", regimen: [{ agent: "Navitoclax", drugId: "navitoclax" }, { agent: "Ruxolitinib", drugId: "ruxolitinib" }] },
      { name: "Placebo plus ruxolitinib", n: 127, role: "placebo-comparator", regimen: [{ agent: "Placebo" }, { agent: "Ruxolitinib", drugId: "ruxolitinib" }] },
    ],
    outcomes: [{ endpoint: "Spleen volume reduction of at least 35% at week 24", primary: true, unit: "percent",
      arms: [{ name: "Navitoclax plus ruxolitinib", n: 125, value: 63.2 }, { name: "Placebo plus ruxolitinib", n: 127, value: 31.5 }],
      p: "<0.0001", source: "https://doi.org/10.1182/blood.2025032360" }],
    cancers: ["myeloproliferative-neoplasms", "primary-myelofibrosis"], drugs: ["navitoclax", "ruxolitinib"], keyPapers: [transform],
    links: [registry("NCT04472598"), { label: "Primary report", url: "https://doi.org/10.1182/blood.2025032360" }],
  },
  {
    id: "chart-prostate", kind: "trial", name: "CHART (prostate cancer)", asOf, phase: "3", nct: "NCT03520478",
    sponsor: "Jiangsu HengRui Medicine Co., Ltd.", enrolled: 654,
    setting: "High-volume metastatic hormone-sensitive prostate cancer",
    tldr: "Researchers compared two medicines that block male hormones in people whose prostate cancer had spread widely.",
    summary: "Patients received either rezvilutamide or bicalutamide alongside treatment to lower testosterone. Researchers tracked progression on scans and how long people lived. A later analysis examined side effects in those who took rezvilutamide.",
    arms: [
      { name: "Rezvilutamide plus androgen deprivation", role: "experimental", regimen: [{ agent: "Rezvilutamide", drugId: "rezvilutamide" }, { agent: "Androgen deprivation" }] },
      { name: "Bicalutamide plus androgen deprivation", role: "active-comparator", regimen: [{ agent: "Bicalutamide", drugId: "bicalutamide" }, { agent: "Androgen deprivation" }] },
    ],
    drugs: ["rezvilutamide", "bicalutamide"], cancers: ["prostate"], keyPapers: [chart, "paper-wang-chart-pros-sttt-2024"],
    links: [registry("NCT03520478"), { label: "Side effect analysis", url: "https://doi.org/10.1186/s12916-026-04985-8" }, { label: "Patient-reported outcomes", url: "https://doi.org/10.1038/s41392-024-02064-z" }],
  },
];

export const papersPool495: PaperInput[] = [
  {
    ...source("42361291", "PMC13593204", "10.1093/ehjcvp/pvag046", ["NCT03692065"]),
    id: api, name: "Blood thinner prescriptions after extended treatment for cancer-associated clots in API-CAT",
    journal: "European Heart Journal - Cardiovascular Pharmacotherapy", authors: "Mahé I, Happe F, Monreal M, et al.",
    paperType: "observational", studyRole: "secondary-analysis", trials: ["api-cat"], drugs: ["apixaban"], participants: 1458,
    tldr: "Doctors continued blood thinners for most patients when study treatment ended. Their choice of dose varied.",
    summary: "Doctors recorded their decisions before they knew the trial results. They stopped blood thinners more often when patients left treatment early than when patients finished the planned year.",
    sampleFlow: [{ stage: "Randomised", n: 1766 }, { stage: "Received study treatment", n: 1751,
      excluded: [{ reason: "Died during the study", n: 273 }, { reason: "Other missing decisions", n: 20 }] }, { stage: "Recorded decision", n: 1458 }],
    findings: ["Doctors stopped anticoagulation for 198 of 1,458 people and continued it for 1,260.",
      "Among those continuing, 790 received a full dose and 465 a reduced dose. Five doses were unknown."],
    whatItMeans: "These choices show how doctors managed uncertainty about longer treatment.",
    caveats: ["The analysis describes prescribing decisions. It cannot show who can safely stop treatment. Some breakdowns appear only in graphs."],
  },
  {
    ...source("42378247", "PMC13675902", "10.1182/blood.2025032360", ["NCT04472598"], true),
    id: transform, name: "Navitoclax with ruxolitinib for myelofibrosis in TRANSFORM-1",
    journal: "Blood", authors: "Pemmaraju N, Mead AJ, Somervaille TCP, et al.", paperType: "rct", studyRole: "primary-report",
    trials: ["transform-1-mf"], cancers: ["myeloproliferative-neoplasms", "primary-myelofibrosis"], drugs: ["navitoclax", "ruxolitinib"],
    participants: 252, analysisTiming: { medianFollowUpMonths: 20.3 },
    tldr: "Adding navitoclax to ruxolitinib helped shrink enlarged spleens. It also caused more low blood counts, and the trial found no clear extra symptom relief.",
    summary: "Adults with myelofibrosis received ruxolitinib with either navitoclax or placebo. The researchers measured spleen size on scans and asked patients how their symptoms changed. These measures gave different answers.",
    sampleFlow: [{ stage: "Randomised", n: 252 }, { stage: "Received navitoclax or placebo", n: 249 }],
    findings: ["At week 24, spleen volume fell by at least 35% in 79 of 125 people with navitoclax and 40 of 127 with placebo.",
      "Average symptom scores fell by 10.2 and 11.6 points respectively. The difference was not statistically significant.",
      "Grade 3 or 4 adverse events affected 112 of 124 people with navitoclax and 99 of 125 with placebo."],
    whatItMeans: "A smaller spleen did not establish that people felt better or lived longer with navitoclax.",
    caveats: ["Formal testing stopped after the symptom comparison. Later comparisons are exploratory. Some subgroup results appear only in plots.",
      "The report gives inconsistent serious thrombocytopenia counts and prints reversed confidence limits for the difference in physical functioning."],
  },
  {
    ...source("42379221", "PMC13578970", "10.1182/bloodadvances.2026019712", ["NCT00515554", "NCT02661503"]),
    id: deauville, name: "Deauville score 5a on interim scans in advanced classic Hodgkin lymphoma in HD18 and HD21",
    journal: "Blood Advances", authors: "Leiders S, Ufton D, Kaul H, et al.", paperType: "observational", studyRole: "biomarker-substudy",
    trials: ["hd18", "hd21"], cancers: ["hodgkin-lymphoma"],
    tldr: "A small group had high tracer uptake on a scan after two cycles of chemotherapy. Their lymphoma was more likely to progress.",
    summary: "In a post hoc analysis, the researchers rescored scans from two trials. A Deauville score of 5a meant uptake above twice the liver level without new lesions. They measured progression-free survival from the interim scan.",
    cohorts: [
      { name: "Standard treatment after amendment", from: "HD18", role: "reanalysis", n: 639, description: "Within the larger HD18 cohort, six cycles of escalated BEACOPP" },
      { name: "Intention-to-treat cohort with evaluable scans", from: "HD18", role: "reanalysis", n: 1745 },
      { name: "Escalated BEACOPP with evaluable scans", from: "HD21", role: "reanalysis", n: 568 },
      { name: "BrECADD with evaluable scans", from: "HD21", role: "reanalysis", n: 560 },
    ],
    findings: ["In the main group, 39 of 639 had a score of 5a. Compared with scores 1 to 3, the hazard ratio for progression or death was 3.00 (95% confidence interval 1.25 to 7.23).",
      "The comparison with score 4 alone was less precise. The hazard ratio was 1.31 (95% confidence interval 0.52 to 3.30)."],
    whatItMeans: "The scan may help identify people at higher risk. The study cannot tell whether changing treatment on this basis would help.",
    caveats: ["Some scans lacked measurements. The table headings count larger groups than the evaluable scan sets. The authors give no model-specific sample sizes.",
      "The text and table differ for score 4 versus scores 1 to 3 in the main group. Deaths were few and two survival models failed to converge. The BrECADD comparison includes a new lesion category."],
  },
  {
    ...source("42380973", "PMC13587290", "10.1186/s12916-026-04985-8", ["NCT03520478"]),
    id: chart, name: "Liver changes, blood fats and weight gain during rezvilutamide treatment in CHART",
    journal: "BMC Medicine", authors: "Wu JL, Jiang SS, Luo H, et al.", paperType: "observational", studyRole: "secondary-analysis",
    trials: ["chart-prostate"], cancers: ["prostate"], drugs: ["rezvilutamide"], participants: 323,
    tldr: "The researchers observed longer survival in people who developed higher blood fats or gained weight during treatment. The study cannot show that these changes helped them.",
    summary: "The authors looked back at patients with widespread hormone-sensitive prostate cancer who took rezvilutamide with androgen deprivation. They compared people who developed side effects during treatment with those who did not.",
    sampleFlow: [{ stage: "Enrolled in the trial", n: 654 }, { stage: "Assigned rezvilutamide", n: 326 }, { stage: "Received rezvilutamide after withdrawals and treatment switches", n: 323 }],
    findings: ["Liver changes affected 79 of 323 patients. The authors found no clear association with survival or quality of life.",
      "Blood fat changes or weight gain affected 183 of 323 patients. The association with longer survival did not hold clearly for severe changes alone.",
      "Quality of life improved more from baseline in the group with severe blood fat changes or weight gain. The authors found no clear difference when they included all grades."],
    whatItMeans: "Longer treatment gives side effects more time to appear. The findings cannot show that a side effect predicts benefit for an individual.",
    caveats: ["The authors chose these comparisons after the trial began. All tests were nominal. Treatment duration and other health differences could explain the findings.",
      "The reported liver toxicity percentage differs from the count divided by the treated total. The additional files were unavailable in the article text. Some results appear only in plots."],
  },
];
