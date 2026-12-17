import type { ClaimInput } from "@/lib/reasoning/argument";
import { STAGE_II_DMMR, STAGE_II_III, STAGE_III, STAGE_III_DMMR, STAGE_III_OLDER } from "./situations";

/**
 * UK guideline practice claims (NICE NG151, checked 2026-12-11), absence claims for questions no randomized trial has
 * answered, and the translation claim for offering oxaliplatin to older patients.
 */
const ON = "2026-12-11";
const NG151_URL = "https://www.nice.org.uk/guidance/ng151/chapter/Recommendations";
/**
 * NG151's information recommendations (1.2.5 to 1.2.7), quoted on the colorectal aid's cards since it was written. Read
 * for the hand-written aid (src/data/decision-tools/colorectal-adjuvant-chemotherapy.ts) on 24 September 2026, and read
 * again word for word on the live page on 12 December 2026 (Wave 21A), unchanged. Dated to the first reading: the NG151
 * record in src/data/reasoning/regulatory.ts is dated 11 December 2026 and is not edited here. A bulleted
 * recommendation is held as one line per item, its stem with the first, so an aid can print the list as a sentence
 * (`joinWith: ", "`) without a word added.
 */
const READ = "2026-09-24";
const info = (rec: string, text: string, item?: number) => ({
  quote: { label: `NICE NG151, recommendation ${rec}${item ? `, list item ${item}` : ""}`, url: NG151_URL, checkedOn: READ, text },
  direction: "supports" as const, inference: "guideline" as const, applicability: {},
});
const list = (rec: string, lines: string[]) => lines.map((text, i) => info(rec, text, i ? i + 1 : undefined));
const ctgov = (cond: string, intr: string, term: string) =>
  `https://clinicaltrials.gov/api/v2/studies?query.cond=${encodeURIComponent(cond)}&query.intr=${encodeURIComponent(intr)}&query.term=${encodeURIComponent(term)}&filter.advanced=${encodeURIComponent("AREA[DesignAllocation]RANDOMIZED")}&pageSize=100`;
const pubmed = (term: string) => `https://pubmed.ncbi.nlm.nih.gov/?term=${encodeURIComponent(term)}`;

const IO_INTR = "atezolizumab OR pembrolizumab OR nivolumab OR dostarlimab OR avelumab OR durvalumab OR sintilimab OR tislelizumab";
const IO_TERM = "adjuvant AND (dMMR OR MSI-H OR mismatch repair)";
const IO_PM = "adjuvant[tiab] AND (colon[tiab] OR colorectal[tiab]) AND (mismatch repair[tiab] OR dMMR[tiab] OR microsatellite[tiab] OR MSI[tiab]) AND (immunotherapy[tiab] OR PD-1[tiab] OR PD-L1[tiab] OR checkpoint[tiab] OR atezolizumab[tiab] OR pembrolizumab[tiab] OR nivolumab[tiab] OR dostarlimab[tiab] OR avelumab[tiab] OR durvalumab[tiab] OR tislelizumab[tiab] OR sintilimab[tiab] OR toripalimab[tiab]) AND randomized controlled trial[pt]";
const OLDER_PM = 'oxaliplatin[tiab] AND adjuvant[tiab] AND (colon[tiab] OR colorectal[tiab]) AND (elderly[tiab] OR "70 years"[tiab] OR "older patients"[tiab]) AND randomized controlled trial[pt]';

const CTDNA_PM = '(ctDNA[tiab] OR "circulating tumor DNA"[tiab]) AND adjuvant[tiab] AND colon[tiab] AND "stage III"[tiab] AND randomized controlled trial[pt]';

export const practiceAndAbsenceClaims: ClaimInput[] = [
  {
    id: "colon-dpd-testing", kind: "practice", situation: STAGE_II_III,
    statement: "The UK medicines regulator advises testing for DPD deficiency before intravenous fluorouracil or capecitabine because deficiency increases the risk of severe or fatal toxicity.",
    evidence: [
      "patients with complete or partial dihydropyrimidine dehydrogenase (DPD) deficiency are at increased risk of severe and fatal toxicity during treatment with medicines containing 5-fluorouracil (intravenous), capecitabine, and tegafur",
      "test all patients for DPD deficiency before initiation of treatment with these products",
    ].map(text => ({
      direction: "supports" as const, inference: "regulatory" as const,
      quote: { label: "MHRA, DPD testing before fluoropyrimidine treatment", checkedOn: "2026-12-12", text,
        url: "https://www.gov.uk/drug-safety-update/5-fluorouracil-intravenous-capecitabine-tegafur-dpd-testing-recommended-before-initiation-to-identify-patients-at-increased-risk-of-severe-and-fatal-toxicity" },
    })),
  },
  {
    id: "colon-no-reported-circulate-us-result",
    statement: "These searches found no reported result from CIRCULATE-US, a randomised trial that uses a tumour DNA blood test after surgery to choose adjuvant chemotherapy for colon cancer.",
    kind: "absence",
    situation: STAGE_III,
    intervention: ["oxaliplatin"],
    searches: [
      { registry: "clinicaltrials.gov", query: "condition: colon cancer; terms: ctDNA AND adjuvant; randomized allocation",
        url: "https://clinicaltrials.gov/api/v2/studies?query.cond=colon%20cancer&query.term=ctDNA%20AND%20adjuvant&filter.advanced=AREA%5BDesignAllocation%5DRANDOMIZED&countTotal=true&pageSize=100",
        on: ON, found: 47, ongoingTrials: ["NCT05174169"],
        reading: "CIRCULATE-US (NCT05174169) is recruiting, with no results posted." },
      { registry: "pubmed", query: CTDNA_PM, url: pubmed(CTDNA_PM), on: ON, found: 6,
        reading: "DYNAMIC-III (PMID 41115959) has reported a different randomised comparison of treatment guided by tumour DNA. None of these reports comes from CIRCULATE-US." },
    ],
  },
  {
    id: "colon-practice-ng151-stage3-offer",
    statement: "NICE NG151 recommends offering 3 months of CAPOX for stage 3 colon cancer, or if unsuitable either 3 to 6 months of FOLFOX or 6 months of a single-agent fluoropyrimidine, choosing by histopathology (pT1-T3 and pN1, and pT4 and/or pN2), performance status, personal preferences, comorbidities and age, and asks teams to stress monitoring side effects such as prolonged sensory symptoms after platinum-based chemotherapy.",
    kind: "practice",
    situation: STAGE_III,
    intervention: ["oxaliplatin", "capecitabine"],
    evidence: [
      { quote: { label: "NICE NG151, recommendation 1.3.18 (colon cancer)", url: NG151_URL, checkedOn: ON,
          text: "For people with stage 3 colon cancer (pT1-4, pN1-2, M0), offer: capecitabine in combination with oxaliplatin (CAPOX) for 3 months, or if this is not suitable either: oxaliplatin in combination with 5-fluorouracil and folinic acid (FOLFOX) for 3 to 6 months, or single-agent fluoropyrimidine (for example, capecitabine) for 6 months." },
        direction: "supports", inference: "guideline", applicability: {} },
      { quote: { label: "NICE NG151, recommendation 1.3.18 (choice factors)", url: NG151_URL, checkedOn: ON,
          text: "Base the choice on the person's histopathology (for example pT1-T3 and pN1, and pT4 and/or pN2), performance status, personal preferences, any comorbidities and age." },
        direction: "supports", inference: "guideline", applicability: {} },
      info("1.2.5", "Emphasise to people the importance of monitoring and managing side effects during non-surgical treatment to try to prevent permanent damage (for example, monitoring prolonged sensory symptoms after platinum-based chemotherapy treatment, which can be a sign that the dose needs to be reduced to minimise future permanent peripheral neuropathy)."),
    ],
  },
  {
    id: "colon-practice-ng151-off-label",
    statement: "NICE NG151 notes that in August 2025 CAPOX and 3 months of adjuvant capecitabine were off-label in stage 3 colon cancer, though CAPOX is common in UK clinical practice.",
    kind: "practice",
    situation: STAGE_III,
    intervention: ["oxaliplatin", "capecitabine"],
    evidence: [
      { quote: { label: "NICE NG151, recommendation 1.3.18 off-label note", url: NG151_URL, checkedOn: ON,
          text: "In August 2025, the use of some treatments was off label: capecitabine in combination with oxaliplatin (though CAPOX is common in UK clinical practice) capecitabine for 3 months' duration of adjuvant treatment." },
        direction: "supports", inference: "regulatory", applicability: {} },
    ],
  },
  {
    id: "colon-practice-ng151-followup",
    statement: "NICE NG151 recommends follow-up for the first 3 years after potentially curative resection of non-metastatic colorectal cancer, including serum CEA and CT of the chest, abdomen and pelvis, with information about short-term, long-term and late side effects and advice to prepare for discharge.",
    kind: "practice",
    situation: { cancer: "colorectal", primarySite: ["colon", "rectum"], phase: ["adjuvant-after-primary-surgery"] },
    evidence: [
      { quote: { label: "NICE NG151, recommendation 1.6.1 (follow-up)", url: NG151_URL, checkedOn: ON,
          text: "For people who have had potentially curative surgical treatment for non-metastatic colorectal cancer, offer follow-up for detection of local recurrence and distant metastases for the first 3 years. Follow-up should include serum carcinoembryonic antigen (CEA) and CT scan of the chest, abdomen and pelvis." },
        direction: "supports", inference: "guideline", applicability: {} },
      ...list("1.2.6", [
        "Give people who have had treatments for colorectal cancer information about possible short-term, long-term, permanent and late side effects which can affect quality of life, including: pain",
        "altered bowel, urinary or sexual function",
        "nerve damage and neuropathy",
        "mental and emotional changes, including anxiety, depression, chemotherapy-related cognitive impairment, and changes to self-perception and social identity.",
      ]),
      ...list("1.2.7", [
        "Help people prepare for discharge after treatment for colorectal cancer by giving them advice on: adapting physical activity to maintain their quality of life",
        "diet, including advice on foods that can cause or contribute to bowel problems such as diarrhoea, flatulence, incontinence and difficulty in emptying the bowels",
        "stopping smoking (see the NICE guideline on tobacco: preventing uptake, promoting quitting and treating dependence)",
        "how long their recovery might take",
        "how, when and where to seek help if side effects become problematic.",
      ]),
    ],
  },
  {
    id: "colon-no-reported-rct-adjuvant-immunotherapy-alone-stage3-dmmr",
    statement: "No randomized trial has reported adjuvant checkpoint blockade without chemotherapy against chemotherapy or chemo-immunotherapy after surgery for stage III mismatch repair-deficient colon cancer; ATOMIC added atezolizumab to mFOLFOX6, and trials testing immunotherapy without adjuvant chemotherapy are still recruiting or have not posted results.",
    kind: "absence",
    situation: STAGE_III_DMMR,
    intervention: ["atezolizumab"],
    searches: [
      { registry: "clinicaltrials.gov", query: `condition: colon cancer; intervention: ${IO_INTR}; terms: ${IO_TERM}; randomized allocation`,
        url: ctgov("colon cancer", IO_INTR, IO_TERM), on: ON, found: 10,
        ongoingTrials: ["NCT05236972"],
        reading: "Only ATOMIC (NCT02912559, active not recruiting, results posted) has reported, and it combined atezolizumab with mFOLFOX6 rather than replacing chemotherapy. POLEM (NCT03827044, avelumab after 5-FU chemotherapy) was terminated without results. AZUR-2 (NCT05855200, perioperative dostarlimab, recruiting, estimated March 2029) starts before surgery. NCT05118724 (atezolizumab +/- IMM-101 in stage III disease for people ineligible for or declining oxaliplatin, active not recruiting, estimated April 2027) has no chemotherapy comparator or posted results. The remaining records are metastatic, neoadjuvant, rectal or ctDNA-guided (NCT03803553) studies without adjuvant monotherapy results. A broader colorectal search also finds PACE (NCT05236972, adjuvant sintilimab vs CAPOX in stage III dMMR, recruiting, no posted results)." },
      { registry: "pubmed", query: IO_PM, url: pubmed(IO_PM), on: ON, found: 6,
        reading: "ATOMIC (PMID 41880612, NEJM 2026) is the only published adjuvant randomized trial, testing atezolizumab plus mFOLFOX6 against mFOLFOX6 alone. The other five records are neoadjuvant (AZUR-4 PMID 42928532, OPTICAL-2 PMID 42134324, PICC PMID 34688374) or metastatic (AtezoTRIBE PMID 35636444, MIROX PMID 34954864)." },
    ],
  },
  {
    id: "colon-no-reported-rct-adjuvant-immunotherapy-stage2-dmmr",
    statement: "No randomized trial has reported adjuvant checkpoint blockade for resected stage II mismatch repair-deficient colon cancer; the registered trial identified in high-risk stage II disease has not posted results.",
    kind: "absence",
    situation: STAGE_II_DMMR,
    intervention: ["atezolizumab"],
    searches: [
      { registry: "clinicaltrials.gov", query: `condition: colon cancer; intervention: ${IO_INTR}; terms: ${IO_TERM}; randomized allocation`,
        url: ctgov("colon cancer", IO_INTR, IO_TERM), on: ON, found: 10,
        ongoingTrials: ["NCT06520683"],
        reading: "NCT06520683 compares two cycles of adjuvant tislelizumab with or without chemotherapy against standard care in high-risk stage II dMMR/MSI-H disease (recruiting, estimated November 2027, no results posted). The title of NCT05118724 mentions high-risk stage II, but its eligibility criteria require stage III for both the main study and the perioperative substudy. ATOMIC (NCT02912559) enrolled stage III disease only." },
      { registry: "pubmed", query: IO_PM, url: pubmed(IO_PM), on: ON, found: 6,
        reading: "Only ATOMIC (PMID 41880612, stage III only) reports adjuvant immunotherapy; no published randomized trial reports adjuvant immunotherapy in stage II dMMR colon cancer." },
    ],
  },
  {
    id: "colon-no-reported-rct-oxaliplatin-dedicated-older-stage3",
    statement: "No randomized trial restricted to older people with stage III colon cancer has reported disease-free or overall survival comparing oxaliplatin plus a fluoropyrimidine against a fluoropyrimidine alone; ADAGE has published a preliminary tolerance analysis only, and NCT06888843 is still recruiting.",
    kind: "absence",
    situation: STAGE_III_OLDER,
    intervention: ["oxaliplatin"],
    comparator: ["fluorouracil"],
    searches: [
      { registry: "clinicaltrials.gov", query: "condition: colon cancer; intervention: oxaliplatin; terms: adjuvant AND (elderly OR older OR 70); randomized allocation",
        url: ctgov("colon cancer", "oxaliplatin", "adjuvant AND (elderly OR older OR 70)"), on: ON, found: 5,
        ongoingTrials: ["NCT06888843"],
        reading: "One study randomizes capecitabine with or without oxaliplatin specifically in patients aged 70 to 90 with stage III colorectal cancer: NCT06888843 (recruiting, no results posted). The other four test neoadjuvant or ctDNA-guided strategies (NCT06293625, NCT05427669, NCT04120701, NCT05954078)." },
      { registry: "pubmed", query: OLDER_PM, url: pubmed(OLDER_PM), on: ON, found: 9,
        reading: "PRODIGE 34-FFCD / ADAGE (PMID 36115817, 2023) reported preliminary tolerance in 491 patients over 70 years with stage III colon cancer, with no efficacy endpoints yet. LC-ACEC (PMID 26021722) is a protocol for low-dose capecitabine. The remaining records are all-age trials or subgroup analyses (NSABP C-07 PMID 21859995, N0147 PMID 22474202, ACCENT sex analysis PMID 23810482, CAO/ARO/AIO-04 rectal PMID 29873684, PROPHYLOCHIP PMID 32717180, AtezoTRIBE PMID 35636444, NRG rectal QoL PMID 35749631)." },
    ],
  },
  {
    id: "colon-oxaliplatin-translation-to-older",
    statement: "Offering oxaliplatin to a fit patient aged 70 or older with stage III colon cancer assumes the stage III overall survival benefit seen across all ages carries over despite ACCENT's null pooled estimate in older patients (overall survival hazard ratio 1.04, 95% CI 0.85 to 1.27).",
    kind: "translation",
    situation: STAGE_III_OLDER,
    outcome: { endpoint: "overall-survival" },
    intervention: ["oxaliplatin"],
    comparator: ["fluorouracil"],
    premises: ["colon-oxaliplatin-os-stage3", "colon-oxaliplatin-older", "colon-no-reported-rct-oxaliplatin-dedicated-older-stage3"],
    assumptions: [
      {
        id: "stage-iii-benefit-in-older-patients",
        kind: "effect-homogeneity",
        statement: "Assumes the non-significant age-by-treatment interaction in ACCENT reflects limited power and competing non-cancer deaths rather than true loss of oxaliplatin efficacy in fit people aged 70 or older; no dedicated randomized trial in older patients has yet reported survival.",
        from: ["colon-oxaliplatin-os-stage3"],
        bridges: ["ageBand"],
        carries: "relative-effect",
        failsTo: "no-effect",
        untestedPer: "colon-no-reported-rct-oxaliplatin-dedicated-older-stage3",
      },
      {
        id: "pooled-null-informs-stage-iii",
        kind: "effect-homogeneity",
        statement: "ACCENT's pooled survival result for older people with stage II or III disease can raise doubt about benefit in stage III alone without settling that question.",
        from: ["colon-oxaliplatin-older"],
        bridges: ["clinicalStage"],
        carries: "null-effect",
        failsTo: "source-does-not-apply",
      },
    ],
  },
];
