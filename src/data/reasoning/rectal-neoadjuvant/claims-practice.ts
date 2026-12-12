import type { ClaimInput } from "@/lib/reasoning/argument";
import { ADJUVANT, AFTER_CRT, COMPLETE, EARLY, LOCAL } from "./situations";

const nice = (section: string, text: string) => ({
  direction: "supports" as const, inference: "guideline" as const,
  quote: { label: `NICE NG151, ${section}`, checkedOn: "2026-12-11",
    url: "https://www.nice.org.uk/guidance/ng151/chapter/Recommendations", text },
});
/**
 * NG151's recommendations on information before and after rectal surgery (1.2.2, 1.2.4, 1.6.2, 1.6.4) and the 1.3.15
 * off-label note, quoted on the colorectal aid's cards since it was written. Read for the hand-written aid
 * (src/data/decision-tools/colorectal-adjuvant-chemotherapy.ts) on 24 September 2026 and read again word for word on the
 * live page on 12 December 2026 (Wave 21A), unchanged. Dated to the first reading: the NG151 record in
 * src/data/reasoning/regulatory.ts is dated 11 December 2026 and is not edited here. A bulleted recommendation is held
 * as one line per item, its stem with the first, so an aid can print the list as a sentence (`joinWith: ", "`).
 */
const read = (section: string, text: string) => ({
  direction: "supports" as const, inference: "guideline" as const,
  quote: { label: `NICE NG151, ${section}`, checkedOn: "2026-09-24", url: "https://www.nice.org.uk/guidance/ng151/chapter/Recommendations", text },
});
const list = (section: string, lines: string[]) => lines.map((text, i) => read(i ? `${section}, list item ${i + 1}` : section, text));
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
    statement: "For node-positive or locally advanced nonmetastatic rectal cancer, NICE recommends offering preoperative radiotherapy or chemoradiotherapy and offering surgery for a resectable tumour, telling people beforehand how likely a stoma is and about low anterior resection syndrome, and treating that syndrome in primary care.",
    evidence: [
      nice("1.3.5", "Offer preoperative radiotherapy or chemoradiotherapy to people with rectal cancer that is cT1-T2, cN1-N2, M0, or cT3-T4, any cN, M0."),
      nice("1.3.6", "Offer surgery to people with rectal cancer (cT1-T2, cN1-N2, M0, or cT3-T4, any cN, M0) who have a resectable tumour."),
      ...list("1.2.2", [
        "Advise people with colorectal cancer of possible reasons why their treatment plan might need to change during their care, including: changes from laparoscopic to open surgery or curative to non-curative treatment, and why this change may be the most suitable option for them",
        "the likelihood of having a stoma, why it might be necessary and for how long it might be needed.",
      ]),
      ...list("1.2.4", [
        "Ensure that appropriate specialists discuss possible side effects with people who have had surgery for colorectal cancer, including: altered bowel, urinary and sexual function",
        "physical changes, including anal discharge or bleeding. If relevant, have a trained stoma professional provide information on the care and management of stomas and on learning to live with a stoma.",
      ]),
      ...list("1.6.2", [
        "Give information on low anterior resection syndrome (LARS) to people who will potentially have sphincter-preserving surgery. Advise them to seek help from primary care if they think they have symptoms of LARS, such as: increased frequency of stool",
        "urgency with or without incontinence of stool",
        "feeling of incomplete emptying of the bowels",
        "fragmentation of stool (passing small amounts little and often)",
        "difficulty in differentiating between gas and stool.",
      ]),
      read("1.6.4", "Offer treatment (such as dietary management, laxatives, anti-bulking agents, anti-diarrhoeal agents, or anti-spasmodic agents) in primary care to people with bowel dysfunction symptoms associated with LARS. Seek advice from secondary care if the treatment is not successful."),
    ],
  },
  {
    id: "rectal-defer-surgery", kind: "practice", situation: COMPLETE,
    statement: "For people considering deferral after a complete clinical and radiological response, NICE calls for a discussion of recurrence risk, encouragement to join a trial and national registry data collection.",
    evidence: [nice("1.3.7", "Inform people with a complete clinical and radiological response to neoadjuvant treatment who wish to defer surgery that there is a risk of recurrence, and there are no prognostic factors to guide selection for deferral of surgery. For those who choose to defer, encourage their participation in a clinical trial and ensure that data is collected via a national registry.")],
  },
  {
    id: "rectal-adjuvant-offer", kind: "practice", situation: ADJUVANT, intervention: ["capox"],
    statement: "For pathological stage III rectal cancer after short-course radiotherapy or no preoperative treatment, NICE offers 3 months of CAPOX or, if unsuitable, 3 to 6 months of FOLFOX or 6 months of a single fluoropyrimidine, and notes which of these uses were off label in August 2025.",
    evidence: [
      offer,
      nice("1.3.15, choice factors", "Base the choice on the person's histopathology (for example pT1-T3 and pN1, and pT4 and/or pN2), performance status, personal preferences, any comorbidities and age."),
      { ...read("1.3.15 off-label note (rectal cancer)", "In August 2025, the use of some treatments was off label: capecitabine in combination with oxaliplatin (though CAPOX is common in UK clinical practice) capecitabine and FOLFOX as adjuvant treatment in rectal cancer."), inference: "regulatory" as const },
    ],
  },
  {
    id: "rectal-after-crt-boundary", kind: "practice", situation: AFTER_CRT,
    statement: "NICE limits this stage III rectal adjuvant offer to short-course radiotherapy or no preoperative treatment, leaving the choice after long-course chemoradiotherapy outside its wording.",
    evidence: [offer, nice("1.2.1", "Give people information on all treatment options for colorectal cancer available to them, including: surgery, radiotherapy, systemic anticancer therapy or palliative care the potential benefits, risks, side effects and implications of treatments, for example, possible effects on bowel and sexual function (see also recommendation 1.6.2 in the section on management of low anterior resection syndrome), quality of life and independence.")],
  },
];
