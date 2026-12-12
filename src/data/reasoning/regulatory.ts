import { z } from "zod";

/**
 * THE REGULATORY CHAIN.
 *
 * One record per appraisal, guideline version, approval or label that a claim or a decision-tool card quotes, with the
 * date and status the source itself states and the claims and cards that rest on it. It is typed so that "what changed
 * between the snapshot we reasoned from and today" is a query (`replayRegulatoryAsOf`, in src/lib/reasoning/
 * statements.ts) and not a re-read.
 *
 * Nothing in it is remembered. Every identifier, URL and date below is one the slices and tools already hold:
 *
 *   - NICE guidance numbers, URLs and "(March 2019, last updated March 2024)"-style dates are read from the labels of
 *     the quotes in src/data/reasoning/* and src/data/decision-tools/*. NICE rewrites a chapter without always moving
 *     that header, so the date here is what the label says, not a promise: the content hash of each quoted
 *     recommendation (statements.ts) is what detects a change. Where a label gives a month, the date is the month; where
 *     it gives a year, the year. Nothing is rounded to a day.
 *   - TA1052's termination date is the quoted line "Terminated: 2 April 2025". The Optune Pax approval date is the
 *     quoted line "February 12, 2026". The KEYTRUDA label date is the label's own "effective 16 October 2026".
 *   - Where no source we hold dates a label or approval (the Kadcyla and Enhertu labels, the zenocutuzumab approval, the
 *     Teysuno EPAR), the record has no `effectiveDate` and says so in `note`; replay lists it as undated and does not
 *     guess. Reading the date from the regulator is the way to close that gap.
 *
 * A guideline that was updated in place is two records on one URL: the first publication (`superseded`, with the status
 * it held while in force in `inForceStatus`) and the version the quotes were read from, which `supersedes` it. The
 * affected claims and cards sit on the later record, since the quotes are of that text. They are checked against the
 * registry by src/lib/reasoning/statements.test.ts, so a claim that starts quoting a NICE page without being listed
 * here fails there.
 */
const id = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "ids are kebab-case");
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

export const REGULATORY_AUTHORITIES = ["NICE", "FDA", "EMA"] as const;
export const REGULATORY_STATUSES = [
  "recommended", "optimized", "not-recommended", "terminated", "withdrawn", "superseded", "active-label", "guidance",
] as const;
export type RegulatoryStatus = (typeof REGULATORY_STATUSES)[number];

export const RegulatoryRecordSchema = z.strictObject({
  id,
  authority: z.enum(REGULATORY_AUTHORITIES),
  /** The regulator's own identifier: `TA886`, `NG131`, a label's DailyMed set id, a product name. */
  identifier: z.string().min(1),
  /**
   * recommended: NICE recommends it. optimized: recommended only in a stated subgroup or on stated terms ("only if").
   * not-recommended: NICE does not recommend it. terminated: NICE made no recommendation because the company did not
   * submit. withdrawn: taken back. superseded: replaced by a later record. active-label: an approval or label in
   * force. guidance: a guideline, in force.
   */
  status: z.enum(REGULATORY_STATUSES),
  /** For a superseded record, the status it held while it was the current one. */
  inForceStatus: z.enum(REGULATORY_STATUSES).exclude(["superseded"]).optional(),
  /** When the status began, as precisely as the source says: `2023`, `2023-05`, `2023-05-02`. Absent when no source we hold dates it. */
  effectiveDate: z.string().regex(/^\d{4}(-\d{2}(-\d{2})?)?$/).optional(),
  /** The latest date a quote of this document was read from it. */
  checkedOn: isoDate,
  /** The record this one replaced. */
  supersedes: id.optional(),
  summary: z.string().min(1),
  /** Why there is no effective date, when there is none. */
  note: z.string().min(1).optional(),
  url: z.httpUrl(),
  /** Claims with a quote of this document as evidence, or a defeater aimed at them that quotes it. */
  affectedClaims: z.array(id),
  /** Decision-tool cards (`tool#card`) that quote this document. */
  affectedToolCards: z.array(z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*#[a-z0-9]+(-[a-z0-9]+)*$/)),
}).refine(r => r.status !== "superseded" || r.inForceStatus !== undefined, "A superseded record says what it was while in force")
  .refine(r => r.effectiveDate !== undefined || r.note !== undefined, "A record with no effective date says why");
export type RegulatoryRecord = z.infer<typeof RegulatoryRecordSchema>;
export type RegulatoryRecordInput = z.input<typeof RegulatoryRecordSchema>;

const NG101_CLAIMS = [
  "bsurg-arm-info", "bsurg-clear", "bsurg-delay", "bsurg-discuss", "bsurg-further", "bsurg-implant", "bsurg-margin",
  "bsurg-margin-change", "bsurg-omit", "bsurg-omit-rates", "bsurg-pmrt", "bsurg-pmrt-low", "bsurg-reconstruct",
  "bsurg-scan", "bsurg-schedule", "bsurg-share", "bsurg-stage", "bsurg-timing", "bsurg-trade", "bsurg-whole",
];
const NG101_CARDS = [
  "breast-radiotherapy-decision#implant-15f", "breast-radiotherapy-decision#omit-rt", "breast-surgery-choice#ask-your-team", "breast-surgery-choice#axilla-clearance",
  "breast-surgery-choice#axilla-sentinel", "breast-surgery-choice#axilla-unknown", "breast-surgery-choice#bcs-first",
  "breast-surgery-choice#lymphoedema-whatever-you-choose", "breast-surgery-choice#margins-and-second-operation",
  "breast-surgery-choice#previous-radiotherapy", "breast-surgery-choice#radiotherapy-after-bcs",
  "breast-surgery-choice#radiotherapy-after-mastectomy", "breast-surgery-choice#radiotherapy-omission",
  "breast-surgery-choice#reconstruction-declined", "breast-surgery-choice#reconstruction-offer",
  "breast-surgery-choice#reconstruction-undecided", "tnbc-after-chemotherapy#follow-up",
  "tnbc-after-chemotherapy#get-tested",
];

const NG122_CLAIMS = [
  "nsclc-ng122-adjuvant-alectinib", "nsclc-ng122-adjuvant-atezolizumab", "nsclc-ng122-adjuvant-chemotherapy",
  "nsclc-ng122-adjuvant-osimertinib", "nsclc-ng122-cardiac-thresholds",
  "nsclc-ng122-durvalumab-after-chemoradiotherapy", "nsclc-ng122-lung-function-thresholds",
  "nsclc-ng122-neoadjuvant-immunotherapy", "nsclc-ng122-radiotherapy-schedules", "nsclc-ng122-trimodality-timing",
];
const NG122_CARDS = [
  "lung-early-stage#assessed-by-both", "lung-early-stage#chemoradiotherapy-if-declining-surgery",
  "lung-early-stage#chemoradiotherapy-then-durvalumab", "lung-early-stage#lobectomy-offer",
  "lung-early-stage#lung-function-tests", "lung-early-stage#perioperative-treatment",
  "lung-early-stage#pet-ct-first", "lung-early-stage#predicted-postop-low",
  "lung-early-stage#radical-radiotherapy-alternative", "lung-early-stage#sabr-if-declining-surgery",
  "lung-early-stage#stop-smoking", "lung-early-stage#sublobar-or-sabr", "lung-early-stage#team",
  "lung-early-stage#thoracoscore-consent",
];

const NG131_CLAIMS = [
  "prostate-adt", "prostate-aid", "prostate-boost", "prostate-box", "prostate-box-bowel", "prostate-box-progression",
  "prostate-box-sexual", "prostate-box-survival", "prostate-box-urinary", "prostate-continence",
  "prostate-counselling", "prostate-cpg1", "prostate-cpg2", "prostate-cpg3", "prostate-docetaxel",
  "prostate-docetaxel-box", "prostate-docetaxel-harms", "prostate-extension", "prostate-focal", "prostate-follow-up",
  "prostate-high", "prostate-relapse", "prostate-risk", "prostate-schedule", "prostate-sexual",
  "prostate-surveillance", "prostate-switch", "prostate-waiting",
];
const NG131_CARDS = [
  "prostate-localised#adt-with-radiotherapy", "prostate-localised#continence-services",
  "prostate-localised#cpg1-active-surveillance", "prostate-localised#cpg2-three-way-choice",
  "prostate-localised#cpg3-radical-first", "prostate-localised#cpg4-5-no-surveillance",
  "prostate-localised#decision-aid-and-nomograms", "prostate-localised#docetaxel-high-risk",
  "prostate-localised#hifu-cryotherapy", "prostate-localised#not-suitable-watchful-waiting",
  "prostate-localised#progression-and-follow-up", "prostate-localised#protect-bowel",
  "prostate-localised#protect-sexual", "prostate-localised#protect-survival", "prostate-localised#protect-urinary",
  "prostate-localised#radiotherapy-schedule", "prostate-localised#risk-unknown",
  "prostate-localised#sexual-services", "prostate-localised#surveillance-protocol",
  "prostate-localised#warned-before-treatment",
];

const NG151_CLAIMS = [
  "colon-practice-ng151-followup", "colon-practice-ng151-off-label", "colon-practice-ng151-stage3-offer",
  "rectal-adjuvant-offer", "rectal-after-crt-boundary", "rectal-defer-surgery", "rectal-early-options",
  "rectal-preoperative-offer",
];
const NG151_CARDS = [
  "colorectal-adjuvant-chemotherapy#colon-stage3-capox", "colorectal-adjuvant-chemotherapy#dpd-and-monitoring",
  "colorectal-adjuvant-chemotherapy#duration-choice", "colorectal-adjuvant-chemotherapy#follow-up",
  "colorectal-adjuvant-chemotherapy#no-oxaliplatin", "colorectal-adjuvant-chemotherapy#off-label-note",
  "colorectal-adjuvant-chemotherapy#rectal-after-chemoradiotherapy", "colorectal-adjuvant-chemotherapy#rectal-lars",
  "colorectal-adjuvant-chemotherapy#rectal-off-label",
  "colorectal-adjuvant-chemotherapy#rectal-stage3-capox", "colorectal-adjuvant-chemotherapy#stage1-colon",
  "colorectal-adjuvant-chemotherapy#stage1-rectal", "colorectal-adjuvant-chemotherapy#stage2-no-recommendation",
  "colorectal-adjuvant-chemotherapy#stoma-information", "colorectal-adjuvant-chemotherapy#team",
  "rectal-neoadjuvant-decision#rectal-adjuvant", "rectal-neoadjuvant-decision#rectal-after-crt",
  "rectal-neoadjuvant-decision#rectal-early", "rectal-neoadjuvant-decision#rectal-standard",
  "rectal-neoadjuvant-decision#rectal-surveillance",
];

const NG85_CLAIMS = [
  "panc-bypass", "panc-drain-advanced", "panc-drain-preop", "panc-drain-wait", "panc-local-radiation",
  "panc-nice-adjuvant", "panc-nice-adjuvant-single", "panc-nice-borderline", "panc-nice-less-fit", "panc-nice-local",
  "panc-nice-local-single", "panc-nice-met", "panc-nice-single", "panc-nice-surgery", "panc-no-drain",
  "panc-second-line", "panc-support", "panc-team",
];
const NG85_CARDS = [
  "pancreatic-first-treatment#after-surgery-chemo", "pancreatic-first-treatment#borderline-chemo-first",
  "pancreatic-first-treatment#bypass-if-unresectable-at-surgery",
  "pancreatic-first-treatment#jaundice-before-chemo-stent", "pancreatic-first-treatment#la-not-fit",
  "pancreatic-first-treatment#locally-advanced-chemo", "pancreatic-first-treatment#metastatic-fit",
  "pancreatic-first-treatment#metastatic-less-fit", "pancreatic-first-treatment#metastatic-not-fit",
  "pancreatic-first-treatment#resectable-jaundice-no-drain", "pancreatic-first-treatment#resectable-jaundice-stent",
  "pancreatic-first-treatment#second-line", "pancreatic-first-treatment#supportive-throughout",
  "pancreatic-first-treatment#surgery-first", "pancreatic-first-treatment#team",
  "pancreatic-first-treatment#unresectable-jaundice-stent",
];

const NO_DATE = "No effective date appears in the quotes, labels or tool data we hold; it is not guessed.";

const RECORDS: RegulatoryRecordInput[] = [
  // ---- NICE guidelines: first publication, then the version the quotes were read from -----------------------------
  { id: "nice-ng101-2018", authority: "NICE", identifier: "NG101", status: "superseded", inForceStatus: "guidance", effectiveDate: "2018", checkedOn: "2026-12-11",
    url: "https://www.nice.org.uk/guidance/ng101/chapter/Recommendations",
    summary: "NG101, early and locally advanced breast cancer, as first published: the label reads \"(2018, updated 2025)\".",
    affectedClaims: [], affectedToolCards: [] },
  { id: "nice-ng101-2025-04", authority: "NICE", identifier: "NG101", status: "guidance", effectiveDate: "2025-04", checkedOn: "2026-12-11", supersedes: "nice-ng101-2018",
    url: "https://www.nice.org.uk/guidance/ng101/chapter/Recommendations",
    summary: "NG101 as checked: the tool label reads \"(updated April 2025)\" and the claim label \"(2018, updated 2025)\".",
    affectedClaims: NG101_CLAIMS, affectedToolCards: NG101_CARDS },
  { id: "nice-ng122-2019-03", authority: "NICE", identifier: "NG122", status: "superseded", inForceStatus: "guidance", effectiveDate: "2019-03", checkedOn: "2026-12-11",
    url: "https://www.nice.org.uk/guidance/ng122/chapter/Management",
    summary: "NG122, lung cancer, as first published: the label reads \"(March 2019, last updated March 2024)\".",
    affectedClaims: [], affectedToolCards: [] },
  { id: "nice-ng122-2024-03", authority: "NICE", identifier: "NG122", status: "guidance", effectiveDate: "2024-03", checkedOn: "2026-12-11", supersedes: "nice-ng122-2019-03",
    url: "https://www.nice.org.uk/guidance/ng122/chapter/Management",
    summary: "NG122 as checked: \"last updated March 2024\" on the management and the diagnosis-and-staging chapters.",
    affectedClaims: NG122_CLAIMS, affectedToolCards: NG122_CARDS },
  { id: "nice-ng131-2019-05", authority: "NICE", identifier: "NG131", status: "superseded", inForceStatus: "guidance", effectiveDate: "2019-05", checkedOn: "2026-12-11",
    url: "https://www.nice.org.uk/guidance/ng131/chapter/Recommendations",
    summary: "NG131, prostate cancer, as first published: the label reads \"(May 2019, last updated 15 December 2021)\".",
    affectedClaims: [], affectedToolCards: [] },
  { id: "nice-ng131-2021-12-15", authority: "NICE", identifier: "NG131", status: "guidance", effectiveDate: "2021-12-15", checkedOn: "2026-12-11", supersedes: "nice-ng131-2019-05",
    url: "https://www.nice.org.uk/guidance/ng131/chapter/Recommendations",
    summary: "NG131 as checked: \"last updated 15 December 2021\".",
    affectedClaims: NG131_CLAIMS, affectedToolCards: NG131_CARDS },
  { id: "nice-ng151-2020-01", authority: "NICE", identifier: "NG151", status: "superseded", inForceStatus: "guidance", effectiveDate: "2020-01", checkedOn: "2026-12-11",
    url: "https://www.nice.org.uk/guidance/ng151/chapter/Recommendations",
    summary: "NG151, colorectal cancer, as first published: the label reads \"(January 2020, last updated December 2021)\".",
    affectedClaims: [], affectedToolCards: [] },
  { id: "nice-ng151-2021-12", authority: "NICE", identifier: "NG151", status: "guidance", effectiveDate: "2021-12", checkedOn: "2026-12-11", supersedes: "nice-ng151-2020-01",
    url: "https://www.nice.org.uk/guidance/ng151/chapter/Recommendations",
    summary: "NG151 as checked: \"last updated December 2021\". One quoted line records that in August 2025 some of the treatments were off label.",
    affectedClaims: NG151_CLAIMS, affectedToolCards: NG151_CARDS },
  { id: "nice-ng85-2018-02", authority: "NICE", identifier: "NG85", status: "guidance", effectiveDate: "2018-02", checkedOn: "2026-12-11",
    url: "https://www.nice.org.uk/guidance/ng85/chapter/Recommendations",
    summary: "NG85, pancreatic cancer in adults: the label reads \"(February 2018, with later notes)\". No update date is stated.",
    affectedClaims: NG85_CLAIMS, affectedToolCards: NG85_CARDS },
  { id: "nice-csg8-2010", authority: "NICE", identifier: "CSG8", status: "guidance", effectiveDate: "2010", checkedOn: "2026-12-11",
    url: "https://www.nice.org.uk/guidance/csg8/resources/improving-outcomes-for-people-with-skin-tumours-including-melanoma-2010-partial-update-pdf-773380189",
    summary: "CSG8, improving outcomes for people with skin tumours including melanoma: the document is titled \"2010 partial update\" in its URL.",
    affectedClaims: ["bcc-community"], affectedToolCards: [] },
  // ---- NICE technology appraisals --------------------------------------------------------------------------------
  { id: "nice-ta440-2017-04", authority: "NICE", identifier: "TA440", status: "not-recommended", effectiveDate: "2017-04", checkedOn: "2026-09-24",
    url: "https://www.nice.org.uk/guidance/ta440/chapter/1-Recommendations",
    summary: "TA440: pegylated liposomal irinotecan with 5-fluorouracil and leucovorin is not recommended for metastatic pancreatic adenocarcinoma that has progressed after gemcitabine-based therapy (label: April 2017).",
    affectedClaims: [], affectedToolCards: ["pancreatic-first-treatment#second-line"] },
  { id: "nice-ta476-2017-09", authority: "NICE", identifier: "TA476", status: "optimized", effectiveDate: "2017-09", checkedOn: "2026-12-11",
    url: "https://www.nice.org.uk/guidance/ta476/chapter/1-Recommendations",
    summary: "TA476: nab-paclitaxel with gemcitabine is recommended for untreated metastatic pancreatic adenocarcinoma only if other combination chemotherapies are unsuitable and the company provides the discount agreed in the patient access scheme (label: September 2017).",
    affectedClaims: ["panc-nice-less-fit"], affectedToolCards: ["pancreatic-first-treatment#metastatic-less-fit"] },
  { id: "nice-ta851-2022-12", authority: "NICE", identifier: "TA851", status: "recommended", effectiveDate: "2022-12", checkedOn: "2026-09-24",
    url: "https://www.nice.org.uk/guidance/ta851/chapter/1-Recommendations",
    summary: "TA851: pembrolizumab with chemotherapy, then alone after surgery, for high-risk early or locally advanced triple-negative breast cancer (label: December 2022).",
    affectedClaims: [], affectedToolCards: ["tnbc-after-chemotherapy#no-pembro", "tnbc-after-chemotherapy#pembro-continues"] },
  { id: "nice-ta886-2023-05", authority: "NICE", identifier: "TA886", status: "recommended", effectiveDate: "2023-05", checkedOn: "2026-09-24",
    url: "https://www.nice.org.uk/guidance/ta886/chapter/1-Recommendations",
    summary: "TA886: olaparib, alone or with endocrine therapy, for HER2-negative high-risk early breast cancer with germline BRCA1 or 2 mutations after chemotherapy (label: May 2023).",
    affectedClaims: [], affectedToolCards: ["tnbc-after-chemotherapy#get-tested", "tnbc-after-chemotherapy#olaparib", "tnbc-after-chemotherapy#pcr-brca"] },
  { id: "nice-ta1052-2025-04-02", authority: "NICE", identifier: "TA1052", status: "terminated", effectiveDate: "2025-04-02", checkedOn: "2026-12-11",
    url: "https://www.nice.org.uk/guidance/ta1052",
    summary: "TA1052: NICE is unable to make a recommendation on NALIRIFOX for untreated metastatic pancreatic cancer because the company did not provide an evidence submission. The page reads \"Terminated: 2 April 2025\".",
    affectedClaims: ["panc-nalirifox-access"], affectedToolCards: [] },
  { id: "nice-ta661-2020-11-25", authority: "NICE", identifier: "TA661", status: "optimized", effectiveDate: "2020-11-25", checkedOn: "2026-12-11",
    url: "https://www.nice.org.uk/guidance/ta661/chapter/1-Recommendations",
    summary: "TA661: pembrolizumab is recommended for untreated metastatic or unresectable recurrent head and neck squamous cell carcinoma with a combined positive score of 1 or more, only as a monotherapy, stopped at 2 years, with the commercial arrangement. The page reads \"Published: 25 November 2020\".",
    affectedClaims: ["hn-nice-ta661"], affectedToolCards: ["hnscc-treatment-decision#hn-pembrolizumab-alone", "hnscc-treatment-decision#hn-pembrolizumab-chemotherapy"] },
  { id: "nice-ta857-2023-01-11", authority: "NICE", identifier: "TA857", status: "optimized", effectiveDate: "2023-01-11", checkedOn: "2026-12-11",
    url: "https://www.nice.org.uk/guidance/ta857/chapter/1-Recommendations",
    summary: "TA857: nivolumab with platinum- and fluoropyrimidine-based chemotherapy is recommended for untreated HER2-negative advanced or metastatic gastric, junction or oesophageal adenocarcinoma with a combined positive score of 5 or more, only on the commercial arrangement. The page reads \"Published: 11 January 2023\".",
    affectedClaims: ["gge-nice-ta857"], affectedToolCards: ["gastric-gej-treatment-decision#gge-nivolumab"] },
  { id: "nice-ta737-2021-10-20", authority: "NICE", identifier: "TA737", status: "optimized", effectiveDate: "2021-10-20", checkedOn: "2026-12-11",
    url: "https://www.nice.org.uk/guidance/ta737/chapter/1-Recommendations",
    summary: "TA737: pembrolizumab with platinum- and fluoropyrimidine-based chemotherapy is recommended, within its marketing authorisation, for untreated locally advanced unresectable or metastatic carcinoma of the oesophagus with a combined positive score of 10 or more, only on the commercial arrangement. The page reads \"Published: 20 October 2021\".",
    affectedClaims: ["oes-nice-ta737"], affectedToolCards: ["oesophageal-treatment-decision#oes-pembro", "oesophageal-treatment-decision#oes-pembro-adeno"] },
  { id: "nice-ta746-2021-11-17", authority: "NICE", identifier: "TA746", status: "optimized", effectiveDate: "2021-11-17", checkedOn: "2026-12-11",
    url: "https://www.nice.org.uk/guidance/ta746/chapter/1-Recommendations",
    summary: "TA746: nivolumab is recommended, within its marketing authorisation, for adjuvant treatment of completely resected oesophageal or junction cancer with residual disease after neoadjuvant chemoradiotherapy, only on the commercial arrangement. The page reads \"Published: 17 November 2021\".",
    affectedClaims: ["oes-nice-ta746"], affectedToolCards: ["oesophageal-treatment-decision#oes-adjuvant"] },
  { id: "nice-ta865-2023-02-08", authority: "NICE", identifier: "TA865", status: "optimized", effectiveDate: "2023-02-08", checkedOn: "2026-12-11",
    url: "https://www.nice.org.uk/guidance/ta865/chapter/1-Recommendations",
    summary: "TA865: nivolumab with fluoropyrimidine- and platinum-based chemotherapy is recommended for untreated unresectable advanced, recurrent or metastatic oesophageal squamous cell carcinoma with PD-L1 expression of 1% or more, only if pembrolizumab with chemotherapy is not suitable and on the commercial arrangement. The page reads \"Published: 8 February 2023\".",
    affectedClaims: ["oes-nice-ta865"], affectedToolCards: ["oesophageal-treatment-decision#oes-nivo-chemo"] },
  { id: "nice-ta1119-2026-01-07", authority: "NICE", identifier: "TA1119", status: "optimized", effectiveDate: "2026-01-07", checkedOn: "2026-12-11",
    url: "https://www.nice.org.uk/guidance/ta1119/chapter/1-Recommendations",
    summary: "TA1119: venetoclax plus obinutuzumab can be used, within its marketing authorisation, for untreated chronic lymphocytic leukaemia in adults, only if the companies provide the technologies on the commercial arrangements. The TA663 page says it was updated and replaced by this guidance. The page reads \"Published: 7 January 2026\".",
    affectedClaims: ["cll-nice-ta1119"], affectedToolCards: ["cll-treatment-decision#cll-venetoclax-obinutuzumab"] },
  { id: "nice-ta891-2023-05-31", authority: "NICE", identifier: "TA891", status: "optimized", effectiveDate: "2023-05-31", checkedOn: "2026-12-11",
    url: "https://www.nice.org.uk/guidance/ta891/chapter/1-Recommendations",
    summary: "TA891: ibrutinib plus venetoclax is recommended, within its marketing authorisation, for untreated chronic lymphocytic leukaemia in adults, only if the companies provide both drugs on the commercial arrangements. The page reads \"Published: 31 May 2023\".",
    affectedClaims: ["cll-nice-ta891"], affectedToolCards: ["cll-treatment-decision#cll-ibrutinib-venetoclax"] },
  { id: "nice-ta689-2021-04-21", authority: "NICE", identifier: "TA689", status: "optimized", effectiveDate: "2021-04-21", checkedOn: "2026-12-11",
    url: "https://www.nice.org.uk/guidance/ta689/chapter/1-Recommendations",
    summary: "TA689: acalabrutinib alone is recommended for untreated chronic lymphocytic leukaemia only with a 17p deletion or TP53 mutation, or when fludarabine with cyclophosphamide and rituximab, or bendamustine with rituximab, is unsuitable, and on the commercial arrangement. NICE made no recommendation on acalabrutinib with obinutuzumab because the company did not submit data for the combination. The page reads \"Published: 21 April 2021\".",
    affectedClaims: ["cll-nice-ta689-monotherapy", "cll-nice-ta689-obinutuzumab"], affectedToolCards: ["cll-treatment-decision#cll-acalabrutinib-alone", "cll-treatment-decision#cll-acalabrutinib-obinutuzumab"] },
  { id: "nice-ta931-2023-11-22", authority: "NICE", identifier: "TA931", status: "optimized", effectiveDate: "2023-11-22", checkedOn: "2026-12-11",
    url: "https://www.nice.org.uk/guidance/ta931/chapter/1-Recommendations",
    summary: "TA931: zanubrutinib is recommended for chronic lymphocytic leukaemia in adults only when untreated with a 17p deletion or TP53 mutation, or when fludarabine with cyclophosphamide and rituximab, or bendamustine with rituximab, is unsuitable, or when relapsed or refractory, and on the commercial arrangement. The page reads \"Published: 22 November 2023\".",
    affectedClaims: ["cll-nice-ta931"], affectedToolCards: ["cll-treatment-decision#cll-zanubrutinib-first-line", "cll-treatment-decision#cll-zanubrutinib-relapsed"] },
  // ---- US approvals and labels ------------------------------------------------------------------------------------
  { id: "fda-optune-pax-2026-02-12", authority: "FDA", identifier: "Optune Pax, premarket approval", status: "active-label", effectiveDate: "2026-02-12", checkedOn: "2026-12-11",
    url: "https://www.fda.gov/news-events/press-announcements/fda-approves-first-its-kind-device-treat-pancreatic-cancer",
    summary: "FDA approved Optune Pax for adults with locally advanced pancreatic cancer through the premarket approval pathway; the announcement is dated February 12, 2026.",
    affectedClaims: ["panc-fields-access"], affectedToolCards: [] },
  { id: "fda-zenocutuzumab-accelerated-approval", authority: "FDA", identifier: "zenocutuzumab-zbco, accelerated approval", status: "active-label", checkedOn: "2026-12-11",
    url: "https://www.fda.gov/drugs/cancer-approvals/fda-grants-accelerated-approval-zenocutuzumab-zbco-non-small-cell-lung-cancer-and-pancreatic",
    summary: "FDA accelerated approval for advanced, unresectable or metastatic pancreatic adenocarcinoma with an NRG1 gene fusion and progression on or after prior systemic therapy.",
    note: NO_DATE, affectedClaims: ["panc-nrg-sequence"], affectedToolCards: [] },
  { id: "fda-keytruda-label-2026-10-16", authority: "FDA", identifier: "KEYTRUDA (pembrolizumab) US prescribing information, DailyMed set id 9333c79b-d487-4538-a9f0-71b91a02b287", status: "active-label", effectiveDate: "2026-10-16", checkedOn: "2026-12-11",
    url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=9333c79b-d487-4538-a9f0-71b91a02b287",
    summary: "KEYTRUDA label as quoted for KEYNOTE-091 (section 14), for the first-line head and neck indications and for the oesophageal indication with a combined positive score of 1 or more: the quote's label reads \"DailyMed, effective 16 October 2026\". A defeater records that the label's cut is later than the paper's.",
    affectedClaims: ["gge-k859-cps0-label", "gge-us-label-pembrolizumab", "gyn-label-a18-stage", "gyn-us-label-first-line", "gyn-us-label-k775", "hn-us-label-first-line", "nsclc-no-reported-os-benefit-adjuvant-pembrolizumab", "nsclc-pembrolizumab-adjuvant-after-chemotherapy", "nsclc-pembrolizumab-adjuvant-without-chemotherapy", "oes-us-label-pembrolizumab"], affectedToolCards: ["gastric-gej-treatment-decision#gge-pembrolizumab", "gyn-cervical-decision#gyn-a18", "gyn-endometrial-decision#gyn-lenvatinib-pembrolizumab", "hnscc-treatment-decision#hn-pembrolizumab-alone", "oesophageal-treatment-decision#oes-pembro", "oesophageal-treatment-decision#oes-pembro-adeno"] },
  { id: "fda-keytruda-hnscc-perioperative-2025-06-12", authority: "FDA", identifier: "pembrolizumab, neoadjuvant and adjuvant treatment of resectable locally advanced head and neck squamous cell carcinoma", status: "active-label", effectiveDate: "2025-06-12", checkedOn: "2026-12-11",
    url: "https://www.fda.gov/drugs/resources-information-approved-drugs/fda-approves-neoadjuvant-and-adjuvant-pembrolizumab-resectable-locally-advanced-head-and-neck",
    summary: "FDA approved pembrolizumab on 12 June 2025 for resectable locally advanced head and neck squamous cell carcinoma whose tumours express PD-L1 (combined positive score 1 or more), as neoadjuvant treatment, then adjuvant treatment with radiotherapy with or without cisplatin, then alone. The KEYNOTE-689 report covered all participants, including those below 1.",
    affectedClaims: ["hn-fda-perioperative-cps1"], affectedToolCards: ["hnscc-treatment-decision#hn-perioperative-pembrolizumab"] },
  { id: "fda-opdivo-label-2026-08-12", authority: "FDA", identifier: "Opdivo (nivolumab) US prescribing information, DailyMed set id f570b9c4-6846-4de2-abfa-4d0a4ae4e394", status: "active-label", effectiveDate: "2026-08-12", checkedOn: "2026-12-11",
    url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=f570b9c4-6846-4de2-abfa-4d0a4ae4e394",
    summary: "OPDIVO label as quoted for the gastric, junction and oesophageal adenocarcinoma indication (PD-L1 1 or more), the CheckMate 649 exploratory analysis for a score below 1, and the oesophageal squamous cell carcinoma and adjuvant indications: the label's effective date is 12 August 2026.",
    affectedClaims: ["gge-cm-cps0-label", "gge-us-label-nivolumab", "oes-us-label-nivolumab-adjuvant", "oes-us-label-nivolumab-chemo", "oes-us-label-nivolumab-ipilimumab"], affectedToolCards: ["gastric-gej-treatment-decision#gge-nivolumab", "oesophageal-treatment-decision#oes-adjuvant", "oesophageal-treatment-decision#oes-dual", "oesophageal-treatment-decision#oes-nivo-chemo"] },
  { id: "fda-tevimbra-label-2026-09-01", authority: "FDA", identifier: "Tevimbra (tislelizumab-jsgr) US prescribing information, DailyMed set id 08ef1e3e-496f-4b0b-94ee-fbba3cc1985a", status: "active-label", effectiveDate: "2026-09-01", checkedOn: "2026-12-11",
    url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=08ef1e3e-496f-4b0b-94ee-fbba3cc1985a",
    summary: "TEVIMBRA label as quoted for the first-line oesophageal squamous cell carcinoma indication with platinum-containing chemotherapy for tumours expressing PD-L1 (1 or more): the label's effective date is 1 September 2026.",
    affectedClaims: ["oes-us-label-tislelizumab"], affectedToolCards: ["oesophageal-treatment-decision#oes-tisle"] },
  { id: "fda-venclexta-label-2026-05-20", authority: "FDA", identifier: "Venclexta (venetoclax) US prescribing information, DailyMed set id b118a40d-6b56-cee3-10f6-ded821a97018", status: "active-label", effectiveDate: "2026-05-20", checkedOn: "2026-12-11",
    url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=b118a40d-6b56-cee3-10f6-ded821a97018",
    summary: "VENCLEXTA label as quoted for chronic lymphocytic leukaemia or small lymphocytic lymphoma and for the CLL14 trial of venetoclax with obinutuzumab in previously untreated disease: the label's effective date is 20 May 2026.",
    affectedClaims: ["cll-us-label-venetoclax-obinutuzumab"], affectedToolCards: ["cll-treatment-decision#cll-venetoclax-obinutuzumab"] },
  { id: "fda-calquence-label-2026-02-19", authority: "FDA", identifier: "Calquence tablets (acalabrutinib) US prescribing information, DailyMed set id b1409184-3267-4d8c-8f17-4e01f69828b1", status: "active-label", effectiveDate: "2026-02-19", checkedOn: "2026-12-11",
    url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=b1409184-3267-4d8c-8f17-4e01f69828b1",
    summary: "CALQUENCE label as quoted for chronic lymphocytic leukaemia or small lymphocytic lymphoma and for the ELEVATE-TN safety population given acalabrutinib with obinutuzumab, acalabrutinib alone, or obinutuzumab with chlorambucil: the label's effective date is 19 February 2026.",
    affectedClaims: ["cll-us-label-acalabrutinib"], affectedToolCards: ["cll-treatment-decision#cll-acalabrutinib-alone", "cll-treatment-decision#cll-acalabrutinib-obinutuzumab"] },
  { id: "fda-brukinsa-label-2026-09-04", authority: "FDA", identifier: "Brukinsa (zanubrutinib) US prescribing information, DailyMed set id 3e08fe23-d70e-424c-bc51-1222e320f902", status: "active-label", effectiveDate: "2026-09-04", checkedOn: "2026-12-11",
    url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=3e08fe23-d70e-424c-bc51-1222e320f902",
    summary: "BRUKINSA label as quoted for chronic lymphocytic leukaemia or small lymphocytic lymphoma: the label's effective date is 4 September 2026.",
    affectedClaims: ["cll-us-label-zanubrutinib"], affectedToolCards: ["cll-treatment-decision#cll-zanubrutinib-first-line", "cll-treatment-decision#cll-zanubrutinib-relapsed"] },
  { id: "fda-imbruvica-label-2025-10-21", authority: "FDA", identifier: "Imbruvica (ibrutinib) US prescribing information, DailyMed set id 0dfd0279-ff17-4ea9-89be-9803c71bab44", status: "active-label", effectiveDate: "2025-10-21", checkedOn: "2026-12-11",
    url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=0dfd0279-ff17-4ea9-89be-9803c71bab44",
    summary: "IMBRUVICA label as quoted for chronic lymphocytic leukaemia or small lymphocytic lymphoma, and for the form with 17p deletion. The full text of the label read here names no combination with venetoclax. The label's effective date is 21 October 2025.",
    affectedClaims: ["cll-us-label-ibrutinib"], affectedToolCards: ["cll-treatment-decision#cll-ibrutinib-continuous", "cll-treatment-decision#cll-ibrutinib-venetoclax"] },
  { id: "fda-imfinzi-label-2026-11-13", authority: "FDA", identifier: "Imfinzi (durvalumab) US prescribing information, DailyMed set id 8baba4ea-2855-42fa-9bd9-5a7548d4cec3", status: "active-label", effectiveDate: "2026-11-13", checkedOn: "2026-12-11",
    url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=8baba4ea-2855-42fa-9bd9-5a7548d4cec3",
    summary: "IMFINZI label as quoted for endometrial cancer: durvalumab with carboplatin and paclitaxel, then alone, for mismatch repair deficient disease only. The label's effective date is 13 November 2026.",
    affectedClaims: ["gyn-us-label-duo"], affectedToolCards: ["gyn-endometrial-decision#gyn-duo-d", "gyn-endometrial-decision#gyn-duo-p", "gyn-endometrial-decision#gyn-ola-d", "gyn-endometrial-decision#gyn-ola-p"] },
  { id: "fda-jemperli-label-2026-10-19", authority: "FDA", identifier: "Jemperli (dostarlimab) US prescribing information, DailyMed set id 095eab9f-545a-4f12-bfb7-19477fb901a5", status: "active-label", effectiveDate: "2026-10-19", checkedOn: "2026-12-11",
    url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=095eab9f-545a-4f12-bfb7-19477fb901a5",
    summary: "JEMPERLI label as quoted for primary advanced or recurrent endometrial cancer with chemotherapy (no repair requirement), for single-agent use after platinum in mismatch repair deficient disease, and for the RUBY proficient repair stratum. The label's effective date is 19 October 2026.",
    affectedClaims: ["gyn-label-dmmr-later", "gyn-ruby-p-label", "gyn-us-label-first-line"], affectedToolCards: ["gyn-endometrial-decision#gyn-dostarlimab-later", "gyn-endometrial-decision#gyn-gy018-d", "gyn-endometrial-decision#gyn-gy018-p", "gyn-endometrial-decision#gyn-ruby-d", "gyn-endometrial-decision#gyn-ruby-p"] },
  { id: "fda-tecentriq-label-2026-11-13", authority: "FDA", identifier: "Tecentriq (atezolizumab) US prescribing information, DailyMed set id 6fa682c9-a312-4932-9831-f286908660ee", status: "active-label", effectiveDate: "2026-11-13", checkedOn: "2026-12-11",
    url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=6fa682c9-a312-4932-9831-f286908660ee",
    summary: "TECENTRIQ label as quoted for hepatocellular carcinoma: atezolizumab with bevacizumab for unresectable or metastatic disease with no prior systemic therapy. The label's effective date is 13 November 2026.",
    affectedClaims: ["hcc-us-label-atezo-bev"], affectedToolCards: ["hcc-treatment-decision#hcc-adjuvant-atezo-bev"] },
  { id: "fda-ziihera-label-2026-08-24", authority: "FDA", identifier: "Ziihera (zanidatamab-hrii) US prescribing information, DailyMed set id ae5d9425-fae5-4541-a158-150998343348", status: "active-label", effectiveDate: "2026-08-24", checkedOn: "2026-12-11",
    url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=ae5d9425-fae5-4541-a158-150998343348",
    summary: "ZIIHERA label as quoted for HER2-positive (IHC 3+) biliary tract cancer: an accelerated approval based on response rate and duration of response. The label's effective date is 24 August 2026.",
    affectedClaims: ["btc-us-label-zanidatamab"], affectedToolCards: ["biliary-tract-treatment-decision#btc-zanidatamab"] },
  { id: "fda-pemazyre-label-2026-06-09", authority: "FDA", identifier: "Pemazyre (pemigatinib) US prescribing information, DailyMed set id 9e1f2222-1d89-4e63-989c-ccebe2ab1eb4", status: "active-label", effectiveDate: "2026-06-09", checkedOn: "2026-12-11",
    url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=9e1f2222-1d89-4e63-989c-ccebe2ab1eb4",
    summary: "PEMAZYRE label as quoted for cholangiocarcinoma with an FGFR2 fusion or other rearrangement: an accelerated approval based on response rate and duration of response. The label's effective date is 9 June 2026.",
    affectedClaims: ["btc-us-label-pemigatinib"], affectedToolCards: ["biliary-tract-treatment-decision#btc-pemigatinib"] },
  { id: "fda-kadcyla-label", authority: "FDA", identifier: "Kadcyla (ado-trastuzumab emtansine) US label, DailyMed set id 23f3c1f4-0fc8-4804-a9e3-04cf25dd302e", status: "active-label", checkedOn: "2026-12-11",
    url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=23f3c1f4-0fc8-4804-a9e3-04cf25dd302e",
    summary: "Kadcyla label as quoted for KATHERINE (sections 6.1 and 14.2).",
    note: NO_DATE, affectedClaims: ["her2-tdm1-effect-after-dual-blockade", "her2-tdm1-idfs-residual", "her2-tdm1-toxicity"], affectedToolCards: [] },
  { id: "fda-enhertu-label", authority: "FDA", identifier: "Enhertu (fam-trastuzumab deruxtecan) US label, DailyMed set id 7e67e73e-ddf4-4e4d-8b50-09d7514910b6", status: "active-label", checkedOn: "2026-12-11",
    url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=7e67e73e-ddf4-4e4d-8b50-09d7514910b6",
    summary: "Enhertu label as quoted for DESTINY-Breast05 (sections 6.1 and 14, with a Table 27 footnote on the interim analysis).",
    note: NO_DATE, affectedClaims: ["her2-no-reported-os-benefit-tdxd", "her2-tdxd-after-dual-blockade", "her2-tdxd-toxicity"], affectedToolCards: ["metastatic-hrpos-sequencing-decision#mhrpos-tdxd-ultralow"] },
  // ---- EU ---------------------------------------------------------------------------------------------------------
  { id: "ema-keytruda-epar", authority: "EMA", identifier: "Keytruda, EPAR", status: "active-label", checkedOn: "2026-12-11",
    url: "https://www.ema.europa.eu/en/medicines/human/EPAR/keytruda",
    summary: "Keytruda therapeutic indications: head and neck cancer with a combined positive score of 1 or more (perioperative, and first-line recurrent or metastatic alone or with platinum and fluorouracil); endometrial cancer first-line with chemotherapy and after platinum with lenvatinib, without a named repair status; stage III to IVA cervical cancer with chemoradiotherapy; HER2-negative gastric or junction adenocarcinoma with a score of 1 or more; first-line locally advanced unresectable or metastatic oesophageal carcinoma with a score of 10 or more.",
    note: NO_DATE, affectedClaims: ["gge-eu-label-pembrolizumab", "gyn-eu-label-first-line", "gyn-eu-label-k775", "gyn-label-a18-stage", "hn-eu-label-first-line", "hn-eu-label-perioperative", "oes-eu-label-pembrolizumab"], affectedToolCards: ["gastric-gej-treatment-decision#gge-pembrolizumab", "gyn-endometrial-decision#gyn-lenvatinib-pembrolizumab", "hnscc-treatment-decision#hn-pembrolizumab-alone", "hnscc-treatment-decision#hn-pembrolizumab-chemotherapy", "hnscc-treatment-decision#hn-perioperative-pembrolizumab", "oesophageal-treatment-decision#oes-pembro", "oesophageal-treatment-decision#oes-pembro-adeno"] },
  { id: "ema-opdivo-epar", authority: "EMA", identifier: "Opdivo, EPAR", status: "active-label", checkedOn: "2026-12-11",
    url: "https://www.ema.europa.eu/en/medicines/human/EPAR/opdivo",
    summary: "Opdivo therapeutic indication for gastric, junction or oesophageal adenocarcinoma: first-line with chemotherapy for HER2-negative disease with a combined positive score of 5 or more. For oesophageal squamous cell carcinoma: first-line with chemotherapy or with ipilimumab for tumour cell PD-L1 of 1% or more, and alone as adjuvant treatment after neoadjuvant chemoradiotherapy with residual disease.",
    note: NO_DATE, affectedClaims: ["gge-eu-label-nivolumab", "oes-eu-label-nivolumab-adjuvant", "oes-eu-label-nivolumab-chemo", "oes-eu-label-nivolumab-ipilimumab"], affectedToolCards: ["gastric-gej-treatment-decision#gge-nivolumab", "oesophageal-treatment-decision#oes-adjuvant", "oesophageal-treatment-decision#oes-dual", "oesophageal-treatment-decision#oes-nivo-chemo"] },
  { id: "ema-imfinzi-epar", authority: "EMA", identifier: "Imfinzi, EPAR", status: "active-label", checkedOn: "2026-12-11",
    url: "https://www.ema.europa.eu/en/medicines/human/EPAR/imfinzi",
    summary: "Imfinzi therapeutic indication for endometrial cancer: with carboplatin and paclitaxel, then durvalumab alone for mismatch repair deficient disease or durvalumab with olaparib for mismatch repair proficient disease.",
    note: NO_DATE, affectedClaims: ["gyn-eu-label-duo"], affectedToolCards: ["gyn-endometrial-decision#gyn-duo-d", "gyn-endometrial-decision#gyn-duo-p", "gyn-endometrial-decision#gyn-ola-d", "gyn-endometrial-decision#gyn-ola-p"] },
  { id: "ema-jemperli-epar", authority: "EMA", identifier: "Jemperli, EPAR", status: "active-label", checkedOn: "2026-12-11",
    url: "https://www.ema.europa.eu/en/medicines/human/EPAR/jemperli",
    summary: "Jemperli therapeutic indications for endometrial cancer: first-line with carboplatin and paclitaxel for primary advanced or recurrent disease, and alone for mismatch repair deficient or microsatellite instability-high disease after platinum.",
    note: NO_DATE, affectedClaims: ["gyn-eu-label-first-line", "gyn-label-dmmr-later"], affectedToolCards: ["gyn-endometrial-decision#gyn-gy018-d", "gyn-endometrial-decision#gyn-gy018-p", "gyn-endometrial-decision#gyn-ruby-d", "gyn-endometrial-decision#gyn-ruby-p"] },
  { id: "ema-teysuno-epar", authority: "EMA", identifier: "Teysuno, EPAR", status: "active-label", checkedOn: "2026-12-11",
    url: "https://www.ema.europa.eu/en/medicines/human/EPAR/teysuno",
    summary: "Teysuno therapeutic indication: advanced gastric cancer with cisplatin, and metastatic colorectal cancer where another fluoropyrimidine cannot be continued. Biliary cancer is not listed.",
    note: NO_DATE, affectedClaims: ["igbc-licence"], affectedToolCards: [] },
  { id: "ema-tevimbra-epar", authority: "EMA", identifier: "Tevimbra, EPAR", status: "active-label", checkedOn: "2026-12-11",
    url: "https://www.ema.europa.eu/en/medicines/human/EPAR/tevimbra",
    summary: "Tevimbra therapeutic indication: first-line oesophageal squamous cell carcinoma with platinum-based chemotherapy for tumours expressing PD-L1 with a tumour area positivity score of 5% or more.",
    note: NO_DATE, affectedClaims: ["oes-eu-label-tislelizumab"], affectedToolCards: ["oesophageal-treatment-decision#oes-tisle"] },
  { id: "ema-venclyxto-epar", authority: "EMA", identifier: "Venclyxto, EPAR", status: "active-label", checkedOn: "2026-12-11",
    url: "https://www.ema.europa.eu/en/medicines/human/EPAR/venclyxto",
    summary: "Venclyxto therapeutic indication for previously untreated chronic lymphocytic leukaemia: with obinutuzumab, with ibrutinib, or with acalabrutinib with or without obinutuzumab.",
    note: NO_DATE, affectedClaims: ["cll-eu-label-venetoclax-first-line"], affectedToolCards: ["cll-treatment-decision#cll-venetoclax-obinutuzumab"] },
  { id: "ema-calquence-epar", authority: "EMA", identifier: "Calquence, EPAR", status: "active-label", checkedOn: "2026-12-11",
    url: "https://www.ema.europa.eu/en/medicines/human/EPAR/calquence",
    summary: "Calquence therapeutic indication for previously untreated chronic lymphocytic leukaemia: alone or with obinutuzumab.",
    note: NO_DATE, affectedClaims: ["cll-eu-label-acalabrutinib"], affectedToolCards: ["cll-treatment-decision#cll-acalabrutinib-alone", "cll-treatment-decision#cll-acalabrutinib-obinutuzumab"] },
  { id: "ema-brukinsa-epar", authority: "EMA", identifier: "Brukinsa, EPAR", status: "active-label", checkedOn: "2026-12-11",
    url: "https://www.ema.europa.eu/en/medicines/human/EPAR/brukinsa",
    summary: "Brukinsa therapeutic indication for chronic lymphocytic leukaemia: as monotherapy.",
    note: NO_DATE, affectedClaims: ["cll-eu-label-zanubrutinib"], affectedToolCards: ["cll-treatment-decision#cll-zanubrutinib-first-line", "cll-treatment-decision#cll-zanubrutinib-relapsed"] },
  { id: "ema-imbruvica-epar", authority: "EMA", identifier: "Imbruvica, EPAR", status: "active-label", checkedOn: "2026-12-11",
    url: "https://www.ema.europa.eu/en/medicines/human/EPAR/imbruvica",
    summary: "Imbruvica therapeutic indication for previously untreated chronic lymphocytic leukaemia: as a single agent or with rituximab, obinutuzumab or venetoclax.",
    note: NO_DATE, affectedClaims: ["cll-eu-label-ibrutinib-venetoclax"], affectedToolCards: ["cll-treatment-decision#cll-ibrutinib-venetoclax"] },
];

/** Parsed once, so a malformed record fails on import. */
export const REGULATORY_RECORDS: RegulatoryRecord[] = z.array(RegulatoryRecordSchema).parse(RECORDS);
