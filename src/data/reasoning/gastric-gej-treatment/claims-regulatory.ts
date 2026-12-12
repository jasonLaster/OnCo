import type { ClaimInput } from "@/lib/reasoning/argument";
import { cpsFive, cpsOne, cpsZero } from "./situations";

// Labels and the NICE appraisal quoted as the regulators print them, read on 2026-12-11. The US label, the EU
// authorisation and NICE set different thresholds for nivolumab, so each is its own claim.
export const regulatoryClaims: ClaimInput[] = [
  {
    id: "gge-us-label-nivolumab", kind: "practice", situation: cpsOne,
    statement: "The US label allows nivolumab with fluoropyrimidine- and platinum-containing chemotherapy for advanced or metastatic gastric, junction and oesophageal adenocarcinoma whose tumours express PD-L1 at a combined positive score of 1 or more.",
    intervention: ["nivolumab"],
    evidence: [
      { direction: "supports", inference: "regulatory", quote: { label: "FDA, Opdivo label (DailyMed)", url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=f570b9c4-6846-4de2-abfa-4d0a4ae4e394", checkedOn: "2026-12-11", text: "OPDIVO, in combination with fluoropyrimidine- and platinum-containing chemotherapy, is indicated for the treatment of adult patients with advanced or metastatic gastric cancer, gastroesophageal junction cancer, and esophageal adenocarcinoma whose tumors express PD-L1 (≥1)" } },
    ],
  },
  {
    id: "gge-eu-label-nivolumab", kind: "practice", situation: cpsFive,
    statement: "The EU authorisation allows nivolumab with chemotherapy only for HER2-negative disease with a combined positive score of 5 or more.",
    intervention: ["nivolumab"],
    evidence: [
      { direction: "supports", inference: "regulatory", quote: { label: "EMA, Opdivo EPAR, therapeutic indications", url: "https://www.ema.europa.eu/en/medicines/human/EPAR/opdivo", checkedOn: "2026-12-11", text: "Opdivo in combination with fluoropyrimidine‑ and platinum‑based combination chemotherapy is indicated for the first‑line treatment of adult patients with HER2‑negative advanced or metastatic gastric, gastro‑oesophageal junction or oesophageal adenocarcinoma whose tumours express PD‑L1 with a combined positive score (CPS) ≥ 5." } },
    ],
  },
  {
    id: "gge-nice-ta857", kind: "practice", situation: cpsFive,
    statement: "NICE recommends nivolumab with chemotherapy for untreated HER2-negative advanced or metastatic gastric, junction or oesophageal adenocarcinoma only with a combined positive score of 5 or more, and only on the commercial arrangement.",
    intervention: ["nivolumab"],
    evidence: [
      { direction: "supports", inference: "regulatory", quote: { label: "NICE TA857, 1 Recommendations", url: "https://www.nice.org.uk/guidance/ta857/chapter/1-Recommendations", checkedOn: "2026-12-11", text: "Nivolumab with platinum- and fluoropyrimidine-based chemotherapy is recommended, within its marketing authorisation, as an option for untreated HER2‑negative, advanced or metastatic gastric, gastro-oesophageal junction or oesophageal adenocarcinoma in adults whose tumours express PD‑L1 with a combined positive score (CPS) of 5 or more. Nivolumab is only recommended if the company provides it according to the commercial arrangement ." } },
    ],
  },
  {
    id: "gge-us-label-pembrolizumab", kind: "practice", situation: cpsOne,
    statement: "The US label allows pembrolizumab with fluoropyrimidine- and platinum-containing chemotherapy for HER2-negative gastric or junction adenocarcinoma whose tumours express PD-L1 at a combined positive score of 1 or more.",
    intervention: ["pembrolizumab"],
    evidence: [
      { direction: "supports", inference: "regulatory", quote: { label: "FDA, Keytruda label (DailyMed)", url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=9333c79b-d487-4538-a9f0-71b91a02b287", checkedOn: "2026-12-11", text: "KEYTRUDA, in combination with fluoropyrimidine- and platinum-containing chemotherapy, is indicated for the first-line treatment of adults with locally advanced unresectable or metastatic HER2-negative gastric or gastroesophageal junction (GEJ) adenocarcinoma whose tumors express PD-L1 (CPS ≥ 1) as determined by an FDA-authorized test" } },
    ],
  },
  {
    id: "gge-eu-label-pembrolizumab", kind: "practice", situation: cpsOne,
    statement: "The EU authorisation allows pembrolizumab with fluoropyrimidine and platinum chemotherapy for HER2-negative gastric or junction adenocarcinoma with a combined positive score of 1 or more.",
    intervention: ["pembrolizumab"],
    evidence: [
      { direction: "supports", inference: "regulatory", quote: { label: "EMA, Keytruda EPAR, therapeutic indications", url: "https://www.ema.europa.eu/en/medicines/human/EPAR/keytruda", checkedOn: "2026-12-11", text: "Keytruda, in combination with fluoropyrimidine and platinum-containing chemotherapy, is indicated for the first-line treatment of locally advanced unresectable or metastatic HER2-negative gastric or gastro-oesophageal junction adenocarcinoma in adults whose tumours express PD L1 with a CPS ≥ 1" } },
    ],
  },
  {
    id: "gge-cm-cps0-label", kind: "practice", situation: cpsZero,
    statement: "In the US label's exploratory analysis of CheckMate 649, survival for a combined positive score below 1 had an interval that included no difference, and the label attributes the trial's overall benefit mainly to a score of 1 or more.",
    intervention: ["nivolumab"],
    evidence: [
      { direction: "supports", inference: "regulatory", quote: { label: "FDA, Opdivo label (DailyMed)", url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=f570b9c4-6846-4de2-abfa-4d0a4ae4e394", checkedOn: "2026-12-11", text: "Exploratory analysis of OS in the CPS <1 population showed a hazard ratio of 0.85 (95% CI: 0.63, 1.15), indicating that the improvement in the ITT population was primarily attributed to the results observed in the subgroup of patients with PD-L1 CPS ≥1." } },
    ],
  },
  {
    id: "gge-k859-cps0-label", kind: "practice", situation: cpsZero,
    statement: "In the US label's exploratory analysis of KEYNOTE-859, survival for a combined positive score below 1 had an interval that included no difference, and the label attributes the trial's overall benefit mainly to a score of 1 or more.",
    intervention: ["pembrolizumab"],
    evidence: [
      { direction: "supports", inference: "regulatory", quote: { label: "FDA, Keytruda label (DailyMed)", url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=9333c79b-d487-4538-a9f0-71b91a02b287", checkedOn: "2026-12-11", text: "A statistically significant improvement in OS, PFS, and ORR was demonstrated in patients randomized to KEYTRUDA in combination with chemotherapy compared with placebo in combination with chemotherapy at the time of a pre-specified interim analysis of OS; however, an exploratory analysis of OS in the PD-L1 CPS <1 population showed a HR of 0.92 (95% CI 0.73, 1.17) indicating that the improvement in the ITT population was primarily attributed to the results observed in the subgroup of patients with PD-L1 CPS ≥1." } },
    ],
  },
];
