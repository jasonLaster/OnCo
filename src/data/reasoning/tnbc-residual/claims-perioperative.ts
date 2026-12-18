import type { ClaimInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { EARLY_TNBC_CAPECITABINE_ERA, NEOADJUVANT_TNBC, PCR_AFTER_IO, RESIDUAL_AFTER_IO, RESIDUAL_AFTER_IO_BRCA } from "./situations";

/** Early triple-negative disease followed with ctDNA after treatment, whether it was given before or after surgery. */
const CTDNA_TNBC: Situation = { cancer: "breast-cancer", receptorStatus: ["triple-negative"], phase: ["post-neoadjuvant", "adjuvant-after-primary-surgery"] };
/** Early triple-negative disease given pembrolizumab before and after surgery. */
const EARLY_PEMBROLIZUMAB: Situation = { cancer: "breast-cancer", receptorStatus: ["triple-negative"], phase: ["neoadjuvant", "post-neoadjuvant"] };
/** The KEYNOTE-522 patient-reported outcome population. */
const KN522_PRO: Situation = { cancer: "breast-cancer", receptorStatus: ["triple-negative"], clinicalStage: ["II", "III"], phase: ["neoadjuvant", "post-neoadjuvant"] };

/**
 * The early and perioperative questions around the residual-disease argument: what a complete response means after
 * neoadjuvant chemo-immunotherapy and whether pembrolizumab can stop, what the neoadjuvant backbone is, how far the
 * capecitabine trials reach, what ctDNA does and does not decide, and what pembrolizumab costs afterwards.
 * Every figure is read from an abstract, and each claim says in its notes where its people differ from the question.
 */
const ON = "2026-12-11";
// A sentence of a trial's abstract that no result holds, quoted whole as the aid for triple-negative disease after
// chemotherapy quotes it (read on PubMed on 12 December 2026). It carries no estimate of its own and does not change
// how the claim is graded.
const abstract = (label: string, pmid: string, text: string, inference: "randomized-comparison" | "prognostic-association" = "randomized-comparison") => ({
  quote: { label: `${label}, abstract`, url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/`, checkedOn: "2026-12-12", text },
  direction: "supports" as const, inference,
});
const ctgov = (cond: string, intr: string, term: string, randomized = true) =>
  `https://clinicaltrials.gov/api/v2/studies?query.cond=${encodeURIComponent(cond)}&query.intr=${encodeURIComponent(intr)}${term ? `&query.term=${encodeURIComponent(term)}` : ""}${randomized ? `&filter.advanced=${encodeURIComponent("AREA[DesignAllocation]RANDOMIZED")}` : ""}&pageSize=100`;
const pubmed = (term: string) => `https://pubmed.ncbi.nlm.nih.gov/?term=${encodeURIComponent(term)}`;

const KN522_PHASE = "KEYNOTE-522 randomized before neoadjuvant treatment; the complete response was assessed at surgery.";
const KN522_IO = "Both arms are counted: pembrolizumab is the comparison, not a condition of the population.";
const POST_RAND = "A complete response is an outcome of the neoadjuvant phase, and the treatment changed who reached it; the arms within it are not randomized groups.";
const EXPLORATORY_NO_ALPHA = "The RCB-0/complete-response analysis is a prespecified exploratory endpoint without alpha control; response is determined after randomization.";
const WIDE = "The interval includes no effect: no difference is shown, and neither harm nor a sizeable benefit is excluded.";
const IPD = {
  receptorStatus: "All breast cancer subtypes are pooled, not only triple-negative disease.",
  phase: "Neoadjuvant and adjuvant trials are pooled.",
  neoadjuvantImmunotherapy: "The result does not record prior immunotherapy.",
};
const GARCIA = {
  receptorStatus: "Women with early breast cancer of any hormone receptor and ERBB2 status, not only triple-negative disease.",
  phase: "Some patients had neoadjuvant chemotherapy then surgery and some surgery then adjuvant chemotherapy, with blood followed afterwards.",
};
/** Where the melanoma cohorts were measured: the source population of the claims carried over to breast cancer. */
const MELANOMA_ADJUVANT: Situation = { cancer: "melanoma", disease: ["melanoma"], phase: ["adjuvant-after-primary-surgery"] };
const MELANOMA = {
  cancer: "Melanoma, not breast cancer.",
  receptorStatus: "Melanoma has no receptor status.",
  phase: "Adjuvant after complete resection of melanoma; no neoadjuvant treatment.",
};

export const perioperativeClaims: ClaimInput[] = [
  /* ---------------------------------------------------------------- A complete response, and stopping pembrolizumab. */
  {
    id: "pembrolizumab-efs-after-pcr",
    statement: "In KEYNOTE-522, 36-month event-free survival after complete response was 94.7% with pembrolizumab and 92.6% with placebo (hazard ratio 0.70, 95% CI 0.38 to 1.31).",
    kind: "effect",
    situation: PCR_AFTER_IO,
    outcome: { endpoint: "event-free-survival" },
    intervention: ["pembrolizumab"],
    evidence: [
      { result: "keynote-522-efs-hr-rcb0", direction: "supports", inference: "randomized-subgroup", applicability: { phase: KN522_PHASE, neoadjuvantImmunotherapy: KN522_IO, imprecise: WIDE, "post-randomization": POST_RAND, analysis: EXPLORATORY_NO_ALPHA } },
      { result: "keynote-522-efs-36m-rcb0", direction: "supports", inference: "randomized-subgroup", applicability: { phase: KN522_PHASE, neoadjuvantImmunotherapy: KN522_IO, "post-randomization": POST_RAND, analysis: EXPLORATORY_NO_ALPHA },
        overlapNote: "The landmark rates behind the same hazard ratio; cited for the absolute rates." },
      abstract("Schmid et al., KEYNOTE-522 (NEJM 2020)", "32101663",
        "Whether the addition of pembrolizumab to neoadjuvant chemotherapy would significantly increase the percentage of patients with early triple-negative breast cancer who have a pathological complete response (defined as no invasive cancer in the breast and negative nodes) at definitive surgery is unclear."),
    ],
  },
  {
    id: "geparnuevo-neoadjuvant-only-after-pcr",
    statement: "In GeparNuevo patients with complete response, durvalumab only before surgery gave 3-year invasive disease-free survival of 95.5% against 86.1% (hazard ratio 0.22, 95% CI 0.05 to 1.06).",
    kind: "effect",
    situation: { ...NEOADJUVANT_TNBC, pathologicResponse: ["pcr"] },
    outcome: { endpoint: "invasive-disease-free-survival" },
    intervention: ["durvalumab"],
    evidence: [
      { result: "geparnuevo-idfs-hr-pcr", direction: "supports", inference: "randomized-subgroup", applicability: { imprecise: WIDE, subgroup: "The complete-response cohort is formed by response and is not stated as prespecified.", "post-randomization": "A complete response is an outcome of the neoadjuvant phase, and durvalumab may have changed who reached it; the arms within it are not randomized groups." } },
    ],
  },
  {
    id: "geparnuevo-neoadjuvant-only-survival",
    statement: "In GeparNuevo, durvalumab only before surgery was followed by longer invasive disease-free (hazard ratio 0.56, 95% CI 0.32 to 0.99) and overall survival (0.33, 0.14 to 0.79) at 86.4 months.",
    kind: "effect",
    situation: NEOADJUVANT_TNBC,
    outcome: { endpoint: "invasive-disease-free-survival" },
    intervention: ["durvalumab"],
    evidence: [
      { result: "geparnuevo-idfs-hr-itt-2026", direction: "supports", inference: "randomized-comparison", applicability: {} },
      { result: "geparnuevo-ddfs-hr-itt-2026", direction: "supports", inference: "randomized-comparison", applicability: { endpoint: "The same patients' distant disease-free survival; the claim leads with invasive disease-free survival." },
        overlapNote: "The same patients' distant disease-free survival; cited for the distant-relapse side." },
      { result: "geparnuevo-os-hr-itt-2026", direction: "supports", inference: "randomized-comparison", applicability: { endpoint: "The same patients' overall survival; the claim leads with invasive disease-free survival." },
        overlapNote: "The same patients' overall survival; cited for survival itself." },
    ],
  },
  {
    id: "durvalumab-pcr-rate-geparnuevo",
    statement: "In GeparNuevo, durvalumab raised the complete response rate from 44.2% to 53.4% (odds ratio 1.45, 95% CI 0.80 to 2.63); only the window cohort differed (61.0% against 41.4%).",
    kind: "effect",
    situation: NEOADJUVANT_TNBC,
    outcome: { endpoint: "pathologic-complete-response" },
    intervention: ["durvalumab"],
    evidence: [
      { result: "geparnuevo-pcr-rate-itt-2019", direction: "supports", inference: "randomized-comparison", applicability: {} },
      { result: "geparnuevo-pcr-or-itt-2019", direction: "supports", inference: "randomized-comparison", applicability: { imprecise: WIDE },
        overlapNote: "The odds ratio behind the same two rates." },
      { result: "geparnuevo-pcr-or-window-cohort-2019", direction: "supports", inference: "randomized-subgroup", applicability: { subgroup: "The window-phase cohort is a subgroup; the abstract does not say it was prespecified, and the interaction test is borderline." },
        overlapNote: "The window-phase cohort lies inside the same trial: cited for where the response gain appeared." },
    ],
  },
  {
    id: "no-rct-stopping-pembrolizumab-after-pcr",
    statement: "In PubMed and ClinicalTrials.gov searches, no randomized trial has reported stopping pembrolizumab after a complete response; OptimICE-pCR (NCT05812807) and OPT-PEMBRO (NCT06606730) are recruiting.",
    kind: "absence",
    situation: PCR_AFTER_IO,
    intervention: ["pembrolizumab"],
    searches: [
      { registry: "clinicaltrials.gov", query: "condition: triple negative breast cancer; intervention: pembrolizumab; terms: pathologic complete response; randomized allocation", url: ctgov("triple negative breast cancer", "pembrolizumab", "pathologic complete response"), on: ON, found: 33, ongoingTrials: ["NCT05812807", "NCT06606730"],
        reading: "Two randomize the adjuvant phase after a complete response. OptimICE-pCR (NCT05812807, recruiting, estimated 1295 patients, primary endpoint recurrence-free survival, primary completion estimated May 2033) randomizes pembrolizumab against observation. OPT-PEMBRO (NCT06606730, recruiting, estimated 2454 patients, primary endpoint recurrence-free survival) tests non-inferiority of stopping pembrolizumab against continuing it 6 months after a complete response. Neither has posted results. The other records are neoadjuvant or perioperative trials, or test other drugs." },
      { registry: "pubmed", query: "pembrolizumab AND (pathologic complete response OR pCR) AND adjuvant AND (omit* OR de-escalat* OR deescalat* OR discontinu* OR observation) AND randomized controlled trial[pt]", url: pubmed("pembrolizumab AND (pathologic complete response OR pCR) AND adjuvant AND (omit* OR de-escalat* OR deescalat* OR discontinu* OR observation) AND randomized controlled trial[pt]"), on: ON, found: 4,
        reading: "A KEYNOTE-522 update in Asian participants (PMID 42743832), a KEYNOTE-522 secondary analysis (PMID 37966841), a melanoma neoadjuvant paper (PMID 36738540) and c-TRAK TN (PMID 36423745). None randomizes stopping pembrolizumab after a complete response." },
    ],
  },

  /* ---------------------------------------------------------------- Olaparib: what has not been tested. */
  {
    id: "no-rct-olaparib-vs-capecitabine-gbrca",
    statement: "In PubMed and ClinicalTrials.gov searches, no randomized trial has compared adjuvant olaparib with capecitabine in pathogenic germline BRCA1/2 residual disease; PLANET (NCT07486687) uses either as background.",
    kind: "absence",
    situation: RESIDUAL_AFTER_IO_BRCA,
    intervention: ["olaparib"],
    comparator: ["capecitabine"],
    searches: [
      { registry: "clinicaltrials.gov", query: "condition: triple negative breast cancer; intervention: olaparib AND capecitabine; terms: residual disease; randomized allocation", url: ctgov("triple negative breast cancer", "olaparib AND capecitabine", "residual disease"), on: ON, found: 6, ongoingTrials: ["NCT07486687"],
        reading: "None randomizes olaparib against capecitabine. PLANET (NCT07486687, not yet recruiting) lists capecitabine, or olaparib with a germline BRCA1/2 variant, as the standard treatment and randomizes pembrolizumab added to it. The other five are neoadjuvant, perioperative or antibody-drug conjugate trials; one is withdrawn." },
      { registry: "pubmed", query: "olaparib AND capecitabine AND TNBC AND randomized controlled trial[pt]", url: pubmed("olaparib AND capecitabine AND TNBC AND randomized controlled trial[pt]"), on: ON, found: 0,
        reading: "No randomized trial report compares the two drugs in early triple-negative disease." },
    ],
  },
  {
    id: "no-rct-olaparib-with-pembrolizumab",
    statement: "In PubMed and ClinicalTrials.gov searches, no randomized trial has reported olaparib with pembrolizumab after surgery for early triple-negative disease; PLANET (NCT07486687) adds pembrolizumab to standard treatment.",
    kind: "absence",
    situation: RESIDUAL_AFTER_IO_BRCA,
    intervention: ["olaparib", "pembrolizumab"],
    searches: [
      { registry: "clinicaltrials.gov", query: "condition: triple negative breast cancer; intervention: olaparib AND pembrolizumab; randomized allocation", url: ctgov("triple negative breast cancer", "olaparib AND pembrolizumab", ""), on: ON, found: 9, ongoingTrials: ["NCT07486687"],
        reading: "PLANET (NCT07486687, not yet recruiting) is the one trial that randomizes pembrolizumab on a background that includes olaparib for a germline BRCA1/2 variant, after neoadjuvant pembrolizumab. NCT04191135 is a terminated phase 2 trial of olaparib plus pembrolizumab against chemotherapy plus pembrolizumab after first-line chemotherapy, with results posted. The rest are perioperative or neoadjuvant trials of other drugs, one of them withdrawn." },
      { registry: "pubmed", query: "olaparib AND pembrolizumab AND (early OR adjuvant OR residual) AND breast AND randomized controlled trial[pt]", url: pubmed("olaparib AND pembrolizumab AND (early OR adjuvant OR residual) AND breast AND randomized controlled trial[pt]"), on: ON, found: 0,
        reading: "No randomized trial report of the combination in early breast cancer." },
    ],
  },
  {
    id: "no-rct-olaparib-after-neoadjuvant-io",
    statement: "In PubMed and ClinicalTrials.gov searches, no randomized trial has tested adjuvant olaparib after neoadjuvant pembrolizumab; OlympiA (NCT02032823) enrolled before pembrolizumab was licensed as neoadjuvant therapy.",
    kind: "absence",
    situation: RESIDUAL_AFTER_IO_BRCA,
    intervention: ["olaparib"],
    searches: [
      { registry: "clinicaltrials.gov", query: "condition: breast cancer; intervention: olaparib; terms: residual disease adjuvant; randomized allocation", url: ctgov("breast cancer", "olaparib", "residual disease adjuvant"), on: ON, found: 6, ongoingTrials: ["NCT07486687"],
        reading: "OlympiA (NCT02032823, active, not recruiting, with results posted) is the placebo-controlled trial of adjuvant olaparib; its 2026 report (PMID 42636977) says it fully enrolled before pembrolizumab was licensed as neoadjuvant therapy in breast cancer. PLANET (NCT07486687, not yet recruiting) uses olaparib as part of the standard treatment after neoadjuvant pembrolizumab but does not randomize olaparib. The rest are neoadjuvant or perioperative trials of other drugs." },
      { registry: "pubmed", query: "olaparib AND neoadjuvant AND (immunotherapy OR pembrolizumab OR checkpoint) AND (residual OR adjuvant) AND breast AND (randomized controlled trial[pt] OR clinical trial[pt])", url: pubmed("olaparib AND neoadjuvant AND (immunotherapy OR pembrolizumab OR checkpoint) AND (residual OR adjuvant) AND breast AND (randomized controlled trial[pt] OR clinical trial[pt])"), on: ON, found: 0,
        reading: "No trial report of adjuvant olaparib after neoadjuvant checkpoint immunotherapy." },
    ],
  },

  /* ---------------------------------------------------------------- Capecitabine in early triple-negative disease. */
  {
    id: "capecitabine-dfs-early-tnbc",
    statement: "In early triple-negative breast cancer without neoadjuvant immunotherapy, adjuvant capecitabine disease-free survival hazard ratios were 0.61 in the post-hoc 10-year SYSUCC-001 update, 0.66 in CBCSG010, and 0.82 (95% CI 0.63 to 1.06) in GEICAM/CIBOMA; an individual-patient meta-analysis pooling capecitabine-addition trials across all breast cancer subtypes reported a hazard ratio of 0.888.",
    kind: "effect",
    situation: EARLY_TNBC_CAPECITABINE_ERA,
    outcome: { endpoint: "disease-free-survival" },
    intervention: ["capecitabine"],
    evidence: [
      { result: "sysucc-001-dfs-hr-fas-10y", direction: "supports", inference: "randomized-comparison", applicability: { analysis: "The 10-year follow-up is a post hoc analysis of low-dose maintenance capecitabine given after completed standard treatment." } },
      { result: "cbcsg010-dfs-hr-mitt", direction: "supports", inference: "randomized-comparison", applicability: {} },
      { result: "geicam-ciboma-dfs-hr-itt", direction: "disputes", inference: "randomized-comparison", applicability: {} },
      { result: "gbg-ipd-capecitabine-dfs-hr-addition", direction: "supports", inference: "randomized-comparison", applicability: IPD },
    ],
  },
  {
    id: "capecitabine-os-early-tnbc",
    statement: "In early triple-negative breast cancer without neoadjuvant immunotherapy, adjuvant capecitabine overall survival estimates were hazard ratio 0.67 (95% CI 0.45 to 1.01) in the post-hoc 10-year SYSUCC-001 update and 5-year survival 93.3% versus 90.7% in CBCSG010; an individual-patient meta-analysis pooling capecitabine-addition trials across all breast cancer subtypes reported an overall survival hazard ratio of 0.837 (95% CI 0.751 to 0.933).",
    kind: "effect",
    situation: EARLY_TNBC_CAPECITABINE_ERA,
    outcome: { endpoint: "overall-survival" },
    intervention: ["capecitabine"],
    evidence: [
      { result: "sysucc-001-os-hr-fas-10y", direction: "supports", inference: "randomized-comparison", applicability: { imprecise: WIDE, analysis: "The 10-year follow-up is a post hoc analysis." } },
      { result: "cbcsg010-os-5y-mitt", direction: "supports", inference: "randomized-comparison", applicability: {} },
      { result: "gbg-ipd-capecitabine-os-hr-addition", direction: "supports", inference: "randomized-comparison", applicability: IPD },
    ],
  },
  {
    id: "capecitabine-toxicity-cbcsg010",
    statement: "In CBCSG010, 8.4% given capecitabine had grade 3 or higher hand-foot syndrome, and grade 3 or higher neutropenia occurred in 45.8% with capecitabine and 41.0% without.",
    kind: "safety",
    situation: { ...EARLY_TNBC_CAPECITABINE_ERA, phase: ["adjuvant-after-primary-surgery"] },
    outcome: { endpoint: "adverse-event" },
    intervention: ["capecitabine"],
    evidence: [
      { result: "cbcsg010-hand-foot-grade3", direction: "supports", inference: "randomized-comparison", applicability: {} },
      { result: "cbcsg010-grade3-neutropenia", direction: "supports", inference: "randomized-comparison", applicability: {},
        overlapNote: "The same patients' blood counts; cited for the neutropenia rates in both arms." },
    ],
  },

  /* ---------------------------------------------------------------- The neoadjuvant backbone. */
  {
    id: "carboplatin-raises-pcr",
    statement: "Carboplatin raised the complete response rate: 60% against 44% in CALGB-40603, and 53% with veliparib against 31% for paclitaxel alone in BrighTNess (58% with carboplatin alone).",
    kind: "effect",
    situation: NEOADJUVANT_TNBC,
    outcome: { endpoint: "pathologic-complete-response" },
    intervention: ["carboplatin"],
    evidence: [
      { result: "calgb-40603-pcr-breast-carboplatin", direction: "supports", inference: "randomized-comparison", applicability: {} },
      { result: "calgb-40603-pcr-breast-axilla-carboplatin", direction: "supports", inference: "randomized-comparison", applicability: {},
        overlapNote: "The same patients' breast and axilla response; cited for the stricter definition." },
      { result: "brightness-pcr-carbo-veliparib-vs-paclitaxel", direction: "supports", inference: "randomized-comparison", applicability: { intervention: "Carboplatin was given with veliparib; BrighTNess found no gain from veliparib on top of carboplatin, so the combination is read as carboplatin's effect." } },
      { result: "brightness-pcr-carbo-veliparib-vs-carboplatin", direction: "supports", inference: "randomized-comparison", applicability: { intervention: "This line compares veliparib added to carboplatin, not carboplatin itself; it is cited to show that veliparib added nothing." },
        overlapNote: "The same trial's comparison of carboplatin with and without veliparib." },
    ],
  },
  {
    id: "carboplatin-efs-brightness",
    statement: "In BrighTNess, the event-free survival hazard ratio was 0.63 (95% CI 0.43 to 0.92) for carboplatin plus veliparib against paclitaxel, 0.57 post hoc for carboplatin alone, and 1.12 for adding veliparib.",
    kind: "effect",
    situation: NEOADJUVANT_TNBC,
    outcome: { endpoint: "event-free-survival" },
    intervention: ["carboplatin"],
    evidence: [
      { result: "brightness-efs-hr-carbo-veliparib-vs-paclitaxel", direction: "supports", inference: "randomized-comparison", applicability: { intervention: "Carboplatin was given with veliparib; the combination is read as carboplatin's effect because veliparib added nothing to it." },
        overlapNote: "The post hoc carboplatin-alone comparison below shares the same paclitaxel control arm; it is cited to show the effect without veliparib, not as a second trial." },
      { result: "brightness-efs-hr-carboplatin-vs-paclitaxel-posthoc", direction: "supports", inference: "randomized-comparison", applicability: { analysis: "A post hoc comparison of carboplatin with paclitaxel alone." } },
      { result: "brightness-efs-hr-carbo-veliparib-vs-carboplatin", direction: "disputes", inference: "randomized-comparison", applicability: { intervention: "This line compares veliparib added to carboplatin, not carboplatin itself; it is cited to show that veliparib added nothing." } },
    ],
  },
  {
    id: "neopact-anthracycline-free",
    statement: "In NeoPACT, a single-arm trial of docetaxel, carboplatin and pembrolizumab, the complete response rate was 58% (95% CI 48% to 67%) and 3-year event-free survival 86%.",
    kind: "rate",
    situation: NEOADJUVANT_TNBC,
    outcome: { endpoint: "pathologic-complete-response" },
    intervention: ["pembrolizumab", "carboplatin", "docetaxel"],
    evidence: [
      { result: "neopact-pcr-rate", direction: "supports", inference: "single-arm", applicability: {},
        overlapNote: "The event-free survival and safety lines below count the same single-arm group; they are one trial's results, not independent confirmation." },
      { result: "neopact-efs-3y-itt", direction: "supports", inference: "single-arm", applicability: { endpoint: "The same single group's event-free survival; the claim leads with the complete response rate." },
        overlapNote: "The same single group's safety count is cited below; both describe one trial of one arm." },
      { result: "neopact-efs-3y-by-response", direction: "supports", inference: "single-arm", applicability: { endpoint: "The same single group's event-free survival split by response, a group formed by treatment." },
        overlapNote: "The same patients' event-free survival split by response, which is a group formed by treatment." },
      { result: "neopact-grade3-trae", direction: "supports", inference: "single-arm", applicability: { endpoint: "The same single group's grade 3 or higher adverse events: the cost side of the regimen." } },
    ],
  },
  {
    id: "no-rct-anthracycline-free-pembrolizumab",
    statement: "No randomized trial has reported docetaxel, carboplatin and pembrolizumab without an anthracycline against KEYNOTE-522; SCARLET (NCT05929768) is recruiting.",
    kind: "absence",
    situation: NEOADJUVANT_TNBC,
    intervention: ["pembrolizumab", "carboplatin", "docetaxel"],
    searches: [
      { registry: "clinicaltrials.gov", query: "condition: triple negative breast cancer; intervention: pembrolizumab AND carboplatin; terms: anthracycline; randomized allocation", url: ctgov("triple negative breast cancer", "pembrolizumab AND carboplatin", "anthracycline"), on: ON, found: 16, ongoingTrials: ["NCT05929768"],
        reading: "SCARLET (SWOG S2212, NCT05929768, recruiting, estimated 2400 patients, primary endpoint breast cancer event-free survival) randomizes the usual chemo-immunotherapy against a shorter docetaxel, carboplatin and pembrolizumab regimen without an anthracycline. No results are posted." },
      { registry: "pubmed", query: "(anthracycline-free OR anthracycline-sparing OR \"without anthracycline\" OR \"omission of anthracycline\") AND pembrolizumab AND TNBC AND randomized controlled trial[pt]", url: pubmed("(anthracycline-free OR anthracycline-sparing OR \"without anthracycline\" OR \"omission of anthracycline\") AND pembrolizumab AND TNBC AND randomized controlled trial[pt]"), on: ON, found: 4,
        reading: "Reports from KEYNOTE-522 (surgical outcomes, PMID 41739398; quality of life, PMID 38913881; event-free survival by residual cancer burden, PMID 38369015) and a phase II trial of low-dose pembrolizumab with chemotherapy against chemotherapy (PMID 41443410). None compares an anthracycline-free pembrolizumab regimen with the KEYNOTE-522 regimen." },
    ],
  },

  /* ---------------------------------------------------------------- ctDNA. */
  {
    id: "ctdna-prognosis-bre12-158",
    statement: "In the BRE post-neoadjuvant trial for residual triple-negative breast cancer, detectable ctDNA at assignment was linked to shorter distant disease-free survival (hazard ratio 2.99, 95% CI 1.38 to 6.48) and overall survival (hazard ratio 4.16, 95% CI 1.66 to 10.42).",
    kind: "prognosis",
    situation: CTDNA_TNBC,
    outcome: { endpoint: "distant-disease-free-survival" },
    evidence: [
      { result: "bre12-158-ddfs-hr-ctdna", direction: "supports", inference: "prognostic-association", applicability: {},
        overlapNote: "The same patients' overall survival appears in another line of this claim; it is one analysis of one cohort, not independent confirmation." },
      { result: "bre12-158-ddfs-24m-ctdna", direction: "supports", inference: "rate-description", applicability: {},
        overlapNote: "The landmark rates behind the same hazard ratio." },
      { result: "bre12-158-os-hr-ctdna", direction: "supports", inference: "prognostic-association", applicability: { endpoint: "The same patients' overall survival; the claim leads with distant disease-free survival." } },
    ],
  },
  {
    id: "ctdna-lead-time-garcia-murillas",
    statement: "In a UK cohort, ctDNA during follow-up carried a relapse hazard ratio of 25.2 (95% CI 6.7 to 95.6), preceded clinical relapse by a median 10.7 months, and found 22 of 23 extracranial but 1 of 6 brain-only relapses.",
    kind: "rate",
    situation: CTDNA_TNBC,
    outcome: { endpoint: "ctdna-detection" },
    evidence: [
      { result: "garcia-murillas-ctdna-lead-time-combined", direction: "supports", inference: "rate-description", applicability: GARCIA,
        overlapNote: "The relapse-site counts below come from the same combined cohort; they describe which relapses ctDNA found, not a second estimate of the lead time." },
      { result: "garcia-murillas-extracranial-relapse-detected", direction: "supports", inference: "rate-description", applicability: GARCIA,
        overlapNote: "The brain-only count below is from the same cohort and completes the picture by relapse site." },
      { result: "garcia-murillas-brain-only-relapse-detected", direction: "supports", inference: "rate-description", applicability: GARCIA },
      { result: "garcia-murillas-rfs-hr-ctdna-during-followup", direction: "supports", inference: "prognostic-association", applicability: { ...GARCIA, endpoint: "Relapse-free survival in the main cohort, the risk side of the same ctDNA test." } },
    ],
  },
  {
    id: "ctdna-triggered-pembrolizumab-c-trak-tn",
    statement: "In c-TRAK TN, ctDNA was detected in 27.3% (44 of 161) under surveillance; 72% (23 of 32) already had metastases, and none of 5 on pembrolizumab had sustained clearance.",
    kind: "rate",
    situation: CTDNA_TNBC,
    outcome: { endpoint: "ctdna-detection" },
    intervention: ["pembrolizumab"],
    evidence: [
      { result: "c-trak-tn-ctdna-detection-12m", direction: "supports", inference: "single-arm", applicability: {},
        overlapNote: "The other c-TRAK TN lines count subsets of the same surveillance cohort; the lines are one trial's results, not independent confirmation of each other." },
      { result: "c-trak-tn-metastases-at-ctdna-detection-intervention", direction: "supports", inference: "single-arm", applicability: {},
        overlapNote: "Counted in the same trial's patients with ctDNA detected, who also supply the clearance and relapse counts below." },
      { result: "c-trak-tn-sustained-clearance-on-pembrolizumab", direction: "supports", inference: "single-arm", applicability: {},
        overlapNote: "The five patients who started pembrolizumab are among those counted in the relapse line below; one trial, not two." },
      { result: "c-trak-tn-relapse-without-prior-ctdna", direction: "supports", inference: "single-arm", applicability: {} },
    ],
  },
  {
    id: "no-rct-ctdna-triggered-survival",
    statement: "In PubMed and ClinicalTrials.gov searches, no randomized trial has shown that ctDNA-triggered treatment improves survival in early triple-negative disease; ASPRIA (NCT04434040) is not randomized, ZEST (NCT04915755) closed small, and Apollo (NCT04501523) is recruiting.",
    kind: "absence",
    situation: RESIDUAL_AFTER_IO,
    searches: [
      { registry: "clinicaltrials.gov", query: "condition: triple negative breast cancer; intervention: circulating tumor DNA OR ctDNA; randomized allocation", url: ctgov("triple negative breast cancer", "circulating tumor DNA OR ctDNA", ""), on: ON, found: 7, ongoingTrials: ["NCT04915755", "NCT04501523", "NCT06992336"],
        reading: "ZEST (NCT04915755) randomized niraparib against placebo in ctDNA-positive disease; its registry record is active, not recruiting, lists 40 enrolled and posts results, and no efficacy report was found in the PubMed search below. Apollo (NCT04501523, recruiting, phase 2, primary completion estimated August 2027) assigns ctDNA-positive patients after neoadjuvant chemotherapy to tislelizumab with capecitabine, capecitabine, or follow-up, with 5-year disease-free survival as the primary endpoint. NCT06992336 (recruiting, phase 2) randomizes ctDNA-positive residual disease to apatinib, camrelizumab and capecitabine or investigator's choice. NCT05770531 uses ctDNA to guide a change in chemotherapy. Two records are surveillance-only studies." },
      { registry: "clinicaltrials.gov", query: "identifier: NCT04434040 (ASPRIA)", url: "https://clinicaltrials.gov/api/v2/studies/NCT04434040", on: ON, found: 1,
        reading: "ASPRIA is a single-arm phase 2 trial of atezolizumab with sacituzumab govitecan in patients with ctDNA-positive residual disease, active and not recruiting. It has no comparison group, so it cannot show a survival benefit." },
      { registry: "pubmed", query: "(ctDNA OR \"circulating tumor DNA\" OR \"circulating tumour DNA\") AND TNBC AND (guided OR triggered OR directed OR surveillance) AND randomized controlled trial[pt]", url: pubmed("(ctDNA OR \"circulating tumor DNA\" OR \"circulating tumour DNA\") AND TNBC AND (guided OR triggered OR directed OR surveillance) AND randomized controlled trial[pt]"), on: ON, found: 5,
        reading: "Tissue-free against tumour-informed ctDNA assays (PMID 42593771), c-TRAK TN (PMID 36423745), the BRE12-158 primary report (PMID 34910554: genomically directed therapy against physician's choice, 2-year disease-free survival 56.6% against 62.4%, no difference), a body mass index and ctDNA analysis (PMID 33199491) and the BRE12-158 ctDNA analysis (PMID 32644110). None shows that ctDNA-triggered treatment improves survival." },
    ],
  },

  /* ---------------------------------------------------------------- What pembrolizumab costs afterwards. */
  {
    id: "kn522-quality-of-life",
    statement: "In KEYNOTE-522, pembrolizumab changed global health status by -1.04 points (95% CI -3.46 to 1.38) and physical functioning by -2.85 (-5.11 to -0.60) before surgery, and by -0.41 and -1.57 after.",
    kind: "safety",
    situation: KN522_PRO,
    intervention: ["pembrolizumab"],
    evidence: [
      { result: "keynote-522-qol-ghs-diff-neoadjuvant-wk21", direction: "supports", inference: "randomized-comparison", applicability: {} },
      { result: "keynote-522-qol-physical-diff-neoadjuvant-wk21", direction: "supports", inference: "randomized-comparison", applicability: {},
        overlapNote: "The same patients' physical functioning score; cited because it is the one domain with an interval clear of zero." },
      { result: "keynote-522-qol-ghs-diff-adjuvant-wk24", direction: "supports", inference: "randomized-comparison", applicability: {} },
      { result: "keynote-522-qol-physical-diff-adjuvant-wk24", direction: "supports", inference: "randomized-comparison", applicability: {},
        overlapNote: "The same adjuvant-phase patients' physical functioning score." },
    ],
  },
  {
    id: "irae-rates-real-world",
    statement: "Real-world cohorts of early triple-negative breast cancer treated with pembrolizumab plus chemotherapy (Jayan et al., Neo-Real, and a US multicentre cohort) report any-grade immune-related adverse events in 34%, 31% and 57.5%, and grade 3 or higher in 13.6% and 26.1%; in Jayan et al., 67 events remained unresolved at last follow-up (55%, 37 of 67, had improved to grade 1) and two patients died after colitis.",
    kind: "safety",
    situation: EARLY_PEMBROLIZUMAB,
    outcome: { endpoint: "adverse-event" },
    intervention: ["pembrolizumab"],
    evidence: [
      { result: "rw-two-centre-irae-any-grade", direction: "supports", inference: "rate-description", applicability: {},
        overlapNote: "The discontinuation line below counts the same patients: the cost of the events, not a second cohort." },
      { result: "rw-two-centre-irae-pembrolizumab-discontinued", direction: "supports", inference: "rate-description", applicability: { endpoint: "Stopping pembrolizumab because of these events: the treatment cost of them, not their rate." },
        overlapNote: "The same two-centre patients appear in the unresolved-event and colitis-death lines below: one cohort, not several." },
      { result: "neo-real-irae-any-grade", direction: "supports", inference: "rate-description", applicability: {},
        overlapNote: "The grade 3 or higher line below counts the same patients: a severity split, not a second cohort." },
      { result: "neo-real-irae-grade3-or-higher", direction: "supports", inference: "rate-description", applicability: {} },
      { result: "us-19-site-irae-any-grade", direction: "supports", inference: "rate-description", applicability: {},
        overlapNote: "The grade 3 or higher line below counts the same patients: a severity split, not a second cohort." },
      { result: "us-19-site-irae-grade3-or-higher", direction: "supports", inference: "rate-description", applicability: {} },
      { result: "rw-two-centre-irae-unresolved-at-last-followup", direction: "supports", inference: "rate-description", applicability: {},
        overlapNote: "Counts events, not patients, in the two-centre cohort already cited above." },
      { result: "rw-two-centre-colitis-deaths", direction: "supports", inference: "rate-description", applicability: {} },
    ],
  },
  {
    id: "chronic-irae-after-adjuvant-anti-pd1-in-melanoma",
    statement: "After adjuvant anti-PD-1 for resected melanoma, 167 of 387 patients (43.2%) in the Patrinely et al. multicentre retrospective cohort had immune-related events persisting beyond 12 weeks after stopping, and 143 of those 167 (85.6%) still had them at last follow-up.",
    kind: "rate",
    situation: MELANOMA_ADJUVANT,
    intervention: [{ kind: "strategy", id: "adjuvant-anti-pd-1" }],
    outcome: { endpoint: "adverse-event" },
    evidence: [
      { result: "melanoma-adjuvant-anti-pd1-chronic-irae", direction: "supports", inference: "rate-description" },
      { result: "melanoma-adjuvant-anti-pd1-chronic-irae-persisting", direction: "supports", inference: "rate-description",
        overlapNote: "The same patients: of those with a chronic event, how many still had it at the last follow-up." },
    ],
  },
  {
    id: "chronic-irae-melanoma",
    statement: "In the Patrinely et al. multicentre retrospective cohort of resected melanoma given adjuvant anti-PD-1, 167 of 387 patients (43.2%) had immune-related events persisting beyond 12 weeks after stopping; 143 of the 167 (85.6%) still had them at last follow-up.",
    kind: "translation",
    situation: EARLY_PEMBROLIZUMAB,
    intervention: ["pembrolizumab"],
    premises: ["chronic-irae-after-adjuvant-anti-pd1-in-melanoma"],
    assumptions: [{
      id: "melanoma-rate-stands-for-tnbc", kind: "baseline-exchangeability",
      statement: "Applying melanoma figures to triple-negative breast cancer assumes a similar rate and spectrum of lasting immune-related events after anti-PD-1 treatment given with and after chemotherapy. No breast cancer cohort has counted events that persist 12 weeks after treatment stops, and the slice holds no search that shows one.",
      from: ["chronic-irae-after-adjuvant-anti-pd1-in-melanoma"],
      bridges: ["cancer", "receptorStatus", "phase"], carries: "absolute-risk", failsTo: "source-does-not-apply",
    }],
    evidence: [
      { result: "melanoma-adjuvant-anti-pd1-chronic-irae", direction: "supports", inference: "cross-trial", applicability: MELANOMA },
      { result: "melanoma-adjuvant-anti-pd1-chronic-irae-persisting", direction: "supports", inference: "cross-trial", applicability: MELANOMA,
        overlapNote: "The same patients: of those with a chronic event, how many still had it at the last follow-up." },
    ],
  },
];
