import type { ClaimInput, EvidenceLine, SourceQuote } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { arms, bindings } from "./bindings";
import { cup } from "./cohorts";
import * as s from "./situations";

export const checkedOn = "2026-12-12";
export const guideline = "https://pmc.ncbi.nlm.nih.gov/articles/PMC13099792/";
export const nice = "https://www.nice.org.uk/guidance/cg104/chapter/Recommendations";
export const protocol = "https://cdn.clinicaltrials.gov/large-docs/21/NCT03498521/Prot_SAP_000.pdf";
const source = (label: string, url: string) => (text: string): SourceQuote => ({ label, url, text, checkedOn });
const seom = source("SEOM-GECOD guideline on cancer of unknown primary", guideline);
const neuro = source("ESMO guideline on neuroendocrine cancers of unknown primary", "https://pmc.ncbi.nlm.nih.gov/articles/PMC11549527/");
const board = source("CUPISCO protocol, synopsis table 2", protocol);

function measured(id: string, statement: string, inference: EvidenceLine["inference"] = "randomized-comparison"): ClaimInput {
  const result = cup(id);
  const binding = bindings.find(b => b.result === result);
  if (!binding) throw new Error("Missing CUP binding for " + result);
  const { population, intervention, comparator, endpoint } = binding;
  return { id: result, situation: population, intervention, comparator, outcome: { endpoint }, statement,
    kind: endpoint === "adverse-event" ? "safety" : inference === "single-arm" ? "rate" : "effect",
    evidence: [{ result, direction: "supports", inference, ...(id === "survival" && {
      applicability: { imprecise: "The confidence interval includes no difference in survival." } }) }] };
}

function practice(id: string, situation: Situation, arm: keyof typeof arms, statement: string, ...quotes: SourceQuote[]): ClaimInput {
  return { id: cup(id), kind: "practice", situation, intervention: arms[arm], statement,
    evidence: quotes.map(quote => ({ quote, direction: "supports", inference: "guideline" })) };
}
const tissue = seom("Pathological assessment of good quality tumor tissue samples is crucial for CUP diagnosis [1]. Core biopsy is preferred to fine-needle biopsy or cytology.");
const agnostic = seom("Targeted therapies that have received approval for tumor-agnostic treatment of refractory and unresectable solid tumors include NTRK inhibitors, such as larotrectinib and entrectinib in NTRK fusion tumors with remarkable response [70], and pembrolizumab for MSI-high and TMB-high solid tumors (III, B) [73].");
const kinase = seom("Other tumor-agnostic treatments now include BRAF inhibitors plus MEK inhibitors for BRAF V600E mutations, RET inhibitors for RET fusions, and pan-FGFR tyrosine kinase inhibitors for FGFR1/2/3 fusions or mutations [52].");
const site = seom("This group of patients with favorable CUP often have disease with radiological and/or histological features that align with cancers with a known primary site (Table 3) and should be treated with the equivalent site-specific therapy [1].");
const doublet = seom("The treatment of choice for unfavorable CUP is an empirical combination chemotherapy with a platinum agent plus another cytotoxic agent (taxane, gemcitabine, irinotecan)");

export const claims: ClaimInput[] = [
  practice("workup", s.workup, "workup", "Review the biopsy, special stains and scans with the team before classifying the cancer.",
    tissue, seom("CT of the thorax, abdomen, and pelvis is routinely performed as part of the initial diagnostic work-up [1].")),
  practice("breast", s.breast, "breast", "Isolated axillary adenocarcinoma in a woman warrants review by the breast team.",
    seom("Isolated axillary lymph node metastases in women (breast-like CUP)"), site),
  practice("ovary", s.ovary, "ovary", "Women with papillary serous adenocarcinoma in the peritoneum may follow the ovarian cancer pathway.",
    seom("Papillary adenocarcinoma of the peritoneal cavity in women (ovary-like CUP)"), site),
  practice("neck", s.neck, "neck", "Squamous cancer in upper or mid-neck nodes warrants head and neck assessment.",
    seom("Squamous cell carcinoma with head and neck lymph node involvement (head and neck-like CUP)"), site),
  practice("colon", s.colon, "colon", "Discuss colorectal treatment when the pathology and clinical findings agree on a colon-like pattern.",
    seom("Adenocarcinoma with a colon cancer IHC (CK20+, CK7−, CDX2+) or molecular profile (colon-like CUP)"), site,
    seom("It is important to point out that IHC results are only indicative of the location of a primary tumor and by themselves should be considered insufficient to guide site-specific treatment, hence the concept of “suggestive primary cancer profile”.")),
  practice("local", s.local, "local", "A single site may allow local treatment aimed at cure.",
    seom("Resection of solitary lesions is preferred. If resection is not feasible, definitive local radiation therapy should be considered.")),
  practice("midline", s.midline, "midline", "In a young man with a midline mass, investigate a possible germ cell tumour.",
    seom("germ cell tumor markers (α-fetoprotein [AFP] and β-human chorionic gonadotropin [β-HCG]) in males with midline disease"),
    seom("testicular ultrasound: if a retroperitoneal or mediastinal mass is present")),
  practice("nec", s.nec, "nec", "For advanced poorly differentiated neuroendocrine carcinoma, discuss first-line platinum with etoposide.",
    neuro("Platinum–etoposide is recommended as first-line treatment for UKP-, GUGy- and HN-NECs [IV, A]."),
    neuro("For the management of NECs, first-line carboplatin–etoposide or cisplatin–etoposide is recommended based on retrospective series showing response rates of 40%-60%, median PFS of 4-6 months and median overall survival (OS) of 12 months.")),
  practice("net", s.net, "net", "Well-differentiated neuroendocrine tumours require a separate treatment discussion.",
    neuro("Carboplatin–etoposide or cisplatin–etoposide should not be used for well-differentiated NETs, regardless of grade.")),
  practice("support", s.support, "support", "For people too unwell for systemic therapy, discuss supportive care.",
    seom("Whereas fit patients should receive standard-of-care chemotherapy and molecularly targeted therapy as appropriate (II, A), we generally suggest that unfit patients (ECOG PS > 2) with unfavorable CUP receive best supportive care (III, B).")),
  practice("profiling", s.first, "profiling", "Discuss genomic testing at diagnosis and preserve biopsy tissue for it.",
    seom("Initially, an anatomopathological morphological evaluation and IHC should be performed as precisely as possible, ensuring that after IHC analysis, there is sufficient tissue for molecular analysis."),
    seom("NGS may be carried out routinely in CUP")),
  practice("pc", s.first, "pc", "Carboplatin with paclitaxel is one empirical platinum combination.", doublet),
  practice("gc", s.first, "gc", "Cisplatin with gemcitabine is another empirical platinum combination.", doublet,
    seom("Cisplatin + gemcitabine vs cisplatin + irinotecan")),
  measured("huebner", "In the randomised phase 2 trial by Huebner and colleagues for adenocarcinoma or undifferentiated carcinoma of unknown primary, median overall survival was 11 months with paclitaxel plus carboplatin versus 7 months with gemcitabine plus vinorelbine (1-year survival 38% versus 29%)."),
  measured("fudan", "In the single-centre Fudan trial, median time without progression was 9.6 months with treatment for the predicted site and 6.6 months with empirical chemotherapy."),
  measured("hayashi", "One-year survival was 44.0% with treatment for the predicted site and 54.9% with carboplatin and paclitaxel. The trial found no significant improvement."),
  // This congress abstract has a DOI but no PubMed record. Keep the result out of the PMID-keyed batch.
  practice("gefcapi", s.first, "classifier", "The GEFCAPI trial found no significant improvement in progression-free survival with treatment based on the predicted site.",
    seom("Two prospective randomized studies failed to demonstrate a significant benefit of tissue-of-origin testing and site-specific therapy compared with standard empiric chemotherapy [30, 31].")),
  measured("primary", "In the primary CUPISCO analysis, median time without progression was 6.1 months with molecularly guided therapy and 4.4 months with continued chemotherapy. The hazard ratio was 0.72."),
  measured("updated", "In the updated CUPISCO analysis for unfavourable non-squamous cancer of unknown primary after platinum induction, molecularly guided therapy prolonged progression-free survival over continued chemotherapy (median 6.1 versus 4.4 months; hazard ratio 0.75, 95% CI 0.59 to 0.95, P = 0.0177)."),
  measured("survival", "In the updated CUPISCO analysis for unfavourable non-squamous cancer of unknown primary, overall survival did not differ significantly between molecularly guided therapy and continued chemotherapy (median 15.2 versus 12.8 months; hazard ratio 0.79, 95% CI 0.61 to 1.02, P = 0.0689)."),
  measured("toxicity", "Grade 3 to 5 treatment-related events affected 49% with guided treatment and 36.3% with continued chemotherapy.", "rate-description"),
  practice("protocol", s.protocol, "protocol", "Review possible research matches with a molecular tumour board using the exact alteration.",
    board("Alectinib ● ALK, RET fusions or rearrangements Entrectinib ● NTRK gene fusions, ROS1 rearrangements Ivosidenib ● IDH1 alterations Olaparib ● BRCA1, BRCA2 ● PALB2 and RAD51B/C/D ● gLOH (FMI score 20 or above) Pemigatinib ● FGFR1, FGFR2 and FGFR3 alterations")),
  measured("nivo", "Independent reviewers saw a response in 22.2% of the 45 previously treated participants.", "single-arm"),
  measured("nivo-pfs", "Median time without progression was 4.0 months in the previously treated nivolumab group.", "single-arm"),
  measured("nivo-os", "Median overall survival was 15.9 months in the previously treated nivolumab group.", "single-arm"),
  practice("msi", s.msi, "pembro", "Pembrolizumab is an option to discuss for microsatellite instability-high cancer.", agnostic),
  practice("tmb", s.tmb, "pembro", "For high tumour mutational burden, discuss pembrolizumab and check the applicable test threshold.", agnostic),
  practice("laro", s.ntrk, "laro", "Larotrectinib is an option for eligible NTRK fusion cancers.", agnostic),
  practice("entre", s.ntrk, "entre", "Entrectinib is another option for eligible NTRK fusion cancers.", agnostic),
  practice("ret", s.ret, "ret", "For a RET fusion, discuss a RET inhibitor such as selpercatinib.", kinase,
    seom("Selpercatinib, pralsetinib")),
  practice("braf", s.braf, "braf", "Combined BRAF and MEK inhibition is an option to discuss for BRAF V600E.", kinase),
  measured("her2", "Across cancer types with central HER2 IHC 3+ staining, 61.3% responded to trastuzumab deruxtecan.", "single-arm"),
  // The ovarian slice already owns the safety row for the entire basket. Keep its original binding.
  { id: cup("lung"), kind: "safety", situation: s.all, intervention: arms.her2, outcome: { endpoint: "adverse-event" },
    statement: "Across tumour types, 10.5% developed drug-related interstitial lung disease with trastuzumab deruxtecan.",
    evidence: [{ result: "ovrec-dpt02-ild", direction: "supports", inference: "single-arm", applicability: {
      cancer: "The study pooled several cancers, including ovarian cancer. It gives no separate estimate for CUP.",
    } }] },
];
