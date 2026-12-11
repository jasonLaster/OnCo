import type { ClaimInput } from "@/lib/reasoning/argument";
import { ALK_RESECTED, EGFR_RESECTED, NO_DRIVER_II_IIIA_PDL1_50, RESECTABLE_BEFORE_TREATMENT, RESECTED_ANY_STAGE } from "./situations";

/**
 * What NICE NG122 says, quoted from the management chapter as it read on 11 December 2026. These carry the
 * thresholds the decision tool for early-stage lung cancer shows (lung-early-stage): tumour size, performance status,
 * lung function cut-offs, radiotherapy schedules. Each is a guideline sentence, not a trial result.
 */
const ON = "2026-12-11";
const NG122 = "https://www.nice.org.uk/guidance/ng122/chapter/Management";
const q = (rec: string, text: string) => ({ quote: { label: `NICE NG122, recommendation ${rec}`, url: NG122, text, checkedOn: ON }, direction: "supports" as const, inference: "guideline" as const });
const NSCLC = { cancer: "nsclc" };

export const practiceClaims: ClaimInput[] = [
  {
    id: "nsclc-ng122-neoadjuvant-immunotherapy",
    statement: "NICE recommends nivolumab with chemotherapy before surgery for resectable tumours at least 4 cm or node positive, and refers to its appraisals of nivolumab, durvalumab and pembrolizumab given before and after surgery for the same tumours without EGFR or ALK alterations.",
    kind: "practice",
    situation: RESECTABLE_BEFORE_TREATMENT,
    evidence: [
      q("1.6.8", "Nivolumab in combination with chemotherapy is recommended as an option for neoadjuvant treatment of resectable (tumours at least 4 cm or node positive) NSCLC."),
      q("1.6.9", "For medicines recommended as options for neoadjuvant treatment with platinum-based chemotherapy (then continued alone as adjuvant treatment) of resectable (tumours at least 4 cm or node positive) NSCLC without epidermal growth factor receptor (EGFR) mutations or anaplastic lymphoma kinase (ALK) rearrangements, see NICE's technology appraisal guidance on: nivolumab (TA1127, 2026) durvalumab (TA1030, 2025) pembrolizumab (TA1017, 2024) ."),
    ],
  },
  {
    id: "nsclc-ng122-adjuvant-chemotherapy",
    statement: "NICE offers systemic treatment after surgery to people with performance status 0 or 1 and node-positive disease, and asks that it be considered for node-negative tumours greater than 4 cm.",
    kind: "practice",
    situation: RESECTED_ANY_STAGE,
    evidence: [
      q("1.6.10", "Offer postoperative systemic anticancer therapy to people with good performance status (WHO 0 or 1) and T1a to 4, N1 to 2, M0 NSCLC."),
      q("1.6.11", "Consider postoperative systemic anticancer therapy for people with good performance status (WHO 0 or 1) and T2b to 4, N0, M0 NSCLC with tumours greater than 4 cm in diameter."),
    ],
  },
  {
    id: "nsclc-ng122-adjuvant-osimertinib",
    statement: "NICE recommends osimertinib after complete resection of stage 1b to 3a disease with an EGFR exon 19 deletion or L858R, stopped at 3 years; the recommendation does not say it replaces chemotherapy.",
    kind: "practice",
    situation: EGFR_RESECTED,
    evidence: [q("1.6.13", "Osimertinib is recommended as an option for adjuvant treatment of completely resected stage 1b to 3a NSCLC with EGFR exon 19 deletions or EGFR exon 21 (L858R) substitution mutations. It should be stopped at 3 years, or earlier if there is disease recurrence or unacceptable toxicity.")],
  },
  {
    id: "nsclc-ng122-adjuvant-alectinib",
    statement: "NICE recommends alectinib after complete resection of ALK-positive disease from stage 1b with tumours at least 4 cm to 3a.",
    kind: "practice",
    situation: ALK_RESECTED,
    evidence: [q("1.6.14", "Alectinib is recommended as an option for adjuvant treatment of completely resected stage 1b (tumours at least 4 cm) to 3a ALK-positive NSCLC.")],
  },
  {
    id: "nsclc-ng122-adjuvant-atezolizumab",
    statement: "NICE's adjuvant atezolizumab appraisal covers only PD-L1 of 50% or more without EGFR or ALK alterations, after platinum-based chemotherapy.",
    kind: "practice",
    situation: NO_DRIVER_II_IIIA_PDL1_50,
    evidence: [q("1.6.15", "For medicines recommended as options for adjuvant treatment of completely resected NSCLC with a high risk of recurrence after platinum-based chemotherapy in some people, see NICE's technology appraisal guidance on: atezolizumab for NSCLC with a programmed cell death ligand 1 (PD-L1) score of 50% or more and without EGFR mutations or ALK rearrangements (TA1071, June 2025) pembrolizumab (TA1037, February 2025) .")],
  },
  {
    id: "nsclc-ng122-trimodality-timing",
    statement: "For stage 3a N2 disease treated with chemoradiotherapy and surgery, NICE asks that surgery be scheduled 3 to 5 weeks after chemoradiotherapy ends.",
    kind: "practice",
    situation: { ...NSCLC, lungStage: ["IIIA"] },
    evidence: [q("1.6.5", "For people with stage 3a N2 NSCLC who are having chemoradiotherapy and surgery, ensure that their surgery is scheduled for 3 to 5 weeks after completion of the chemoradiotherapy.")],
  },
  {
    id: "nsclc-ng122-lung-function-thresholds",
    statement: "NICE's lung function cut-offs are a predicted postoperative FEV1 or TLCO below 30% (curative treatment still offered if the risks are accepted), a shuttle walk of more than 400 m and an oxygen uptake of more than 15 ml/kg/minute for good function.",
    kind: "practice",
    situation: NSCLC,
    evidence: [
      q("1.4.12", "Offer people with predicted postoperative FEV1 or TLCO below 30% the option of treatment with curative intent if they accept the risks of dyspnoea and associated complications."),
      q("1.4.13", "Consider shuttle walk testing (using a distance walked of more than 400 m as a cut-off for good function) to assess the fitness of people with moderate to high risk of postoperative dyspnoea."),
      q("1.4.14", "Consider cardiopulmonary exercise testing to measure oxygen uptake (VO 2 max) and assess lung function in people with moderate to high risk of postoperative dyspnoea, using more than 15 ml/kg/minute as a cut-off for good function."),
    ],
  },
  {
    id: "nsclc-ng122-radiotherapy-schedules",
    statement: "For conventionally fractionated radical radiotherapy NICE offers 55 Gy in 20 fractions over 4 weeks or 60 to 66 Gy in 30 to 33 fractions over 6 to 6.5 weeks.",
    kind: "practice",
    situation: NSCLC,
    evidence: [q("1.5.12", "If conventionally fractionated radical radiotherapy is used, offer either: 55 Gy in 20 fractions over 4 weeks or 60 to 66 Gy, in 30 to 33 fractions, over 6 to 6.5 weeks.")],
  },
  {
    id: "nsclc-ng122-durvalumab-after-chemoradiotherapy",
    statement: "NICE recommends durvalumab after concurrent platinum-based chemoradiotherapy for unresectable disease with PD-L1 on 1% or more of tumour cells that has not progressed.",
    kind: "practice",
    situation: { ...NSCLC, pdl1TumourCells: ["1-to-49", "50-or-more"] },
    evidence: [q("1.6.18", "Durvalumab is recommended as an option for treating locally advanced unresectable NSCLC with PD-L1 expression on 1% or more of tumour cells if disease has not progressed after concurrent platinum-based chemoradiotherapy.")],
  },
  {
    id: "nsclc-ng122-cardiac-thresholds",
    statement: "NICE asks that surgery be avoided within 30 days of a myocardial infarction, and that people with 3 or more cardiac risk factors have a cardiology review.",
    kind: "practice",
    situation: NSCLC,
    evidence: [
      q("1.4.2", "Avoid surgery within 30 days of myocardial infarction."),
      q("1.4.3", "Seek a cardiology review for people with: an active cardiac condition or 3 or more risk factors or poor cardiac functional capacity."),
    ],
  },
];
