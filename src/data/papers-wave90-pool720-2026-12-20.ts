import type { PaperInput } from "@/lib/schema";

const asOf = "2026-12-20";

export const papersWave90Pool720: PaperInput[] = [
  {
    id: "paper-baum-177lu-fap-2286-ptrt-jnm-2022",
    kind: "paper",
    paperType: "observational",
    name: "Feasibility, Biodistribution, and Preliminary Dosimetry in Peptide-Targeted Radionuclide Therapy of Diverse Adenocarcinomas Using 177Lu-FAP-2286: First-in-Humans Results",
    authors: "Baum RP, Schuchardt C, Singh A, et al.",
    journal: "Journal of Nuclear Medicine",
    year: 2022,
    asOf,
    pmid: "34168013",
    doi: "10.2967/jnumed.120.259192",
    studyRole: "primary-report",
    participants: 11,
    cancers: ["pancreatic", "breast-hr-positive", "breast-her2-positive", "ovarian", "colorectal", "metastatic-cancer"],
    targets: ["fap"],
    technologies: ["radioligand-therapy", "fapi-pet"],
    reading: {
      version: "published",
      source: "PubMed Central",
      pmcid: "PMC8978187",
      url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC8978187/",
      accessed: asOf,
    },
    links: [
      { label: "Journal of Nuclear Medicine", url: "https://doi.org/10.2967/jnumed.120.259192" },
      { label: "PubMed 34168013", url: "https://pubmed.ncbi.nlm.nih.gov/34168013/" },
      { label: "Full text", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC8978187/" },
    ],
    tldr: "In a first-in-humans compassionate-use series of 11 patients with progressive metastatic adenocarcinomas (5 pancreas, 4 breast, 1 ovary, 1 rectum), 177Lu-FAP-2286 peptide-targeted radionuclide therapy (mean 5.8 GBq) produced long tumour retention and no grade 4 adverse events; 3 patients had grade 3 events (1 pancytopenia, 1 leukocytopenia, 1 pain flare-up), 3 reported a pain response, and 2 had RECIST 1.1 stable disease while 9 progressed at 6 to 8 weeks.",
    summary:
      "Baum and colleagues reported the first-in-humans retrospective compassionate-use experience of 177Lu-FAP-2286 peptide-targeted radionuclide therapy (PTRT) at Zentralklinik Bad Berka in 11 patients with progressive metastatic adenocarcinomas of the pancreas (n = 5), breast (n = 4), ovary (n = 1), or rectum (n = 1). Eligibility required pretherapeutic confirmation of fibroblast activation protein (FAP) expression with a tumour-to-liver SUV ratio greater than 3 on 68Ga-FAP-2286 (n = 9) or 68Ga-FAPI-04 (n = 2) PET/CT. One patient received 1 cycle, 9 received 2 cycles, and 1 received 3 cycles, at a mean administered activity of 5.8 ± 2.0 GBq (range, 2.4 to 9.9 GBq).\n\nMean absorbed doses were 0.07 ± 0.02 Gy/GBq (range, 0.04 to 0.1 Gy/GBq) to the whole body, 1.0 ± 0.6 Gy/GBq (range, 0.4 to 2.0 Gy/GBq) to the kidneys, 0.05 ± 0.02 Gy/GBq (range, 0.03 to 0.09 Gy/GBq) to red marrow, and 3.0 ± 2.7 Gy/GBq (range, 0.5 to 10.6 Gy/GBq) in bone metastases (n = 13 lesions; effective half-life 44 ± 25 h). No immediate pharmacologic reactions or grade 4 adverse events occurred. Grade 3 adverse events occurred in 3 of 11 patients: 1 pancytopenia after cycle 3 (patient 8), 1 leukocytopenia worsening from preexisting grade 2 (patient 6), and 1 abdominal pain flare-up after cycle 2 (patient 2). New anemia (grade 1 or 2) occurred in 3 patients.\n\nThree patients (patients 4, 5, and 6) reported pain relief after treatment. On RECIST 1.1 evaluation 6 to 8 weeks after the first PTRT cycle, 2 patients (patients 8 and 9, both with breast cancer) had stable disease and 9 of 11 had progressive disease, with no objective responses. Six patients died from disease progression 2 to 8 months after initial PTRT, 1 died from suicide, and 1 died from bronchopneumonia; 3 patients (patients 6, 8, and 9) were alive as of May 2021.",
    findings: [
      "No grade 4 adverse events were observed among 11 treated patients; grade 3 adverse events occurred in 3 of 11 patients (1 pancytopenia, 1 leukocytopenia, and 1 abdominal pain flare-up), and new grade 1 or 2 anemia occurred in 3 of 11 patients.",
      "Mean absorbed radiation doses were 0.07 ± 0.02 Gy/GBq (whole body), 1.0 ± 0.6 Gy/GBq (kidneys), 0.05 ± 0.02 Gy/GBq (red marrow), and 3.0 ± 2.7 Gy/GBq across 13 bone metastases.",
      "At 6 to 8 weeks after the first PTRT cycle, RECIST 1.1 showed stable disease in 2 of 11 patients and progressive disease in 9 of 11 patients (no objective responses); 3 of 11 patients reported a pain response.",
      "Six of 11 patients died from disease progression 2 to 8 months after initial PTRT, 1 died from suicide, 1 died from bronchopneumonia, and 3 remained alive as of May 2021.",
    ],
    whatItMeans:
      "This first-in-humans compassionate-use series shows that 177Lu-FAP-2286 binds FAP-positive metastases with sustained tumour retention and manageable short-term toxicity, but disease progression was frequent in this heavily pretreated end-stage cohort and prospective dose-escalation trials are required.",
    caveats: [
      "Small, retrospective, single-centre compassionate-use series (n = 11) across four heterogeneous adenocarcinoma types with no control arm.",
      "Not a formal dose-escalation trial; administered radioactivity (2.4 to 9.9 GBq) and cycle number (1 to 3 cycles) were individualised based on clinical status, baseline cytopenias, and renal function.",
      "Several patients had preexisting cytopenias, diffuse bone marrow involvement, or recent systemic or radionuclide therapies, making toxicity attribution observational.",
      "Supplemental Tables 1 to 9 referenced in the article were not included in the PMC JATS package and were not verified.",
    ],
  },
  {
    id: "paper-dum-trop2-tma-18563-tumors-pathobiology-2022",
    kind: "paper",
    paperType: "observational",
    name: "Trophoblast Cell Surface Antigen 2 Expression in Human Tumors: A Tissue Microarray Study on 18,563 Tumors",
    authors: "Dum D, Taherpour N, Menz A, et al.",
    journal: "Pathobiology",
    year: 2022,
    asOf,
    pmid: "35477165",
    doi: "10.1159/000522206",
    studyRole: "primary-report",
    participants: 18563,
    cancers: ["tnbc", "breast-hr-positive", "urothelial", "colorectal", "gastric", "pancreatic", "ovarian", "prostate", "thyroid", "rcc"],
    targets: ["trop2"],
    technologies: ["histopathology-ihc"],
    reading: {
      version: "published",
      source: "PubMed Central",
      pmcid: "PMC9393818",
      url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC9393818/",
      accessed: asOf,
    },
    links: [
      { label: "Pathobiology", url: "https://doi.org/10.1159/000522206" },
      { label: "PubMed 35477165", url: "https://pubmed.ncbi.nlm.nih.gov/35477165/" },
      { label: "Full text", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC9393818/" },
      { label: "Published erratum (Pathobiology 2023)", url: "https://doi.org/10.1159/000526108" },
    ],
    tldr: "In a tissue microarray immunohistochemistry study of 18,563 human tumours across 150 tumour categories (16,024 analyzable), TROP2 was detectable in 60.5% of tumours (28.3% strong) and in 84 of 86 epithelial tumour entities (97.7%), with tumour-type-dependent links to stage, grade, and nodal metastasis.",
    summary:
      "Dum and colleagues evaluated trophoblast cell surface antigen 2 (TROP2) protein expression by immunohistochemistry (monoclonal rabbit antibody MSVA-733R, validated against polyclonal goat antibody AF650 on 608 normal tissue samples from 76 normal tissue types) across tissue microarrays containing 18,563 primary human tumours from 150 tumour types and subtypes. Overall, 16,024 of 18,563 tumour samples (86.3%) were interpretable.\n\nDetectable TROP2 immunostaining occurred in 9,691 of 16,024 analyzable tumours (60.5%), comprising 2,259 (14.1%) weak, 2,899 (18.1%) moderate, and 4,533 (28.3%) strong positivity. Across 150 tumour categories, 109 (72.6%) showed detectable TROP2 expression; among 86 epithelial tumour entities, 84 (97.7%) were TROP2-positive. High rates of strong positivity were observed in invasive breast carcinoma of no special type (58.3% of 1,594 analyzable), muscle-invasive urothelial carcinoma pT2–4 G3 (75.6% of 587), and pancreatic ductal adenocarcinoma (50.4% of 383), as well as squamous cell carcinomas and prostate adenocarcinomas.\n\nClinicopathological associations were tumour-type dependent. High TROP2 expression was associated with nodal metastasis in colorectal adenocarcinoma (p < 0.0001), gastric adenocarcinoma (p = 0.0246), and papillary thyroid carcinoma (p = 0.0013), and with advanced pT stage (p = 0.0069), venous invasion (p = 0.0012), and lymphatic invasion (p < 0.0001) in colorectal adenocarcinoma. Conversely, lower TROP2 expression was associated with higher pT stage (p = 0.0024), higher grade (p < 0.0001), and triple-negative receptor status (p = 0.001) in breast carcinoma of no special type, advanced stage in urothelial carcinoma (p < 0.0001), and higher Fuhrmann grade (p < 0.0001) and pT stage (p = 0.0009) in papillary renal cell carcinoma.",
    findings: [
      "TROP2 immunostaining was detectable in 60.5% (9,691 of 16,024) of analyzable human tumours, including 28.3% (4,533 of 16,024) with strong positivity, and in 97.7% (84 of 86) of epithelial tumour categories.",
      "Strong TROP2 positivity was frequent in pT2–4 G3 urothelial carcinoma (75.6%, n = 587), invasive breast carcinoma of no special type (58.3%, n = 1,594), and pancreatic ductal adenocarcinoma (50.4%, n = 383).",
      "In breast carcinoma of no special type, triple-negative tumours (n = 158) had 54.4% strong and 20.3% weak TROP2 staining versus 57.8% strong and 9.0% weak in non-triple-negative tumours (n = 858; chi-square p = 0.001); strong staining also declined from grade G1 (74.4%) to G3 (52.2%; p < 0.0001).",
      "Higher TROP2 staining was associated with nodal metastasis (pN+) in colon adenocarcinoma (p < 0.0001), papillary thyroid carcinoma (p = 0.0013), and gastric carcinoma (p = 0.0246), whereas lower TROP2 staining was associated with higher pT stage in papillary renal cell carcinoma (p = 0.0009) and advanced stage in urothelial carcinoma (p < 0.0001).",
    ],
    whatItMeans:
      "TROP2 is expressed across almost all epithelial cancer types, supporting broad biological plausibility for anti-TROP2 antibody-drug conjugates beyond breast and urothelial cancers, although immunohistochemistry intensity alone does not establish clinical treatment efficacy.",
    caveats: [
      "Retrospective pathology tissue microarray study using a single 0.6 mm tissue core per tumour, which may miss intratumoural heterogeneity; 13.7% of arrayed tumours (2,539 of 18,563) were non-interpretable.",
      "Although Material and Methods mention clinical follow-up data for subsets of breast (n = 877), kidney (n = 850), and bladder (n = 254) cancer patients and Kaplan-Meier/log-rank methods, no survival outcomes or Kaplan-Meier results are reported in the published main text or tables.",
      "Reported Table 2 p-values are omnibus chi-square tests across four ordered TROP2 staining categories (negative, weak, moderate, strong) without multiplicity adjustment.",
      "A published erratum (Pathobiology 2023;90(1):69-70; PMID 37497985; doi:10.1159/000526108) corrected an outdated Introduction sentence describing the FDA-approved sacituzumab govitecan indication in metastatic TNBC; it did not alter any TMA results or analyses.",
    ],
  },
];
