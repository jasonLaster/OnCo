import type { Defeater, SourceQuote } from "@/lib/reasoning/argument";
import { checkedOn, claims, esmo } from "./claims";
import { sg } from "./cohorts";

function objection(claim: string, issue: string, statement: string, source?: Omit<SourceQuote, "checkedOn">): Defeater {
  return { id: claim + "-" + issue, target: { claim }, status: "open",
    kind: issue === "no-control" ? "undermining" : "undercutting", statement,
    basis: source ? { quote: { ...source, checkedOn } } : { result: claim } };
}

const open = (id: string, issue: string, statement: string, source?: Omit<SourceQuote, "checkedOn">) =>
  objection(sg(id), issue, statement, source);

const limitations = {
  local: "There was no randomised control. The radiotherapy group had more adverse features. The comparison cannot isolate the effect of radiation.",
  cab: "There was no control group. Most participants had duct carcinoma. Evidence for other types is sparse.",
  enza: "There was no control group. Many participants had previous treatment. Some responses did not last long enough for confirmation.",
  doc: "There was no control group. The study included duct carcinoma at a single centre and cannot establish the effect in other subtypes.",
  tdm: "There was no control group. This small conference cohort had gene amplification and different prior treatments.",
  dxd: "There was no control group. The pooled studies included different levels of receptor expression and mostly previously treated patients.",
  lung: "There was no control group. The small pooled sample limits the precision of this risk estimate.",
  laro: "There was no control group. Everyone had the same fusion, so the estimate may differ for another fusion.",
  entre: "There was no control group. This subgroup had secretory carcinoma and had never received a TRK inhibitor.",
  len: "There was no control group. Stable scans can reflect slow tumour growth. The study allowed different primary sites.",
  axi: "There was no control group. The trial included different primary sites. Some shrinkage fell short of a confirmed response.",
};

export const defeaters: Defeater[] = [
  ...Object.entries(limitations).map(([id, text]) => open(id, "no-control", text)),
  ...claims.filter(c => c.outcome?.endpoint === "objective-response").map(c =>
    objection(c.id, "surrogate", "Shrinkage alone cannot establish lasting control or rank drugs studied in separate groups.")),
  open("kang", "surrogate", "The trial measured time without progression. It allowed a switch to axitinib after progression and excluded stable disease."),
  ...["port", "close", "acc-port"].map(id => open(id, "no-rct", "The guidance draws on retrospective studies. There was no randomised comparison with surgery alone.", {
    label: "ESMO–EURACAN, postoperative radiation", url: esmo,
    text: "There are no randomised studies comparing surgery alone versus surgery combined with post-operative RT.",
  })),
  open("chemo", "trial", "The registry lists this study as active and closed to recruitment with no posted results. The trial description cannot establish benefit.", {
    label: "RTOG 1008 registry", url: "https://clinicaltrials.gov/study/NCT01220583",
    text: "It is not yet known whether radiation therapy is more effective when given together with chemotherapy or alone after surgery in treating salivary gland tumors.",
  }),
  open("cab", "comparison", "The randomised comparison with chemotherapy used triptorelin with bicalutamide. It established neither superiority nor equivalence.", {
    label: "EORTC 1206, cohort A, ESMO abstract", url: "https://doi.org/10.1016/j.annonc.2024.08.2275",
    text: "Neither superiority nor inferiority of ADT over CT were demonstrated.",
  }),
  open("tdm", "basket", "The guideline and the basket abstract describe the same participants. The response criteria allowed metabolic imaging.", {
    label: "Li and colleagues, basket trial methods", url: "https://doi.org/10.1200/JCO.2019.37.15_suppl.6001",
    text: "The primary endpoint was overall response rate (ORR) by RECIST v1.1 or PERCIST.",
  }),
  open("doc", "infection", "A low white cell count with fever occurred during treatment.", {
    label: "Takahashi and colleagues, side effects", url: "https://pubmed.ncbi.nlm.nih.gov/30452336/",
    text: "Grade 3 febrile neutropenia was reported in eight patients (14%).",
  }),
  open("len", "toxicity", "High blood pressure and mouth pain could be severe. Drug-related problems led many participants to stop.", {
    label: "Tchekmedyian and colleagues, tolerability", url: "https://pubmed.ncbi.nlm.nih.gov/30939095/",
    text: "Twenty-three patients required at least one dose modification, and 18 of 32 patients discontinued lenvatinib for drug-related issues. The most common grade 3 or 4 adverse events were hypertension (n = 9; 28.1%) and oral pain (n = 3; 9.4%).",
  }),
  open("axi", "toxicity", "High blood pressure, mouth pain and fatigue could be severe.", {
    label: "Ho and colleagues, axitinib side effects", url: "https://pubmed.ncbi.nlm.nih.gov/27566443/",
    text: "Grade 3 axitinib-related toxicities included hypertension, oral pain and fatigue.",
  }),
];
