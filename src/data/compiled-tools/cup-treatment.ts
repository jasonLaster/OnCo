import type { CompileConfig, CompiledAnswer } from "@/lib/reasoning/decision-compiler";
import type { Situation } from "@/lib/reasoning/situation";
import { checkedOn, guideline, nice, protocol } from "@/data/reasoning/cup-treatment/claims";
import { cancer } from "@/data/reasoning/cup-treatment/situations";

const unknown: CompiledAnswer = { value: "unknown", label: "Not known yet or does not apply" };
const pattern = (value: NonNullable<Situation["cupPattern"]>[number], label: string) => ({ value, label, set: { cupPattern: [value] } });
const course = (value: NonNullable<Situation["cupCourse"]>[number], label: string) => ({ value, label, set: { cupCourse: [value] } });
const marker = (value: NonNullable<Situation["cupMarker"]>[number], label: string) => ({ value, label, set: { cupMarker: [value] } });

export const cupTreatmentConfig: CompileConfig = {
  cancerId: cancer, entityIds: [cancer, "cup-favourable-subsets", "cup-unfavourable"],
  title: "Treatment for cancer of unknown primary (CUP)", short: "Cancer of unknown primary",
  lede: "When a cancer has spread and the starting site remains unknown, the biopsy and pattern of spread can still point to a treatment plan. Start with the pattern your team has confirmed.",
  icon: "layers",
  guideline: { label: "OnCo decision model for cancer of unknown primary",
    url: "https://github.com/judegomila/OnCo/blob/main/src/data/reasoning/cup-treatment/decision.ts" },
  questions: [
    { id: "pattern", label: "Which pattern has your specialist team identified?", icon: "layers",
      hint: "Choose a specific pattern first. A computer prediction or a single stain alone cannot establish it. The remaining questions concern unfavourable CUP in adults.",
      options: [
        pattern("workup", "Investigations are still under way"),
        pattern("axillary", "Adenocarcinoma only in armpit nodes in a woman"),
        pattern("peritoneal", "Papillary serous adenocarcinoma on the abdominal lining in a woman"),
        pattern("neck", "Squamous cancer in upper or mid-neck lymph nodes"),
        pattern("colon", "Colon-like adenocarcinoma with supporting findings, often CK20+, CK7 negative and CDX2+"),
        pattern("local", "One potentially treatable site in the liver, brain, bone, skin or lung"),
        pattern("midline", "A poorly differentiated midline tumour in a young man, still under investigation"),
        pattern("nec", "Advanced poorly differentiated neuroendocrine carcinoma before treatment"),
        pattern("net", "Well-differentiated neuroendocrine tumour"),
        pattern("non-squamous", "Unfavourable non-squamous CUP, adenocarcinoma or poorly differentiated carcinoma"),
        pattern("other-unfavourable", "Other confirmed unfavourable CUP"),
        pattern("other", "Another situation, including a primary that has since been found"), unknown,
      ] },
    { id: "course", label: "For unfavourable CUP, where are you in treatment?", icon: "bag",
      hint: "Ask your team whether a satisfactory alternative exists. The CUPISCO comparison requires stable or shrinking cancer after three cycles and an ECOG activity score of 0 or 1.",
      options: [
        course("first", "Before treatment, fit for platinum chemotherapy"),
        course("controlled", "CUPISCO setting above, after three cycles of first-line platinum chemotherapy"),
        course("progression", "Progression after systemic treatment, with a satisfactory alternative"),
        course("progression-no-alternative", "Progression after systemic treatment, with no satisfactory alternative"),
        course("prior-no-alternative", "Earlier systemic treatment, no documented progression and no satisfactory alternative"),
        course("no-alternative", "No previous systemic treatment and no satisfactory alternative"),
        course("unfit", "Too unwell for systemic therapy, ECOG above 2"),
        course("other", "Another treatment situation"), unknown,
      ] },
    { id: "chemo", label: "If the cancer progressed, did prior treatment include chemotherapy?", icon: "bag",
      hint: "The main nivolumab study group had already received chemotherapy.",
      options: [
        { value: "yes", label: "Yes", set: { cupChemotherapy: ["yes"] } },
        { value: "no", label: "No", set: { cupChemotherapy: ["no"] } }, unknown,
      ] },
    { id: "marker", label: "Which confirmed tumour result do you want to discuss?", icon: "flag",
      hint: "Review one result at a time. If more than one applies, repeat this question and ask your team how the options fit together. The drug criteria here use US labels.",
      options: [
        marker("msi", "High microsatellite instability (MSI-H) or deficient mismatch repair (dMMR)"),
        marker("tmb-high", "Tumour mutational burden of at least 13 mutations per megabase by an FDA-authorised test"),
        marker("tmb-study", "Tumour mutational burden of 10 to 12 mutations per megabase"),
        marker("ntrk", "NTRK fusion without a known acquired resistance mutation"),
        marker("ret", "RET fusion"),
        marker("braf", "BRAF V600E with colorectal cancer excluded"),
        marker("her2", "HER2 protein staining scored IHC 3+"),
        marker("protocol", "A possible CUPISCO match involving FGFR, ALK or ROS1"),
        marker("other", "None of these results"), unknown,
      ] },
  ],
  unasked: [],
  toolQuestions: [
    "Which findings led you to this diagnosis, and what could change it?",
    "Is there enough tissue for genomic testing, and when will we review the results?",
    "What might each option help with, and which symptoms should prompt an urgent call?",
  ],
  notes: [
    "NICE CG104 advises, “Explain to patients and carers if further investigations will not alter treatment options.” Ask what each test would change.",
    "About one in five people have a favourable pattern that can point to treatment for a particular site or local treatment. Most have unfavourable CUP. These group names cannot predict what will happen to one person.",
    "Midline tumours in young men need assessment for other diagnoses. Neuroendocrine cancers follow their own pathways even when the primary remains unknown.",
    "CUPISCO tested a strategy after disease control. It did not test skipping initial chemotherapy. Predicting the organ of origin with a gene expression test is a separate approach.",
    "KEYNOTE-158 studied a threshold of 10 mutations per megabase. The US pembrolizumab label now uses 13. Ask the team to verify the assay, prior treatment, alternatives and local access.",
    "KEYNOTE-158 and DESTINY-PanTumor02 studied several cancers. Their results cannot predict an individual response in CUP. The nivolumab study provides separate evidence after chemotherapy.",
  ],
  links: [{ label: "Favourable patterns", href: "/cancers/cup-favourable-subsets/" },
    { label: "Unfavourable CUP", href: "/cancers/cup-unfavourable/" },
    { label: "KEYNOTE-158", href: "/trials/keynote-158/" }, { label: "DESTINY-PanTumor02", href: "/trials/destiny-pantumor02/" }],
  sources: [
    { label: "ESMO guideline on cancer of unknown primary", url: "https://pubmed.ncbi.nlm.nih.gov/36563965/" },
    { label: "NICE CG104 recommendations", url: nice },
    { label: "SEOM-GECOD updated classification and treatment", url: guideline },
    { label: "NICE surveillance review of CG104, GEFCAPI 04", url: "https://www.nice.org.uk/guidance/cg104/resources/july-2025-exceptional-surveillance-of-metastatic-malignant-disease-of-unknown-primary-origin-in-adults-diagnosis-and-management-nice-guideline-cg104-pdf-19985345951173" },
    { label: "US pembrolizumab prescribing information", url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=9333c79b-d487-4538-a9f0-71b91a02b287" },
    { label: "FDA, larotrectinib", url: "https://www.fda.gov/drugs/fda-approves-larotrectinib-solid-tumors-ntrk-gene-fusions-0" },
    { label: "US entrectinib prescribing information", url: "https://www.accessdata.fda.gov/drugsatfda_docs/label/2026/212725s014lbl.pdf" },
    { label: "FDA, selpercatinib", url: "https://www.fda.gov/drugs/cancer-approvals/fda-approves-selpercatinib-locally-advanced-or-metastatic-ret-fusion-positive-solid-tumors" },
    { label: "US dabrafenib prescribing information", url: "https://www.accessdata.fda.gov/drugsatfda_docs/label/2025/202806s038%2C217514s009lbl.pdf" },
    { label: "US trastuzumab deruxtecan prescribing information", url: "https://www.accessdata.fda.gov/drugsatfda_docs/label/2026/761139s041s043lbl.pdf" },
    { label: "GEFCAPI 04 conference abstract", url: "https://doi.org/10.1093/annonc/mdz394" },
    { label: "CUPISCO protocol", url: protocol },
    { label: "CUPISCO updated results and safety", url: "https://pubmed.ncbi.nlm.nih.gov/42691436/" },
    { label: "KEYNOTE-158, mismatch repair", url: "https://pubmed.ncbi.nlm.nih.gov/31682550/" },
    { label: "KEYNOTE-158, tumour mutational burden", url: "https://pubmed.ncbi.nlm.nih.gov/32919526/" },
    { label: "DESTINY-PanTumor02", url: "https://pubmed.ncbi.nlm.nih.gov/37870536/" },
  ],
  asOf: checkedOn,
};
