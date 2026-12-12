import type { ClaimInput } from "@/lib/reasoning/argument";
import { cpsOne, escc, high, residual, stained, tap } from "./situations";

// Labels and appraisals quoted as the regulators print them, read on 2026-12-11. The US label, the EU authorisation and
// NICE set different PD-L1 thresholds for the same regimens, so each is its own claim.
export const regulatoryClaims: ClaimInput[] = [
  {
    id: "oes-us-label-pembrolizumab", kind: "practice", situation: cpsOne,
    statement: "The US label allows pembrolizumab with platinum- and fluoropyrimidine-based chemotherapy for locally advanced or metastatic oesophageal or junction carcinoma that cannot be removed by surgery or treated with definitive chemoradiation, when the tumour expresses PD-L1 at a combined positive score of 1 or more.",
    intervention: ["pembrolizumab"],
    evidence: [
      { direction: "supports", inference: "regulatory", quote: { label: "FDA, Keytruda label (DailyMed)", url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=9333c79b-d487-4538-a9f0-71b91a02b287", checkedOn: "2026-12-11", text: "KEYTRUDA is indicated for the treatment of patients with locally advanced or metastatic esophageal or gastroesophageal junction (GEJ) (tumors with epicenter 1 to 5 centimeters above the GEJ) carcinoma that is not amenable to surgical resection or definitive chemoradiation either: in combination with platinum- and fluoropyrimidine-based chemotherapy for patients with tumors that express PD-L1 (CPS ≥ 1) as determined by an FDA-authorized test" } },
    ],
  },
  {
    id: "oes-eu-label-pembrolizumab", kind: "practice", situation: high,
    statement: "The EU authorisation allows pembrolizumab with platinum and fluoropyrimidine chemotherapy for locally advanced unresectable or metastatic carcinoma of the oesophagus only with a combined positive score of 10 or more.",
    intervention: ["pembrolizumab"],
    evidence: [
      { direction: "supports", inference: "regulatory", quote: { label: "EMA, Keytruda EPAR, therapeutic indications", url: "https://www.ema.europa.eu/en/medicines/human/EPAR/keytruda", checkedOn: "2026-12-11", text: "Keytruda, in combination with platinum and fluoropyrimidine based chemotherapy, is indicated for the first-line treatment of locally advanced unresectable or metastatic carcinoma of the oesophagus in adults whose tumours express PD L1 with a CPS ≥ 10." } },
    ],
  },
  {
    id: "oes-nice-ta737", kind: "practice", situation: high,
    statement: "NICE recommends pembrolizumab with platinum- and fluoropyrimidine-based chemotherapy for untreated locally advanced unresectable or metastatic carcinoma of the oesophagus only with a combined positive score of 10 or more, and only on the commercial arrangement.",
    intervention: ["pembrolizumab"],
    evidence: [
      { direction: "supports", inference: "regulatory", quote: { label: "NICE TA737, 1 Recommendations", url: "https://www.nice.org.uk/guidance/ta737/chapter/1-Recommendations", checkedOn: "2026-12-11", text: "Pembrolizumab with platinum- and fluoropyrimidine-based chemotherapy is recommended, within its marketing authorisation, as an option for untreated locally advanced unresectable or metastatic carcinoma of the oesophagus in adults whose tumours express PD‑L1 with a combined positive score (CPS) of 10 or more. Pembrolizumab is only recommended if the company provides it according to the commercial arrangement ." } },
    ],
  },
  {
    id: "oes-us-label-nivolumab-chemo", kind: "practice", situation: stained,
    statement: "The US label allows nivolumab with fluoropyrimidine- and platinum-containing chemotherapy as first-line treatment of unresectable advanced or metastatic oesophageal squamous cell carcinoma whose tumours express PD-L1 (1 or more).",
    intervention: ["nivolumab"],
    evidence: [
      { direction: "supports", inference: "regulatory", quote: { label: "FDA, Opdivo label (DailyMed)", url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=f570b9c4-6846-4de2-abfa-4d0a4ae4e394", checkedOn: "2026-12-11", text: "OPDIVO, in combination with fluoropyrimidine- and platinum-containing chemotherapy, is indicated for the first-line treatment of adult patients with unresectable advanced or metastatic esophageal squamous cell carcinoma (ESCC) whose tumors express PD-L1 (≥1)" } },
    ],
  },
  {
    id: "oes-us-label-nivolumab-ipilimumab", kind: "practice", situation: stained,
    statement: "The US label allows nivolumab with ipilimumab as first-line treatment of unresectable advanced or metastatic oesophageal squamous cell carcinoma whose tumours express PD-L1 (1 or more).",
    intervention: ["nivolumab", "ipilimumab"],
    evidence: [
      { direction: "supports", inference: "regulatory", quote: { label: "FDA, Opdivo label (DailyMed)", url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=f570b9c4-6846-4de2-abfa-4d0a4ae4e394", checkedOn: "2026-12-11", text: "OPDIVO, in combination with ipilimumab, is indicated for the first-line treatment of adult patients with unresectable advanced or metastatic esophageal squamous cell carcinoma (ESCC) whose tumors express PD-L1 (≥1)" } },
    ],
  },
  {
    id: "oes-eu-label-nivolumab-chemo", kind: "practice", situation: stained,
    statement: "The EU authorisation allows nivolumab with fluoropyrimidine- and platinum-based chemotherapy as first-line treatment of unresectable advanced, recurrent or metastatic oesophageal squamous cell carcinoma with tumour cell PD-L1 expression of 1% or more.",
    intervention: ["nivolumab"],
    evidence: [
      { direction: "supports", inference: "regulatory", quote: { label: "EMA, Opdivo EPAR, therapeutic indications", url: "https://www.ema.europa.eu/en/medicines/human/EPAR/opdivo", checkedOn: "2026-12-11", text: "Opdivo in combination with fluoropyrimidine‑ and platinum‑based combination chemotherapy is indicated for the first‑line treatment of adult patients with unresectable advanced, recurrent or metastatic oesophageal squamous cell carcinoma with tumour cell PD‑L1 expression ≥ 1%." } },
    ],
  },
  {
    id: "oes-eu-label-nivolumab-ipilimumab", kind: "practice", situation: stained,
    statement: "The EU authorisation allows nivolumab with ipilimumab as first-line treatment of unresectable advanced, recurrent or metastatic oesophageal squamous cell carcinoma with tumour cell PD-L1 expression of 1% or more.",
    intervention: ["nivolumab", "ipilimumab"],
    evidence: [
      { direction: "supports", inference: "regulatory", quote: { label: "EMA, Opdivo EPAR, therapeutic indications", url: "https://www.ema.europa.eu/en/medicines/human/EPAR/opdivo", checkedOn: "2026-12-11", text: "Opdivo in combination with ipilimumab is indicated for the first-line treatment of adult patients with unresectable advanced, recurrent or metastatic oesophageal squamous cell carcinoma with tumour cell PD-L1 expression ≥ 1%." } },
    ],
  },
  {
    id: "oes-nice-ta865", kind: "practice", situation: stained,
    statement: "NICE recommends nivolumab with fluoropyrimidine-based and platinum-based chemotherapy for untreated unresectable advanced, recurrent or metastatic oesophageal squamous cell carcinoma with PD-L1 of 1% or more, only if pembrolizumab with chemotherapy is not suitable and only on the commercial arrangement.",
    intervention: ["nivolumab"],
    evidence: [
      { direction: "supports", inference: "regulatory", quote: { label: "NICE TA865, 1 Recommendations", url: "https://www.nice.org.uk/guidance/ta865/chapter/1-Recommendations", checkedOn: "2026-12-11", text: "Nivolumab with fluoropyrimidine-based and platinum-based combination chemotherapy is recommended as an option for untreated unresectable advanced, recurrent, or metastatic oesophageal squamous cell carcinoma in adults whose tumours express PD‑L1 at a level of 1% or more. It is recommended only if: pembrolizumab plus chemotherapy is not suitable the company provides nivolumab according to the commercial arrangement ." } },
    ],
  },
  {
    id: "oes-us-label-tislelizumab", kind: "practice", situation: escc,
    statement: "The US label allows tislelizumab with platinum-containing chemotherapy as first-line treatment of unresectable or metastatic oesophageal squamous cell carcinoma whose tumours express PD-L1 (1 or more).",
    intervention: ["tislelizumab"],
    evidence: [
      { direction: "supports", inference: "regulatory", quote: { label: "FDA, Tevimbra label (DailyMed)", url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=08ef1e3e-496f-4b0b-94ee-fbba3cc1985a", checkedOn: "2026-12-11", text: "TEVIMBRA, in combination with platinum-containing chemotherapy, is indicated for the first-line treatment of adults with unresectable or metastatic esophageal squamous cell carcinoma (ESCC) whose tumors express PD-L1 (≥1)." } },
    ],
  },
  {
    id: "oes-eu-label-tislelizumab", kind: "practice", situation: tap,
    statement: "The EU authorisation allows tislelizumab with platinum-based chemotherapy as first-line treatment of unresectable, locally advanced or metastatic oesophageal squamous cell carcinoma only with a tumour area positivity score of 5% or more.",
    intervention: ["tislelizumab"],
    evidence: [
      { direction: "supports", inference: "regulatory", quote: { label: "EMA, Tevimbra EPAR, therapeutic indications", url: "https://www.ema.europa.eu/en/medicines/human/EPAR/tevimbra", checkedOn: "2026-12-11", text: "Tevimbra, in combination with platinum-based chemotherapy, is indicated for the first-line treatment of adult patients with unresectable, locally advanced or metastatic OSCC whose tumours express PD L1 with a TAP score ≥ 5% (see section 5.1)." } },
    ],
  },
  {
    id: "oes-us-label-nivolumab-adjuvant", kind: "practice", situation: residual,
    statement: "The US label allows nivolumab as adjuvant treatment of completely resected oesophageal or junction cancer with residual pathologic disease after neoadjuvant chemoradiotherapy.",
    intervention: ["nivolumab"],
    evidence: [
      { direction: "supports", inference: "regulatory", quote: { label: "FDA, Opdivo label (DailyMed)", url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=f570b9c4-6846-4de2-abfa-4d0a4ae4e394", checkedOn: "2026-12-11", text: "OPDIVO is indicated for the adjuvant treatment of completely resected esophageal or gastroesophageal junction cancer with residual pathologic disease in adult patients who have received neoadjuvant chemoradiotherapy (CRT)." } },
    ],
  },
  {
    id: "oes-eu-label-nivolumab-adjuvant", kind: "practice", situation: residual,
    statement: "The EU authorisation allows nivolumab alone as adjuvant treatment of oesophageal or junction cancer with residual pathologic disease after neoadjuvant chemoradiotherapy.",
    intervention: ["nivolumab"],
    evidence: [
      { direction: "supports", inference: "regulatory", quote: { label: "EMA, Opdivo EPAR, therapeutic indications", url: "https://www.ema.europa.eu/en/medicines/human/EPAR/opdivo", checkedOn: "2026-12-11", text: "Opdivo as monotherapy is indicated for the adjuvant treatment of adult patients with oesophageal or gastro‑oesophageal junction cancer who have residual pathologic disease following prior neoadjuvant chemoradiotherapy (see section 5.1)." } },
    ],
  },
  {
    id: "oes-nice-ta746", kind: "practice", situation: residual,
    statement: "NICE recommends nivolumab as adjuvant treatment of completely resected oesophageal or junction cancer with residual disease after neoadjuvant chemoradiotherapy, only on the commercial arrangement.",
    intervention: ["nivolumab"],
    evidence: [
      { direction: "supports", inference: "regulatory", quote: { label: "NICE TA746, 1 Recommendations", url: "https://www.nice.org.uk/guidance/ta746/chapter/1-Recommendations", checkedOn: "2026-12-11", text: "Nivolumab is recommended, within its marketing authorisation, for adjuvant treatment of completely resected oesophageal or gastro‑oesophageal junction cancer in adults who have residual disease after previous neoadjuvant chemoradiotherapy. It is recommended only if the company provides nivolumab according to the commercial arrangement ." } },
    ],
  },
];
