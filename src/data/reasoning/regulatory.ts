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
    summary: "KEYTRUDA label as quoted for KEYNOTE-091 (section 14): the quote's label reads \"DailyMed, effective 16 October 2026\". A defeater records that the label's cut is later than the paper's.",
    affectedClaims: ["nsclc-no-reported-os-benefit-adjuvant-pembrolizumab", "nsclc-pembrolizumab-adjuvant-after-chemotherapy", "nsclc-pembrolizumab-adjuvant-without-chemotherapy"], affectedToolCards: [] },
  { id: "fda-kadcyla-label", authority: "FDA", identifier: "Kadcyla (ado-trastuzumab emtansine) US label, DailyMed set id 23f3c1f4-0fc8-4804-a9e3-04cf25dd302e", status: "active-label", checkedOn: "2026-12-11",
    url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=23f3c1f4-0fc8-4804-a9e3-04cf25dd302e",
    summary: "Kadcyla label as quoted for KATHERINE (sections 6.1 and 14.2).",
    note: NO_DATE, affectedClaims: ["her2-tdm1-effect-after-dual-blockade", "her2-tdm1-idfs-residual", "her2-tdm1-toxicity"], affectedToolCards: [] },
  { id: "fda-enhertu-label", authority: "FDA", identifier: "Enhertu (fam-trastuzumab deruxtecan) US label, DailyMed set id 7e67e73e-ddf4-4e4d-8b50-09d7514910b6", status: "active-label", checkedOn: "2026-12-11",
    url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=7e67e73e-ddf4-4e4d-8b50-09d7514910b6",
    summary: "Enhertu label as quoted for DESTINY-Breast05 (sections 6.1 and 14, with a Table 27 footnote on the interim analysis).",
    note: NO_DATE, affectedClaims: ["her2-no-reported-os-benefit-tdxd", "her2-tdxd-after-dual-blockade", "her2-tdxd-toxicity"], affectedToolCards: ["metastatic-hrpos-sequencing-decision#mhrpos-tdxd-ultralow"] },
  // ---- EU ---------------------------------------------------------------------------------------------------------
  { id: "ema-teysuno-epar", authority: "EMA", identifier: "Teysuno, EPAR", status: "active-label", checkedOn: "2026-12-11",
    url: "https://www.ema.europa.eu/en/medicines/human/EPAR/teysuno",
    summary: "Teysuno therapeutic indication: advanced gastric cancer with cisplatin, and metastatic colorectal cancer where another fluoropyrimidine cannot be continued. Biliary cancer is not listed.",
    note: NO_DATE, affectedClaims: ["igbc-licence"], affectedToolCards: [] },
];

/** Parsed once, so a malformed record fails on import. */
export const REGULATORY_RECORDS: RegulatoryRecord[] = z.array(RegulatoryRecordSchema).parse(RECORDS);
