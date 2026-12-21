import type { PaperInput } from "@/lib/schema";

const asOf = "2026-12-20";
const paperLink = (pmid: string) => ({ label: `PubMed ${pmid}`, url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/` });

export const papersWave90Pool724: PaperInput[] = [
  {
    kind: "paper",
    id: "paper-seyfried-ketogenic-idh1-glioblastoma-2021",
    name: "Ketogenic Metabolic Therapy, Without Chemo or Radiation, for the Long-Term Management of IDH1-Mutant Glioblastoma: An 80-Month Follow-Up Case Report",
    authors: "Seyfried TN, Shivane AG, Kalamian M, Maroon JC, Mukherjee P, Zuccoli G",
    journal: "Frontiers in Nutrition",
    year: 2021,
    asOf,
    paperType: "case-report",
    studyRole: "primary-report",
    pmid: "34136522",
    doi: "10.3389/fnut.2021.682243",
    participants: 1,
    cancers: ["glioblastoma"],
    technologies: ["mri"],
    reading: {
      version: "published",
      source: "PubMed Central",
      pmcid: "PMC8200410",
      url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC8200410/",
      accessed: asOf,
    },
    links: [
      { label: "Frontiers in Nutrition", url: "https://doi.org/10.3389/fnut.2021.682243" },
      paperLink("34136522"),
      { label: "Full text (PMC8200410)", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC8200410/" },
    ],
    tldr: "Single-patient case report of a young adult male diagnosed in 2014 with biopsy-confirmed IDH1 (R132H)-mutant, MGMT-unmethylated glioblastoma (WHO Grade 4) who declined standard chemoradiotherapy and steroids, self-administered ketogenic metabolic therapy targeting a Glucose Ketone Index near 2.0 or below, underwent awake debulking craniotomy 32 months after diagnosis, and remained alive at 80 months from diagnosis (over 1,400 days post-resection) with slow interval MRI progression and good quality of life except for occasional seizures.",
    summary:
      "Seyfried and colleagues reported an 80-month clinical follow-up of a young adult male diagnosed in August–September 2014 with an IDH1 (R132H)-mutant, ATRX-deficient, MGMT promoter-unmethylated glioblastoma (WHO Grade 4; MIB-1 index 4 to 6%) in the right inferior frontal lobe. Declining standard-of-care chemoradiotherapy and corticosteroids, the patient initiated a self-administered low-carbohydrate ketogenic diet (with MCT oil initially and later a time-restricted animal-based ketogenic diet with 20 hours/day fasting) aimed at maintaining a Glucose Ketone Index (GKI) near 2.0 or below.\n\nUsing the ABC/2 formula on serial MRI, the enhancing tumour grew slowly from 1.25 mL at diagnosis (August 2014) to 5.97 mL at the preoperative scan (April 2017) over a 32-month interval, corresponding to an estimated volume doubling time of 432 days. In April 2017 he underwent awake debulking craniotomy with gross complete removal of the contrast-enhancing component while the larger T2-hyperintense component remained untouched; pathology again showed IDH1 (R132H)-mutant glioblastoma with prominent microvascular proliferation and necrosis. A period of relaxed dietary adherence was associated with weight gain (to 89 kg), elevated GKI values (5 to 10), and interval progression on an October 2018 MRI, after which stricter carbohydrate elimination returned GKI values to 2.0 or below and BMI to 22.2 kg/m2 (72 kg). Seven additional MRI scans from December 2017 to March 2020 showed continued slow interval progression without noticeable vasogenic oedema. At the time of the report (April–May 2021), the patient remained alive at 80 months from diagnosis (over 1,400 days post-resection) with good quality of life apart from occasional tonic-clonic seizures managed with eslicarbazepine acetate.",
    findings: [
      "The patient remained alive at 80 months from initial diagnosis (over 1,400 days after awake debulking craniotomy in April 2017) without receiving chemotherapy or radiotherapy.",
      "Preoperative MRI tumour volume increased from 1.25 mL in August 2014 to 5.97 mL in April 2017 (32-month interval), with an estimated tumour volume doubling time of 432 days.",
      "Serial MRI scans from December 2017 to March 2020 demonstrated continued slow interval progression without noticeable vasogenic oedema while the patient maintained self-monitored GKI values near 2.0 or below during strict dietary adherence.",
    ],
    whatItMeans:
      "This single-patient case report documents prolonged survival and slow tumour growth in a young patient with an IDH1-mutant Grade 4 glioma managed with surgical debulking and self-administered ketogenic dietary therapy without chemoradiotherapy, but an uncontrolled N-of-1 observation in a favourably prognostic young, IDH1-mutant patient cannot establish dietary efficacy or guide treatment decisions in glioblastoma.",
    caveats: [
      "Single-patient (N = 1) uncontrolled case report with multiple favourable prognostic confounders, including young age at presentation, IDH1 (R132H) mutation, low MIB-1 index (4 to 6%), small initial tumour volume (1.25 mL), and gross removal of the contrast-enhancing component at debulking.",
      "The patient did not keep a food diary and concurrently used multiple supplements, breathing exercises, stress management, and antiepileptic medication, preventing isolation of any single dietary component; tumour progression continued slowly on serial MRI despite ketogenic therapy.",
      "The article prints conflicting ages at presentation: the Abstract and Discussion describe a 32-year-old man (his age at the 2021 report), whereas the Case Report states a 26-year-old male presented on August 16, 2014.",
      "The report classifies the tumour under the pre-2021 WHO terminology as IDH1-mutant glioblastoma (WHO Grade 4); no controlled clinical trial evidence is presented in this paper.",
    ],
  },
  {
    kind: "paper",
    id: "paper-hensley-metabolic-heterogeneity-nsclc-2016",
    name: "Metabolic Heterogeneity in Human Lung Tumors",
    authors: "Hensley CT, Faubert B, Yuan Q, Lev-Cohain N, Jin E, Kim J, Jiang L, Ko B, Skelton R, Loudat L, Wodzak M, Klimko C, McMillan E, Butt Y, Ni M, Oliver D, Torrealba J, Malloy CR, Kernstine K, Lenkinski RE, DeBerardinis RJ",
    journal: "Cell",
    year: 2016,
    asOf,
    paperType: "translational",
    studyRole: "primary-report",
    pmid: "26853473",
    doi: "10.1016/j.cell.2015.12.034",
    participants: 9,
    cancers: ["nsclc"],
    technologies: ["fdg-pet", "mri"],
    terms: ["suv"],
    targets: ["egfr", "kras"],
    reading: {
      version: "published",
      source: "PubMed Central",
      pmcid: "PMC4752889",
      url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC4752889/",
      accessed: asOf,
    },
    links: [
      { label: "Cell", url: "https://doi.org/10.1016/j.cell.2015.12.034" },
      paperLink("26853473"),
      { label: "Full text (PMC4752889)", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC4752889/" },
    ],
    tldr: "In nine untreated non-small-cell lung cancer patients studied with preoperative FDG-PET and dynamic contrast-enhanced MRI (DCE-MRI) followed by intraoperative [U-13C]glucose infusion during lobectomy, human lung tumours exhibited both enhanced glycolysis and enhanced PDH-dependent TCA cycle oxidation compared with adjacent benign lung, showed excess lactate M+3 labelling (exceeding 3-PG/PEP M+3 by approximately 40%) consistent with circulating lactate uptake, and displayed inter- and intra-tumoral metabolic heterogeneity predicted by DCE-MRI perfusion (with approximately threefold higher PDH flux in low-perfusion tumours).",
    summary:
      "Hensley and colleagues enrolled nine patients with untreated, resectable non-small-cell lung cancer (seven adenocarcinomas, one squamous cell carcinoma, one large-cell neuroendocrine carcinoma; four EGFR-mutant, two KRAS-mutant, three wild-type for both) under an IRB protocol combining preoperative FDG-PET and multiparametric MRI (including DCE-MRI) within 8 days of surgery with intraoperative [U-13C]glucose administration (bolus in patients 2 and 3; 8 g bolus plus 8 g/hour continuous infusion in patients 1 and 4 to 9) prior to lobectomy.\n\nMass spectrometry and 13C NMR spectroscopy of paired tumour and adjacent benign lung fragments showed that although glucose fractional enrichment was lower in tumours than in lung, tumours had higher enrichment of lactate and TCA cycle M+2 isotopologues (acetyl-CoA, citrate, glutamate, malate) as well as M+3 anaplerotic isotopologues, demonstrating simultaneous aerobic glycolysis and enhanced PDH-dependent glucose oxidation in vivo. In benign lung fragments, the average ratio of lactate M+3 to 3-PG or PEP M+3 was almost 1.0, whereas in tumour fragments average lactate M+3 exceeded 3-PG or PEP M+3 by approximately 40%, and in several tumours TCA cycle M+2 enrichment exceeded glycolytic 3-PG/PEP M+3, indicating utilization of circulating lactate or other non-glucose carbon sources (corroborated in a separate mouse xenograft [2-13C]lactate infusion experiment).\n\nPreoperative DCE-MRI perfusion (iAUC60) stratified tumour metabolism both between and within tumours: well-perfused (high iAUC60) tumours had metabolite enrichments nearly indistinguishable from benign lung, whereas poorly perfused (low iAUC60) tumours had higher enrichments and approximately threefold higher modeled PDH flux, with no difference in pyruvate carboxylase flux. Regional sampling of patient 8's EGFR-mutant adenocarcinoma confirmed significantly higher 13C metabolite enrichment in the less well-perfused inferior region than in the well-perfused superior region. RNA-sequencing (GSE74484) with GSEA across 2,756 metabolic genes showed enrichment of glycolysis, oxidative phosphorylation, and TCA cycle genes in low-DCE fragments, whereas high-DCE fragments were enriched for lysosome and amino acid metabolism gene sets.",
    findings: [
      "Among nine untreated resected NSCLC patients (Table 1), molecular profiling identified EGFR mutations in 4 of 9 patients, KRAS mutations in 2 of 9, and neither mutation in 3 of 9.",
      "Intraoperative [U-13C]glucose tracing showed higher fractional enrichment of lactate and PDH-derived TCA cycle M+2 isotopologues (acetyl-CoA, citrate, glutamate, malate) in human NSCLC tumour fragments than in paired adjacent benign lung.",
      "Average lactate M+3 enrichment exceeded 3-PG or PEP M+3 by approximately 40% in NSCLC tumour fragments compared with a ratio of almost 1.0 in adjacent benign lung, consistent with non-glucose nutrient (including circulating lactate) contribution to tumour metabolism.",
      "Tumours with low preoperative DCE-MRI contrast enhancement (low iAUC60) had higher 13C metabolite enrichments and approximately threefold higher modeled PDH flux than high-enhancement tumours (with no difference in PC flux); regional sampling in Patient 8 confirmed significantly higher 13C enrichment in the less well-perfused inferior tumour aspect than in the superior aspect.",
      "GSEA of tumour RNA-sequencing (2,756 metabolic genes, GSE74484) revealed enrichment of glycolysis, oxidative phosphorylation, and TCA cycle genes in low-DCE fragments versus lysosome and amino acid metabolism gene sets in high-DCE fragments.",
    ],
    whatItMeans:
      "Direct intraoperative 13C-glucose tracing in human lung cancer shows that tumours do not follow a uniform Warburg-only metabolic programme: mitochondrial glucose oxidation is active alongside glycolysis, tumours can draw on non-glucose fuels such as lactate, and regional perfusion measured non-invasively by DCE-MRI strongly tracks metabolic heterogeneity.",
    caveats: [
      "Small single-centre translational cohort (N = 9 resectable NSCLC patients) with heterogeneous histologies and driver mutations; no clinical survival, recurrence, or treatment-response outcomes were reported.",
      "Patients 2 and 3 received [U-13C]glucose boluses rather than continuous infusions (used in patients 1 and 4 to 9), which yielded lower absolute enrichments and weaker signal for higher-order isotopologues.",
      "Most quantitative enrichment comparisons, flux estimates, and p-values are presented only in graphical figures and supplemental tables rather than as exact numerical estimates with confidence intervals in the main text.",
      "Direct [2-13C]lactate infusion validation was performed in mouse xenograft models (A549 and HCC827) rather than in human patients and is excluded from the extracted human results.",
    ],
  },
];
