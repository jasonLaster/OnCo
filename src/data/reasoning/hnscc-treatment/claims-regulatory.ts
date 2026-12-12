import type { ClaimInput } from "@/lib/reasoning/argument";
import { arms } from "./bindings";
import { first, perioperativeCps1 } from "./situations";

// Labels and appraisals quoted as the regulators print them, read on 2026-12-11. Where the US label, the EU
// authorisation and NICE differ, each is its own claim so a card can say which one it rests on.
export const regulatoryClaims: ClaimInput[] = [
  {
    id: "hn-fda-perioperative-cps1", kind: "practice", situation: perioperativeCps1,
    statement: "The US approval of perioperative pembrolizumab for resectable locally advanced head and neck cancer covers only tumours with a combined positive score of 1 or more.",
    intervention: arms.perioperative.intervention, comparator: arms.perioperative.comparator,
    evidence: [
      { direction: "supports", inference: "regulatory", quote: { label: "FDA, approval of neoadjuvant and adjuvant pembrolizumab for head and neck cancer", url: "https://www.fda.gov/drugs/resources-information-approved-drugs/fda-approves-neoadjuvant-and-adjuvant-pembrolizumab-resectable-locally-advanced-head-and-neck", checkedOn: "2026-12-11", text: "On June 12, 2025, the Food and Drug Administration approved pembrolizumab (Keytruda, Merck) for adults with resectable locally advanced head and neck squamous cell carcinoma (HNSCC) whose tumors express PD-L1 [Combined Positive Score (CPS) ≥1] as determined by an FDA-approved test, as a single agent as neoadjuvant treatment, continued as adjuvant treatment in combination with radiotherapy (RT) with or without cisplatin after surgery, and then as a single agent." } },
    ],
  },
  {
    id: "hn-eu-label-perioperative", kind: "practice", situation: perioperativeCps1,
    statement: "The EU authorisation of perioperative pembrolizumab for resectable locally advanced head and neck cancer also requires a combined positive score of 1 or more.",
    intervention: arms.perioperative.intervention, comparator: arms.perioperative.comparator,
    evidence: [
      { direction: "supports", inference: "regulatory", quote: { label: "EMA, Keytruda EPAR, therapeutic indications", url: "https://www.ema.europa.eu/en/medicines/human/EPAR/keytruda", checkedOn: "2026-12-11", text: "Keytruda as monotherapy is indicated for the treatment of resectable locally advanced head and neck squamous cell carcinoma as neoadjuvant treatment, continued as adjuvant treatment in combination with radiation therapy with or without concomitant cisplatin and then as monotherapy in adults whose tumours express PD-L1 with a CPS ≥ 1." } },
    ],
  },
  {
    id: "hn-us-label-first-line", kind: "practice", situation: first,
    statement: "The US label allows pembrolizumab with platinum and fluorouracil as first-line treatment of recurrent or metastatic head and neck cancer with no score requirement, and pembrolizumab alone when the combined positive score is 1 or more.",
    intervention: ["pembrolizumab"],
    evidence: [
      { direction: "supports", inference: "regulatory", quote: { label: "FDA, Keytruda label (DailyMed)", url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=9333c79b-d487-4538-a9f0-71b91a02b287", checkedOn: "2026-12-11", text: "KEYTRUDA, in combination with platinum and fluorouracil (FU), is indicated for the first-line treatment of patients with metastatic or with unresectable, recurrent head and neck squamous cell carcinoma (HNSCC). KEYTRUDA, as a single agent, is indicated for the first-line treatment of patients with metastatic or with unresectable, recurrent HNSCC whose tumors express PD-L1 [Combined Positive Score (CPS) ≥1] as determined by an FDA-authorized test" } },
    ],
  },
  {
    id: "hn-eu-label-first-line", kind: "practice", situation: first,
    statement: "The EU authorisation limits both pembrolizumab alone and pembrolizumab with platinum and fluorouracil to first-line recurrent or metastatic head and neck cancer with a combined positive score of 1 or more.",
    intervention: ["pembrolizumab"],
    evidence: [
      { direction: "supports", inference: "regulatory", quote: { label: "EMA, Keytruda EPAR, therapeutic indications", url: "https://www.ema.europa.eu/en/medicines/human/EPAR/keytruda", checkedOn: "2026-12-11", text: "Keytruda, as monotherapy or in combination with platinum and 5 fluorouracil (5 FU) chemotherapy, is indicated for the first line treatment of metastatic or unresectable recurrent head and neck squamous cell carcinoma in adults whose tumours express PD L1 with a CPS ≥ 1." } },
    ],
  },
  {
    id: "hn-nice-ta661", kind: "practice", situation: first,
    statement: "NICE recommends pembrolizumab for untreated metastatic or unresectable recurrent head and neck cancer only as a single agent, with a combined positive score of 1 or more, stopped at 2 years.",
    intervention: ["pembrolizumab"],
    evidence: [
      { direction: "supports", inference: "regulatory", quote: { label: "NICE TA661, 1 Recommendations", url: "https://www.nice.org.uk/guidance/ta661/chapter/1-Recommendations", checkedOn: "2026-12-11", text: "Pembrolizumab is recommended as an option for untreated metastatic or unresectable recurrent head and neck squamous cell carcinoma (HNSCC) in adults whose tumours express PD‑L1 with a combined positive score (CPS) of 1 or more. This is only if: pembrolizumab is given as a monotherapy pembrolizumab is stopped at 2 years of uninterrupted treatment, or earlier if disease progresses, and the company provides pembrolizumab according to the commercial arrangement ." } },
    ],
  },
];
