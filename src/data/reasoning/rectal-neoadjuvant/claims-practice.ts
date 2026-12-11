import type { ClaimInput } from "@/lib/reasoning/argument";
import { ADJUVANT, AFTER_CRT, COMPLETE, EARLY, LOCAL } from "./situations";

const nice = (section: string, text: string) => ({
  direction: "supports" as const, inference: "guideline" as const,
  quote: { label: `NICE NG151, ${section}`, checkedOn: "2026-12-11",
    url: "https://www.nice.org.uk/guidance/ng151/chapter/Recommendations", text },
});
const offer = nice("1.3.15", "For people with stage 3 rectal cancer (pT1-4, pN1-2, M0) treated with short-course radiotherapy or no preoperative treatment, offer: capecitabine in combination with oxaliplatin (CAPOX) for 3 months, or if this is not suitable either: oxaliplatin in combination with 5-fluorouracil and folinic acid (FOLFOX) for 3 to 6 months, or single-agent fluoropyrimidine (for example, capecitabine) for 6 months.");

export const practiceClaims: ClaimInput[] = [
  {
    id: "rectal-early-options", kind: "practice", situation: EARLY,
    statement: "For early node-negative rectal cancer, NICE recommends a shared choice between transanal excision, endoscopic submucosal dissection and total mesorectal excision, with preoperative radiotherapy reserved for clinical trials.",
    evidence: [
      nice("1.3.3", "Offer one of the treatments shown in table 1 to people with early rectal cancer (cT1-T2, cN0, M0) after discussing the implications of each treatment and reaching a shared decision with the person about the best option."),
      nice("Table 1, treatment columns", "Transanal excision (TAE), including transanal minimally invasive surgery (TAMIS) and transanal endoscopic microsurgery (TEMS) Endoscopic submucosal dissection (ESD) Total mesorectal excision (TME)"),
      nice("1.3.4", "Do not offer preoperative radiotherapy to people with early rectal cancer (cT1-T2 cN0, M0), unless as part of a clinical trial."),
    ],
  },
  {
    id: "rectal-preoperative-offer", kind: "practice", situation: LOCAL,
    statement: "For node-positive or locally advanced nonmetastatic rectal cancer, NICE recommends offering preoperative radiotherapy or chemoradiotherapy and offering surgery for a resectable tumour.",
    evidence: [
      nice("1.3.5", "Offer preoperative radiotherapy or chemoradiotherapy to people with rectal cancer that is cT1-T2, cN1-N2, M0, or cT3-T4, any cN, M0."),
      nice("1.3.6", "Offer surgery to people with rectal cancer (cT1-T2, cN1-N2, M0, or cT3-T4, any cN, M0) who have a resectable tumour."),
    ],
  },
  {
    id: "rectal-defer-surgery", kind: "practice", situation: COMPLETE,
    statement: "For people considering deferral after a complete clinical and radiological response, NICE calls for a discussion of recurrence risk, encouragement to join a trial and national registry data collection.",
    evidence: [nice("1.3.7", "Inform people with a complete clinical and radiological response to neoadjuvant treatment who wish to defer surgery that there is a risk of recurrence, and there are no prognostic factors to guide selection for deferral of surgery. For those who choose to defer, encourage their participation in a clinical trial and ensure that data is collected via a national registry.")],
  },
  {
    id: "rectal-adjuvant-offer", kind: "practice", situation: ADJUVANT, intervention: ["capox"],
    statement: "For pathological stage III rectal cancer after short-course radiotherapy or no preoperative treatment, NICE offers 3 months of CAPOX or, if unsuitable, 3 to 6 months of FOLFOX or 6 months of a single fluoropyrimidine.",
    evidence: [offer, nice("1.3.15, choice factors", "Base the choice on the person's histopathology (for example pT1-T3 and pN1, and pT4 and/or pN2), performance status, personal preferences, any comorbidities and age.")],
  },
  {
    id: "rectal-after-crt-boundary", kind: "practice", situation: AFTER_CRT,
    statement: "NICE limits this stage III rectal adjuvant offer to short-course radiotherapy or no preoperative treatment, leaving the choice after long-course chemoradiotherapy outside its wording.",
    evidence: [offer, nice("1.2.1", "Give people information on all treatment options for colorectal cancer available to them, including: surgery, radiotherapy, systemic anticancer therapy or palliative care the potential benefits, risks, side effects and implications of treatments, for example, possible effects on bowel and sexual function (see also recommendation 1.6.2 in the section on management of low anterior resection syndrome), quality of life and independence.")],
  },
];
