import type { PaperInput } from "@/lib/schema";

export const papersWave79Pool446: PaperInput[] = [
  {
    kind: "paper", id: "paper-munzur-clonal-haematopoiesis-2025", asOf: "2026-12-17",
    name: "Clonal hematopoiesis in metastatic urothelial and renal cell carcinoma",
    authors: "Munzur AD, Bacon JVW, Fishbein F, et al.", journal: "npj Precision Oncology", year: 2025,
    doi: "10.1038/s41698-025-00965-y", pmid: "40514379", paperType: "observational", studyRole: "primary-report",
    links: [
      { label: "Full text and supplementary figures", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC12166084/" },
      { label: "PubMed", url: "https://pubmed.ncbi.nlm.nih.gov/40514379/" },
    ],
    cancers: ["urothelial", "rcc"], pathways: ["clonal-haematopoiesis"], technologies: ["liquid-biopsy"], terms: ["ctdna"],
    tldr: "A blood test can pick up genetic changes from blood cells that look like changes from a tumour. Testing white blood cells from the same blood draw helped tell them apart.",
    summary: "Researchers compared DNA in plasma with DNA in white blood cells from people with metastatic urothelial or kidney cancer. They found groups of blood cells with shared mutations, called clonal haematopoiesis, in 219 of 299 people. The blood cells sometimes carried changes in the same genes as the cancer. Fragment length alone could rarely identify the source of an individual change.",
    participants: 299,
    cohorts: [
      { name: "British Columbia genitourinary cancer biobank", role: "study-cohort", n: 299, unit: "patients",
        period: "January 2017 to May 2023", dataType: "Matched plasma and white blood cell DNA",
        subgroups: [{ label: "Metastatic urothelial carcinoma", n: 115 }, { label: "Metastatic renal cell carcinoma", n: 184 }] },
    ],
    studyDesign: { allocation: { method: "non-randomized", designType: "cohort" }, sampleSize: { prespecified: false } },
    analysisStatus: { prespecified: false, note: "Retrospective analysis of banked blood samples." },
    biomarkerDefinitions: [
      { name: "Clonal haematopoiesis", method: "Error-corrected targeted sequencing", specimen: "Matched plasma and white blood cell DNA",
        timepoint: "Baseline blood draw", positivity: "Variant present in both samples with a white blood cell variant allele frequency of at least 0.25%." },
      { name: "Circulating tumour DNA", method: "Targeted sequencing of matched samples", timepoint: "Baseline blood draw",
        positivity: "Somatic mutation detected in plasma without independent detection in white blood cells." },
    ],
    endpoints: [
      { name: "Overall survival", endpointType: "clinical", definedBy: "retrospective", clockStart: "Baseline blood collection", definition: "Time to death from any cause, with censoring at last follow-up." },
      { name: "Severe immune-related adverse events", endpointType: "safety", population: "Renal cell carcinoma", assessmentWindow: "During systemic treatment" },
    ],
    safetyReporting: { status: "tabulated", note: "The Results report severe immune-related events in 49 of 161 people. Table 1 lists 112 with events and 49 without. The true count is unclear." },
    findings: [
      "In 25 of 115 people with urothelial cancer and 68 of 184 with kidney cancer, the test detected blood cell clones without detectable tumour DNA.",
      "The researchers found no clear association between clonal haematopoiesis and survival in either cancer. Detectable tumour DNA was associated with shorter survival.",
      "Among 41 people with urothelial cancer who gave further samples, the largest changes in mutation frequency occurred in three people with PPM1D mutations who received platinum chemotherapy between samples.",
    ],
    whatItMeans: "Checking white blood cells can help a laboratory decide which changes in a blood sample came from the tumour. The study did not test whether using that information to choose treatment improved survival.",
    caveats: [
      "The researchers looked back at a biobank. Patients differed in age, prior treatment and when they gave blood.",
      "Some survival intervals have their limits printed in reverse order. The panel labels and caption in Supplementary Figure 11 disagree about which groups appear first. The extracted comparisons follow the labels and numbers at risk in each panel.",
      "The first-line survival plots and the baseline table count different numbers of patients. The paper does not give separate sample sizes for every fitted model.",
    ],
    studyLimitations: [{ kind: "retrospective" }, { kind: "hypothesis-generating" }],
  },
  {
    kind: "paper", id: "paper-mitchell-chemotherapy-normal-blood-2025", asOf: "2026-12-17",
    name: "The long-term effects of chemotherapy on normal blood cells",
    authors: "Mitchell E, Pham MH, Clay A, et al.", journal: "Nature Genetics", year: 2025,
    doi: "10.1038/s41588-025-02234-x", pmid: "40596443", paperType: "translational", studyRole: "primary-report",
    links: [
      { label: "Full text and supplementary material", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC12283364/" },
      { label: "PubMed", url: "https://pubmed.ncbi.nlm.nih.gov/40596443/" },
    ],
    pathways: ["clonal-haematopoiesis"],
    tldr: "Some people had more DNA changes than expected for their age in the cells that make their blood after chemotherapy. The patterns varied by drug and type of blood cell.",
    summary: "Researchers read the DNA of normal blood cells from 23 people treated with chemotherapy and compared it with samples from nine healthy people. They also traced how groups of cells with a common ancestor grew over time. In two people treated decades earlier, several groups of cells carrying changes in a gene involved in the response to DNA damage had expanded.",
    participants: 23,
    cohorts: [
      { name: "People treated with chemotherapy", role: "study-cohort", n: 23, unit: "donors", composition: "Blood cancers and solid tumours, ages 3 to 80 years",
        description: "The researchers sequenced 189 colonies grown from individual blood stem and progenitor cells. The subsets for the two further analyses can overlap.",
        subgroups: [{ label: "Detailed family trees of blood cells", n: 6 }, { label: "Sequencing of mature blood cells", n: 18 }] },
      { name: "Healthy people without chemotherapy exposure", role: "comparison", n: 9, unit: "donors", description: "The initial comparison used 90 blood stem and progenitor cell colonies." },
    ],
    studyDesign: { allocation: { method: "non-randomized", designType: "cohort" } },
    endpoints: [
      { name: "Number of single-base substitutions compared with age expectations", endpointType: "biomarker" },
      { name: "Patterns of mutations by treatment and blood cell type", endpointType: "biomarker" },
      { name: "Expansion of blood cell clones", endpointType: "biomarker" },
    ],
    findings: [
      "Blood stem and progenitor cells from 17 of 23 people had more single-letter DNA changes than expected for age. Six had no excess.",
      "The researchers found a pattern linked to fluorouracil or capecitabine in lymphocytes. They could not detect it in blood stem and progenitor cells or monocytes.",
      "In one person sampled a year apart, existing groups of cells carrying PPM1D mutations grew by about 50%. The researchers saw no new mutant groups.",
    ],
    whatItMeans: "Chemotherapy may favour the growth of blood cells that already carry mutations. This study cannot tell an individual how likely they are to develop a blood cancer.",
    caveats: [
      "Nineteen of the 23 people received several chemotherapy drugs. This makes it hard to separate the effects of each drug.",
      "The researchers studied detailed blood cell family trees in only six treated people. Two had first received chemotherapy decades earlier.",
    ],
    studyLimitations: [{ kind: "small-sample" }, { kind: "regimen-generalizability" }],
  },
];
