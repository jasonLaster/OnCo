import type { Endpoint, InterventionItem, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { paperResults } from "../paper-results";
import { primaryMastectomy } from "./breast-axilla-nodal-rt/situations";
import type { SliceAddition } from "./ingestion-backfill-2026-12";

// Europe PMC fullTextXML, SHA-256 of each response before parsing.
// PMC3273723 099f3ac074d3dc11205789dd3b6993dbcd9e71d15f6a0895d8761a02bc7e99f8
// PMC5015598 bcd6427b3dfdc25ca391f229a4da8362306442eec3662f6b6a03649415875b05
// PMC6451189 b075db04ed883289562254a16a7a61a679dd21521a2230e54c2d3e0ff5830328
// PMC7255982 285671bfedae84b2a4ddf1de2b65174c3431530fece27094488cdba1a3b4bc4a
// The overviews combine trials. A related OnCo trial is not a registration
// for the entire pooled cohort. CBCSG010 and the one-to-three-node analysis
// already have cohorts, so their new endpoints use those same identities.
const cohorts: SliceAddition["cohorts"] = [
  { id: "p66-pc-all", description: "EBCTCG polychemotherapy trials. Published comparison sizes are rounded and some shared controls contribute more than once." },
  { id: "p66-pc-tax", description: "Taxane plus anthracycline versus non-taxane chemotherapy, approximately 44,000 women.", containedIn: "p66-pc-all" },
  { id: "p66-pc-ac", description: "Anthracycline regimens versus CMF, approximately 18,000 women.", containedIn: "p66-pc-all" },
  { id: "p66-pc-nil", description: "Comparisons against no chemotherapy.", containedIn: "p66-pc-all" },
  { id: "p66-pc-a-nil", description: "Anthracycline versus no chemotherapy, approximately 8,500 women.", containedIn: "p66-pc-nil" },
  { id: "p66-pc-cmf", description: "CMF versus no chemotherapy, approximately 5,000 women.", containedIn: "p66-pc-nil" },
  { id: "p66-pc-fixed", description: "Four extra cycles of taxane on a fixed chemotherapy backbone.", containedIn: "p66-pc-tax" },
  { id: "p66-pc-double", description: "Extra taxane cycles versus additional cycles of other drugs.", containedIn: "p66-pc-tax" },
  { id: "p66-pc-er-well", description: "ER-positive, well differentiated tumours.", containedIn: "p66-pc-tax" },
  { id: "p66-pc-er-moderately", description: "ER-positive, moderately differentiated tumours.", containedIn: "p66-pc-tax" },
  { id: "p66-pc-high", description: "Higher cumulative anthracycline doses meeting both dose thresholds, approximately 9,500 women.", containedIn: "p66-pc-ac" },
  { id: "p66-pc-highest", description: "Highest cumulative anthracycline doses including CAF and CEF.", containedIn: "p66-pc-high" },
  { id: "p66-pc-er-high", description: "ER above 100 fmol/mg cytosol protein in comparisons against CMF.", containedIn: "p66-pc-ac" },
  { id: "p66-pc-er-poor", description: "ER-poor disease in the CMF trials.", containedIn: "p66-pc-cmf" },
  { id: "p66-pc-er-positive", description: "ER-positive disease in the CMF trials.", containedIn: "p66-pc-cmf" },
  { id: "p66-pc-endocrine", description: "ER-positive disease with five years of endocrine therapy in both arms.", containedIn: "p66-pc-nil", overlapsWith: ["p66-pc-cmf", "p66-pc-a-nil"] },
  { id: "p66-pc-older", description: "women aged 55 to 69 receiving endocrine therapy.", containedIn: "p66-pc-endocrine" },
  { id: "p66-pc-younger", description: "younger women receiving endocrine therapy.", containedIn: "p66-pc-endocrine" },
  { id: "p66-pc-pre", description: "younger women known to be premenopausal or perimenopausal receiving endocrine therapy.", containedIn: "p66-pc-younger" },
  { id: "p66-pc-cardiac", description: "Trials comparing anthracyclines with CMF or no chemotherapy.", containedIn: "p66-pc-all", overlapsWith: ["p66-pc-ac", "p66-pc-a-nil"] },
  { id: "p66-pc-tax-young", description: "Taxane comparisons before age 70.", containedIn: "p66-pc-tax" },
  { id: "p66-di-all", description: "EBCTCG individual patient data from 26 dose-intensification trials.", n: 37298 },
  { id: "p66-di-a", description: "Dose-dense trials, groups A1 to A3.", n: 15512, containedIn: "p66-di-all" },
  { id: "p66-di-same", description: "Seven trials with the same drugs, doses and cycle count in both arms.", n: 10004, containedIn: "p66-di-a" },
  { id: "p66-di-sensitivity", description: "Group A1 excluding GONO and Pisa/Genoa.", containedIn: "p66-di-same" },
  { id: "p66-di-er-negative", description: "Group A1, ER-negative tumours.", containedIn: "p66-di-same" },
  { id: "p66-di-er-positive", description: "Group A1, ER-positive tumours.", containedIn: "p66-di-same" },
  { id: "p66-di-a2", description: "Dose-dense trials with extra drugs in the control arm.", containedIn: "p66-di-a" },
  { id: "p66-di-a3", description: "Dose-dense trials with higher doses or extra drugs in the dose-dense arm.", containedIn: "p66-di-a" },
  { id: "p66-di-b", description: "sequential versus concurrent trials with the same drugs.", n: 9644, containedIn: "p66-di-all" },
  { id: "p66-di-c", description: "trials combining sequencing with shorter intervals.", n: 6532, containedIn: "p66-di-all" },
  { id: "p66-di-d", description: "trials increasing the anthracycline dose per cycle.", n: 4226, containedIn: "p66-di-all" },
  { id: "p66-di-long-ac", description: "Trials of six to eight accelerated cycles using anthracyclines without a taxane.", containedIn: "p66-di-all", overlapsWith: ["p66-di-a"] },
  { id: "p66-di-long-tax", description: "Trials of six to eight accelerated cycles with anthracyclines and a taxane.", containedIn: "p66-di-all", overlapsWith: ["p66-di-a"] },
  { id: "p66-di-short-tax", description: "Trials of three to four accelerated cycles with a taxane.", containedIn: "p66-di-all", overlapsWith: ["p66-di-a"] },
  { id: "p66-di-short-ac", description: "Trials of three to four accelerated cycles without a taxane.", containedIn: "p66-di-all", overlapsWith: ["p66-di-a"] },
  { id: "p66-di-anthra", description: "Anthracycline dose intensification without taxane intensification.", containedIn: "p66-di-all", overlapsWith: ["p66-di-a", "p66-di-d"] },
  { id: "p66-rt-all", description: "EBCTCG chest wall and regional irradiation after mastectomy, 22 trials.", n: 8135 },
  { id: "p66-rt-neg", description: "Node-negative after axillary dissection.", n: 700, containedIn: "p66-rt-all" },
  { id: "p66-rt-ns", description: "Node-negative after axillary sampling.", n: 870, containedIn: "p66-rt-all" },
  { id: "p66-rt-pos", description: "Node-positive after axillary dissection.", n: 3131, containedIn: "p66-rt-pn", overlapsWith: ["axrt-pmrt"] },
  { id: "p66-rt-ps", description: "Node-positive after axillary sampling.", n: 2541, containedIn: "p66-rt-pn" },
  { id: "p66-rt-pn", description: "Node-positive participants with known axillary sampling or dissection.", containedIn: "p66-rt-all", overlapsWith: ["axrt-pmrt"] },
  { id: "p66-rt-sys", description: "One to three involved nodes, systemic treatment planned in both groups.", n: 1133, containedIn: "axrt-pmrt" },
  { id: "p66-rt-one", description: "One positive node with systemic treatment.", n: 318, containedIn: "p66-rt-known" },
  { id: "p66-rt-many", description: "Four or more positive nodes after axillary dissection.", n: 1772, containedIn: "p66-rt-pos" },
  { id: "p66-rt-regional", description: "Node-positive women in separate trials of regional irradiation without chest wall treatment.", n: 1029 },
  { id: "p66-rt-known", description: "Detailed node counts available with systemic therapy.", n: 683, containedIn: "p66-rt-sys" },
  { id: "p66-cbc-cape", description: "Capecitabine group in the modified intention-to-treat population.", n: 297, containedIn: "cbcsg010-mitt" },
  { id: "p66-cbc-random", description: "All women randomised in CBCSG010, including those who withdrew before receiving therapy.", n: 610, overlapsWith: ["cbcsg010-mitt"] },
  { id: "p66-cbc-node", description: "Node-positive subgroup of CBCSG010.", containedIn: "cbcsg010-mitt" },
];

type Treatment = Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind">;
function strategy(active: string, control?: string): Treatment {
  const item = (qualifier: string): InterventionItem => ({ kind: "strategy", id: "chemotherapy", qualifier });
  return {
    intervention: [item(active)], comparator: control ? [item(control)] : [],
    comparatorKind: control ? "active" : "observation",
  };
}

const cape = ["capecitabine", "docetaxel", "epirubicin", "cyclophosphamide"];
const control = ["docetaxel", "fluorouracil", "epirubicin", "cyclophosphamide"];
const treatment = {
  tax: strategy("a taxane plus anthracycline chemotherapy", "anthracycline chemotherapy without a taxane"),
  fixed: strategy("a taxane added to a fixed anthracycline regimen", "the same regimen alone"),
  double: strategy("additional taxane cycles", "roughly twice as much non-taxane chemotherapy"),
  ac: strategy("anthracycline-based chemotherapy", "CMF"),
  high: strategy("regimens with higher cumulative anthracycline doses", "CMF"),
  highest: strategy("regimens with the highest cumulative anthracycline doses", "standard CMF"),
  aNil: strategy("anthracycline-based chemotherapy"),
  cmf: strategy("standard or near-standard CMF"),
  mixed: strategy("anthracycline-based chemotherapy", "CMF or no chemotherapy"),
  endo: strategy("chemotherapy plus endocrine therapy", "endocrine therapy alone"),
  di: strategy("dose-intense chemotherapy", "standard scheduling"),
  a: strategy("two-weekly chemotherapy", "standard intervals"),
  same: strategy("two-weekly chemotherapy", "the same chemotherapy every three weeks"),
  b: strategy("sequential anthracycline and taxane treatment", "concurrent treatment"),
  c: strategy("two-weekly sequential treatment", "three-weekly concurrent treatment"),
  d: strategy("higher doses over fewer cycles", "standard doses over more cycles"),
  rt: { intervention: [{ kind: "radiotherapy", id: "chest-wall-and-regional-nodes" }], comparatorKind: "observation" },
  regional: { intervention: [{ kind: "radiotherapy", id: "regional-nodes-only" }], comparatorKind: "observation" },
  untreated: { intervention: [{ kind: "observation", id: "no-postmastectomy-radiotherapy" }], comparatorKind: "none" },
  cbc: { intervention: cape, comparator: control, comparatorKind: "active" },
  cape: { intervention: cape, comparatorKind: "none" },
  trial: { intervention: [{ kind: "strategy", id: "adjuvant-chemotherapy", qualifier: "CBCSG010 arms pooled" }], comparatorKind: "none" },
} satisfies Record<string, Treatment>;

const limits = {
  regimens: "The trials used different drug combinations and doses. The pooled rate ratio cannot identify the best regimen for an individual patient.",
  duration: "Adding taxane cycles also extended treatment. Little follow-up beyond eight years was available in this comparison.",
  double: "The control groups received more non-taxane treatment. Follow-up was short and the abstract and results give different P values.",
  dose: "These comparisons across trials are indirect. Higher anthracycline doses often came with additional chemotherapy.",
  older: "These trials predated modern supportive care and many omitted endocrine therapy. Their absolute risks may differ from those seen today.",
  marker: "These subgroup estimates are imprecise and do not establish differential benefit. Historical ER assays and cutoffs differ from current practice.",
  deaths: "Deaths without recurrence can have causes unrelated to treatment. Cause reporting and length of follow-up varied between trials.",
  schedule: "The pooled estimate combines several ways of increasing dose intensity. Treatment schedules and supportive care varied across trials.",
  timing: "Few recurrences were recorded after the first decade. These intervals describe separate periods in the same trial populations.",
  density: "The two-weekly groups received preventive growth factors. The comparison includes that supportive care.",
  subset: "These trial subsets were not randomised against one another. The estimates cannot establish which schedule is best or who benefits more.",
  toxicity: "Individual data on non-fatal toxicity were not collected. Incomplete treatment was particularly common with longer sequential regimens.",
  cause: "Many deaths without recurrence had no known cause. This endpoint cannot establish whether treatment caused a death.",
  rt: "The trials used older radiation techniques and systemic treatments. Current baseline risks may differ substantially.",
  dissection: "The operations were not randomly assigned. A difference between the trial subsets cannot establish the effect of choosing a different operation.",
  one: "Detailed node counts were available for only some women receiving systemic treatment. The comparison by node count was small.",
  regional: "These trials irradiated the regional nodes without the chest wall. They cannot isolate the effect of adding chest wall treatment.",
  baseline: "This describes the unirradiated arm only. Baseline recurrence risk in older trials may differ from current risk.",
  cbc: "The open-label trial excluded women who never started therapy. The regimens differed in both phases, and the control schedule is older. These results do not address residual disease after neoadjuvant therapy.",
  cbcSub: "The subgroup analysis was exploratory. The authors found no significant treatment interactions, so the result cannot establish preferential benefit in node-positive disease.",
  cbcTox: "Safety assessment was open-label without central review. The regimens differed in both phases, limiting attribution to a single drug.",
  cbcDose: "Only the capecitabine arm could have a capecitabine dose reduction. The paper does not give each cycle’s denominator or show whether dose changes affected outcomes.",
  protocol: "This proportion describes protocol adherence among women who began therapy. It cannot establish the effect of any deviation on survival.",
  cbcFollow: "The final report included fewer disease-free survival events than originally planned. Crude event percentages do not account for censoring.",
  cbcStart: "The abstract describes the treated population as randomised. The full text reports additional women who withdrew consent before taking a dose.",
};

const early: Situation = { cancer: "breast-cancer", phase: ["neoadjuvant", "adjuvant-after-primary-surgery"] };
const afterSurgery: Situation = { ...early, phase: ["adjuvant-after-primary-surgery"] };
const positive: Situation["axillaryNodes"] = ["1-3", "4-or-more"];
const dissection: Situation = { ...primaryMastectomy, axillaryStagingMethod: ["alnd"] };
const nodal: Record<string, Situation> = {
  "p66-rt-neg": { ...dissection, axillaryNodes: ["none"] },
  "p66-rt-ns": { ...primaryMastectomy, axillaryNodes: ["none"] },
  "p66-rt-pos": { ...dissection, axillaryNodes: positive },
  "p66-rt-ps": { ...primaryMastectomy, axillaryNodes: positive },
  "p66-rt-pn": { ...primaryMastectomy, axillaryNodes: positive },
  "p66-rt-many": { ...dissection, axillaryNodes: ["4-or-more"] },
  "p66-rt-regional": { ...primaryMastectomy, axillaryNodes: positive },
  ...Object.fromEntries(["axrt-pmrt", "p66-rt-sys", "p66-rt-one", "p66-rt-known"]
    .map(id => [id, { ...dissection, axillaryNodes: ["1-3"] } satisfies Situation])),
};

function population(cohort: string): Situation {
  if (nodal[cohort]) return nodal[cohort];
  if (cohort.startsWith("p66-cbc-") || cohort === "cbcsg010-mitt") {
    return { ...afterSurgery, receptorStatus: ["triple-negative"], ...(cohort === "p66-cbc-node" && { axillaryNodes: positive }) };
  }
  if (cohort === "p66-pc-tax-young") return { ...early, ageBand: ["under-70"] };
  // The EBCTCG chemotherapy comparisons span receptor types. ER alone
  // does not define HER2 status or identify triple-negative disease.
  return early;
}

const rows: [string, Endpoint, keyof typeof treatment, keyof typeof limits, string][] = [
  ["p66-pc-tax-rr", "time-to-recurrence", "tax", "regimens", "Across the taxane trials, the rate ratio for any breast cancer recurrence was 0.86 with a taxane plus anthracycline chemotherapy versus anthracycline chemotherapy without a taxane."],
  ["p66-pc-tax-bc", "breast-cancer-mortality", "tax", "regimens", "Across the taxane trials, the rate ratio for breast cancer mortality was 0.87 with a taxane plus anthracycline chemotherapy versus anthracycline chemotherapy without a taxane."],
  ["p66-pc-tax-os", "overall-survival", "tax", "regimens", "Across the taxane trials, the rate ratio for all-cause mortality was 0.89 with a taxane plus anthracycline chemotherapy versus anthracycline chemotherapy without a taxane."],
  ["p66-pc-tax-er", "breast-cancer-mortality", "tax", "regimens", "The authors reported no clear evidence that the taxane effect on breast cancer mortality differed by ER status."],
  ["p66-pc-fixed-bc", "breast-cancer-mortality", "fixed", "duration", "With the background regimen held constant, the rate ratio for breast cancer mortality was 0.86 with a taxane added to a fixed anthracycline regimen versus the same regimen alone."],
  ["p66-pc-fixed-bc-8y", "breast-cancer-mortality", "fixed", "duration", "At 8 years, breast cancer mortality was 21.1% with added taxane cycles and 23.9% without them."],
  ["p66-pc-double-bc", "breast-cancer-mortality", "double", "double", "With more chemotherapy in the control arm, the rate ratio for breast cancer mortality was 0.94 with additional taxane cycles versus roughly twice as much non-taxane chemotherapy."],
  ["p66-pc-tax-well", "breast-cancer-mortality", "tax", "marker", "For well differentiated ER-positive tumours, the rate ratio for breast cancer mortality was 0.68 with a taxane plus anthracycline chemotherapy versus anthracycline chemotherapy without a taxane."],
  ["p66-pc-tax-moderately", "breast-cancer-mortality", "tax", "marker", "For moderately differentiated ER-positive tumours, the rate ratio for breast cancer mortality was 0.77 with a taxane plus anthracycline chemotherapy versus anthracycline chemotherapy without a taxane."],
  ["p66-pc-high-rr", "time-to-recurrence", "high", "dose", "In the higher-dose trials, the rate ratio for any breast cancer recurrence was 0.89 for higher cumulative anthracycline doses versus CMF."],
  ["p66-pc-high-bc", "breast-cancer-mortality", "high", "dose", "In the higher-dose trials, the rate ratio for breast cancer mortality was 0.80 for higher cumulative anthracycline doses versus CMF."],
  ["p66-pc-high-os", "overall-survival", "high", "dose", "In the higher-dose trials, the rate ratio for all-cause mortality was 0.84 for higher cumulative anthracycline doses versus CMF."],
  ["p66-pc-highest-bc", "breast-cancer-mortality", "highest", "dose", "In the highest-dose comparison, the rate ratio for breast cancer mortality was 0.78 for the regimens with the highest cumulative anthracycline doses versus standard CMF."],
  ["p66-pc-ac-dist", "distant-metastasis", "ac", "regimens", "Across anthracycline doses, the rate ratio for distant recurrence was 0.88 with anthracycline-based chemotherapy versus CMF."],
  ["p66-pc-ac-rr", "time-to-recurrence", "ac", "regimens", "Across anthracycline doses, the rate ratio for any breast cancer recurrence was 0.93 with anthracycline-based chemotherapy versus CMF."],
  ["p66-pc-ac-bc", "breast-cancer-mortality", "ac", "regimens", "Across anthracycline doses, the rate ratio for breast cancer mortality was 0.89 with anthracycline-based chemotherapy versus CMF."],
  ["p66-pc-ac-os", "overall-survival", "ac", "regimens", "Across anthracycline doses, the rate ratio for all-cause mortality was 0.91 with anthracycline-based chemotherapy versus CMF."],
  ["p66-pc-ac-trend", "breast-cancer-mortality", "ac", "dose", "The comparison with CMF showed a trend towards a larger reduction in breast cancer mortality at higher cumulative anthracycline doses (P = 0.005)."],
  ["p66-pc-ac-er", "breast-cancer-mortality", "ac", "marker", "In the high ER subgroup, the rate ratio for breast cancer mortality was 0.69 with anthracycline-based chemotherapy versus CMF."],
  ["p66-pc-anil-os", "overall-survival", "aNil", "older", "The rate ratio for all-cause mortality was 0.84 with anthracycline-based chemotherapy versus no chemotherapy."],
  ["p66-pc-anil-other", "adverse-event", "aNil", "deaths", "The rate ratio for mortality from other causes was 1.20 with anthracycline-based chemotherapy versus no chemotherapy."],
  ["p66-pc-cmf-os", "overall-survival", "cmf", "older", "The rate ratio for all-cause mortality was 0.84 with standard or near-standard CMF versus no chemotherapy."],
  ["p66-pc-cmf-other", "adverse-event", "cmf", "deaths", "The rate ratio for mortality from other causes was 1.24 with standard or near-standard CMF versus no chemotherapy."],
  ["p66-pc-cmf-bc", "breast-cancer-mortality", "cmf", "older", "In the CMF trials, the rate ratio for breast cancer mortality was 0.76 with standard or near-standard CMF versus no chemotherapy."],
  ["p66-pc-er-poor", "breast-cancer-mortality", "cmf", "marker", "In ER-poor disease, the rate ratio for breast cancer mortality was 0.80 with standard or near-standard CMF versus no chemotherapy."],
  ["p66-pc-er-positive", "breast-cancer-mortality", "cmf", "marker", "In ER-positive disease, the rate ratio for breast cancer mortality was 0.74 with standard or near-standard CMF versus no chemotherapy."],
  ["p66-pc-endo-older", "breast-cancer-mortality", "endo", "marker", "Among women aged 55 to 69, the rate ratio for breast cancer mortality was 0.78 with chemotherapy plus endocrine therapy versus endocrine therapy alone."],
  ["p66-pc-endo-younger", "breast-cancer-mortality", "endo", "marker", "Among younger women, the rate ratio for breast cancer mortality was 0.72 with chemotherapy plus endocrine therapy versus endocrine therapy alone."],
  ["p66-pc-endo-pre", "breast-cancer-mortality", "endo", "marker", "Among younger women known to be premenopausal or perimenopausal, the rate ratio for breast cancer mortality was 0.76 with chemotherapy plus endocrine therapy versus endocrine therapy alone."],
  ["p66-pc-cardiac", "cardiac-event", "mixed", "deaths", "Across both comparator groups, the rate ratio for cardiac mortality was 1.56 with anthracycline-based chemotherapy versus CMF or no chemotherapy."],
  ["p66-pc-early", "adverse-event", "tax", "deaths", "Before age 70, first-year mortality without recurrence was 0.3% with a taxane and 0.2% with control chemotherapy."],
  ["p66-di-recurrence", "time-to-recurrence", "di", "schedule", "Across all trials, the rate ratio for any breast cancer recurrence was 0.86 (95% CI 0.82 to 0.89) with dose-intense chemotherapy versus standard scheduling."],
  ["p66-di-rr-10y", "time-to-recurrence", "di", "schedule", "At 10 years, recurrence risk was 28% with dose-intense chemotherapy and 31.4% with standard schedules, an absolute reduction of 3.4 percentage points."],
  ["p66-di-bc-10y", "breast-cancer-mortality", "di", "schedule", "At 10 years, breast cancer mortality was 18.9% with dose-intense chemotherapy and 21.3% with standard schedules, an absolute reduction of 2.4 percentage points."],
  ["p66-di-os-10y", "overall-survival", "di", "schedule", "At 10 years, all-cause mortality was 22.1% with dose-intense chemotherapy and 24.8% with standard schedules, an absolute reduction of 2.7 percentage points."],
  ["p66-di-other", "adverse-event", "di", "cause", "Across all trials, the rate ratio for mortality without recurrence was 0.88 (95% CI 0.78 to 0.99) with dose-intense chemotherapy versus standard scheduling."],
  ["p66-di-other-10y", "adverse-event", "di", "cause", "At 10 years, death without recurrence was estimated at 4.1% with dose-intense chemotherapy and 4.6% with standard schedules."],
  ["p66-di-early", "adverse-event", "di", "cause", "Death without recorded recurrence in the first year occurred in 0.3% with dose-intense chemotherapy and 0.4% with standard schedules."],
  ["p66-di-incomplete", "treatment-discontinuation", "di", "toxicity", "The proportion who did not complete all cycles was 11.9% with dose-intense chemotherapy and 9.2% with standard schedules."],
  ["p66-di-schedule", "time-to-recurrence", "di", "schedule", "There was no clear difference in the recurrence rate ratios across the dose-intensification strategies (P = 0.52)."],
  ["p66-di-site-dist", "distant-metastasis", "di", "schedule", "Across the dose-intensification trials, the rate ratio for distant recurrence was 0.87 (95% CI 0.84 to 0.91) with dose-intense chemotherapy versus standard scheduling."],
  ["p66-di-site-local", "local-recurrence", "di", "schedule", "Across the dose-intensification trials, the rate ratio for local recurrence was 0.79 (95% CI 0.71 to 0.88) with dose-intense chemotherapy versus standard scheduling."],
  ["p66-di-site-contra", "contralateral-breast-cancer", "di", "schedule", "Across the dose-intensification trials, the rate ratio for contralateral breast cancer was 0.77 (95% CI 0.65 to 0.91) with dose-intense chemotherapy versus standard scheduling."],
  ["p66-di-years-0-1", "time-to-recurrence", "di", "timing", "In years 0 to 1, the rate ratio for recurrence was 0.83 (99% CI 0.76 to 0.92) with dose-intense chemotherapy versus standard scheduling."],
  ["p66-di-years-2-4", "time-to-recurrence", "di", "timing", "In years 2 to 4, the rate ratio for recurrence was 0.84 (99% CI 0.77 to 0.92) with dose-intense chemotherapy versus standard scheduling."],
  ["p66-di-years-5-9", "time-to-recurrence", "di", "timing", "In years 5 to 9, the rate ratio for recurrence was 0.91 (99% CI 0.81 to 1.03) with dose-intense chemotherapy versus standard scheduling."],
  ["p66-di-same-rr", "time-to-recurrence", "same", "density", "With identical drugs and doses, the rate ratio for any breast cancer recurrence was 0.83 (95% CI 0.76 to 0.91) with two-weekly chemotherapy versus the same chemotherapy every three weeks."],
  ["p66-di-same-10y", "time-to-recurrence", "same", "density", "The estimated 10-year recurrence risk was 24% with two-weekly treatment and 28.3% with the same chemotherapy every three weeks."],
  ["p66-di-sensitivity", "time-to-recurrence", "same", "density", "Excluding the lower-dose trials, the rate ratio for any breast cancer recurrence was 0.82 (95% CI 0.75 to 0.91) with two-weekly chemotherapy versus the same chemotherapy every three weeks."],
  ["p66-di-same-bc", "breast-cancer-mortality", "same", "density", "With identical drugs and doses, the rate ratio for breast cancer mortality was 0.86 (95% CI 0.77 to 0.96) with two-weekly chemotherapy versus the same chemotherapy every three weeks."],
  ["p66-di-same-os", "overall-survival", "same", "density", "With identical drugs and doses, the rate ratio for all-cause mortality was 0.88 (95% CI 0.80 to 0.97) with two-weekly chemotherapy versus the same chemotherapy every three weeks."],
  ["p66-di-er-negative", "time-to-recurrence", "same", "subset", "For ER-negative tumours, the rate ratio for any breast cancer recurrence was 0.82 (95% CI 0.71 to 0.95) with two-weekly chemotherapy versus the same chemotherapy every three weeks."],
  ["p66-di-er-positive", "time-to-recurrence", "same", "subset", "For ER-positive tumours, the rate ratio for any breast cancer recurrence was 0.83 (95% CI 0.75 to 0.93) with two-weekly chemotherapy versus the same chemotherapy every three weeks."],
  ["p66-di-dense-rr", "time-to-recurrence", "a", "subset", "Pooling the dose-dense trials, the rate ratio for any breast cancer recurrence was 0.84 (95% CI 0.78 to 0.90) with two-weekly chemotherapy versus standard intervals."],
  ["p66-di-dense-bc", "breast-cancer-mortality", "a", "subset", "Pooling the dose-dense trials, the rate ratio for breast cancer mortality was 0.86 (95% CI 0.79 to 0.93) with two-weekly chemotherapy versus standard intervals."],
  ["p66-di-a2", "time-to-recurrence", "a", "subset", "In trials with extra drugs in the control arm, the rate ratio for any breast cancer recurrence was 0.89 (95% CI 0.76 to 1.03) with two-weekly chemotherapy versus standard intervals."],
  ["p66-di-a3", "time-to-recurrence", "a", "subset", "In trials with higher doses or extra drugs in the dose-dense arm, the rate ratio for any breast cancer recurrence was 0.79 (95% CI 0.67 to 0.92) with two-weekly chemotherapy versus standard intervals."],
  ["p66-di-b", "time-to-recurrence", "b", "subset", "In sequential versus concurrent trials with the same drugs, the rate ratio for any breast cancer recurrence was 0.87 (95% CI 0.80 to 0.95) with sequential anthracycline and taxane treatment versus concurrent treatment."],
  ["p66-di-c", "time-to-recurrence", "c", "subset", "In trials combining sequencing with shorter intervals, the rate ratio for any breast cancer recurrence was 0.82 (95% CI 0.74 to 0.90) with two-weekly sequential treatment versus three-weekly concurrent treatment."],
  ["p66-di-d", "time-to-recurrence", "d", "subset", "In trials increasing the anthracycline dose per cycle, the rate ratio for any breast cancer recurrence was 0.93 (95% CI 0.84 to 1.04) with higher doses over fewer cycles versus standard doses over more cycles."],
  ["p66-di-long-ac", "time-to-recurrence", "a", "subset", "In trials of six to eight accelerated cycles using anthracyclines without a taxane, the rate ratio for any breast cancer recurrence was 0.83 (95% CI 0.73 to 0.95) with two-weekly chemotherapy versus standard intervals."],
  ["p66-di-long-tax", "time-to-recurrence", "a", "subset", "In trials of six to eight accelerated cycles with anthracyclines and a taxane, the rate ratio for any breast cancer recurrence was 0.78 (95% CI 0.71 to 0.87) with two-weekly chemotherapy versus standard intervals."],
  ["p66-di-short-tax", "time-to-recurrence", "a", "subset", "In trials of three to four accelerated cycles with a taxane, the rate ratio for any breast cancer recurrence was 0.84 (95% CI 0.63 to 1.13) with two-weekly chemotherapy versus standard intervals."],
  ["p66-di-short-ac", "time-to-recurrence", "a", "subset", "In trials of three to four accelerated cycles without a taxane, the rate ratio for any breast cancer recurrence was 0.94 (95% CI 0.82 to 1.09) with two-weekly chemotherapy versus standard intervals."],
  ["p66-di-anthra", "time-to-recurrence", "di", "subset", "Without taxane dose intensification, the rate ratio for any breast cancer recurrence was 0.90 (95% CI 0.84 to 0.97) with dose-intense chemotherapy versus standard scheduling."],
  ["p66-rt-dissection-rr", "time-to-recurrence", "rt", "rt", "For node-negative disease after axillary dissection, the rate ratio for any breast cancer recurrence was 1.06 (95% CI 0.76 to 1.48) with chest wall and regional radiotherapy versus no radiotherapy."],
  ["p66-rt-dissection-bc", "breast-cancer-mortality", "rt", "rt", "For node-negative disease after axillary dissection, the rate ratio for breast cancer mortality was 1.18 (95% CI 0.89 to 1.55) with chest wall and regional radiotherapy versus no radiotherapy."],
  ["p66-rt-dissection-os", "overall-survival", "rt", "rt", "For node-negative disease after axillary dissection, the rate ratio for all-cause mortality was 1.23 (95% CI 1.02 to 1.49) with chest wall and regional radiotherapy versus no radiotherapy."],
  ["p66-rt-dissection-lr", "locoregional-recurrence", "rt", "rt", "In node-negative disease after axillary dissection, there was no clear difference in locoregional recurrence with radiotherapy (P > 0.1)."],
  ["p66-rt-dissection-control", "locoregional-recurrence", "untreated", "baseline", "Without radiotherapy, 1.4% had a locoregional recurrence before distant recurrence in node-negative disease after axillary dissection."],
  ["p66-rt-sampling-rr", "time-to-recurrence", "rt", "rt", "For node-negative disease after axillary sampling, the rate ratio for any breast cancer recurrence was 0.61 (95% CI 0.47 to 0.80) with chest wall and regional radiotherapy versus no radiotherapy."],
  ["p66-rt-sampling-bc", "breast-cancer-mortality", "rt", "rt", "For node-negative disease after axillary sampling, the rate ratio for breast cancer mortality was 0.97 (95% CI 0.77 to 1.22) with chest wall and regional radiotherapy versus no radiotherapy."],
  ["p66-rt-sampling-os", "overall-survival", "rt", "rt", "For node-negative disease after axillary sampling, the rate ratio for all-cause mortality was 1.00 (95% CI 0.84 to 1.18) with chest wall and regional radiotherapy versus no radiotherapy."],
  ["p66-rt-sampling-lr", "locoregional-recurrence", "rt", "rt", "In node-negative disease after axillary sampling, radiotherapy reduced locoregional recurrence (P < 0.00001)."],
  ["p66-rt-sampling-control", "locoregional-recurrence", "untreated", "baseline", "Without radiotherapy, 16.3% had a locoregional recurrence before distant recurrence in node-negative disease after axillary sampling."],
  ["p66-rt-pos-sampling", "time-to-recurrence", "rt", "rt", "For node-positive disease after axillary sampling, the rate ratio for any breast cancer recurrence was 0.59 (95% CI 0.53 to 0.66) with chest wall and regional radiotherapy versus no radiotherapy."],
  ["p66-rt-pos-sampling-lr", "locoregional-recurrence", "rt", "rt", "For node-positive disease after axillary sampling, radiotherapy reduced locoregional recurrence (P < 0.00001)."],
  ["p66-rt-pos-sampling-control", "locoregional-recurrence", "untreated", "baseline", "Without radiotherapy, 29% had a locoregional recurrence before distant recurrence in node-positive disease after axillary sampling."],
  ["p66-rt-pos-dissection", "time-to-recurrence", "rt", "rt", "For node-positive disease after axillary dissection, the rate ratio for any breast cancer recurrence was 0.75 (95% CI 0.67 to 0.83) with chest wall and regional radiotherapy versus no radiotherapy."],
  ["p66-rt-pos-dissection-lr", "locoregional-recurrence", "rt", "rt", "For node-positive disease after axillary dissection, radiotherapy reduced locoregional recurrence (P < 0.00001)."],
  ["p66-rt-pos-dissection-control", "locoregional-recurrence", "untreated", "baseline", "Without radiotherapy, 19.4% had a locoregional recurrence before distant recurrence in node-positive disease after axillary dissection."],
  ["p66-rt-operation", "time-to-recurrence", "rt", "dissection", "In node-positive disease the recurrence rate ratio with radiotherapy was lower after sampling than after dissection (P = 0.003 for the difference)."],
  ["p66-rt-pos-bc", "breast-cancer-mortality", "rt", "rt", "After dissection for node-positive disease, the rate ratio for breast cancer mortality was 0.84 (95% CI 0.76 to 0.94) with chest wall and regional radiotherapy versus no radiotherapy."],
  ["p66-rt-pos-os", "overall-survival", "rt", "rt", "After dissection for node-positive disease, the rate ratio for all-cause mortality was 0.89 (95% CI 0.81 to 0.97) with chest wall and regional radiotherapy versus no radiotherapy."],
  ["p66-rt-pos-rr5", "time-to-recurrence", "rt", "rt", "After dissection for node-positive disease, 5-year recurrence risk was 43% with radiotherapy and 52.4% without it."],
  ["p66-rt-pos-rr10", "time-to-recurrence", "rt", "rt", "After dissection for node-positive disease, 10-year recurrence risk was 51.9% with radiotherapy and 62.5% without it."],
  ["p66-rt-pos-bc20", "breast-cancer-mortality", "rt", "rt", "After dissection for node-positive disease, 20-year breast cancer mortality was 58.3% with radiotherapy and 66.4% without it."],
  ["p66-rt-few-rr", "time-to-recurrence", "rt", "rt", "After dissection with one to three positive nodes, the rate ratio for any breast cancer recurrence was 0.68 (95% CI 0.57 to 0.82) with chest wall and regional radiotherapy versus no radiotherapy."],
  ["p66-rt-few-lr", "locoregional-recurrence", "rt", "rt", "With one to three positive nodes after dissection, radiotherapy reduced locoregional recurrence (P < 0.00001)."],
  ["p66-rt-few-10y", "time-to-recurrence", "rt", "rt", "With one to three positive nodes, the 10-year recurrence risk was 34.2% with radiotherapy and 45.7% without it."],
  ["p66-rt-sys-rr", "time-to-recurrence", "rt", "rt", "With systemic therapy planned and one to three positive nodes, the rate ratio for any breast cancer recurrence was 0.67 (95% CI 0.55 to 0.82) with chest wall and regional radiotherapy versus no radiotherapy."],
  ["p66-rt-sys-bc", "breast-cancer-mortality", "rt", "rt", "With systemic therapy planned and one to three positive nodes, the rate ratio for breast cancer mortality was 0.78 (95% CI 0.64 to 0.94) with chest wall and regional radiotherapy versus no radiotherapy."],
  ["p66-rt-one-lr", "locoregional-recurrence", "rt", "one", "With one positive node and systemic therapy, locoregional recurrence before distant recurrence occurred in 2.3% with radiotherapy and 17.8% without it."],
  ["p66-rt-one-rr", "time-to-recurrence", "rt", "one", "With one positive node and systemic therapy, the rate ratio for any breast cancer recurrence was 0.60 (95% CI 0.39 to 0.92) with chest wall and regional radiotherapy versus no radiotherapy."],
  ["p66-rt-node-count", "time-to-recurrence", "rt", "one", "The analysis did not detect a difference in the recurrence reduction between one and two to three positive nodes (P > 0.10)."],
  ["p66-rt-many-lr", "locoregional-recurrence", "rt", "rt", "With four or more positive nodes after dissection, radiotherapy reduced locoregional recurrence (P < 0.00001)."],
  ["p66-rt-many-rr", "time-to-recurrence", "rt", "rt", "With four or more positive nodes after dissection, the rate ratio for any breast cancer recurrence was 0.79 (95% CI 0.69 to 0.90) with chest wall and regional radiotherapy versus no radiotherapy."],
  ["p66-rt-many-bc", "breast-cancer-mortality", "rt", "rt", "With four or more positive nodes after dissection, the rate ratio for breast cancer mortality was 0.87 (95% CI 0.77 to 0.99) with chest wall and regional radiotherapy versus no radiotherapy."],
  ["p66-rt-regional-lr", "locoregional-recurrence", "regional", "regional", "In node-positive disease, locoregional recurrence before distant recurrence occurred in 6.8% with nodal irradiation alone and 20.9% without radiotherapy."],
  ["p66-rt-regional-rr", "time-to-recurrence", "regional", "regional", "For node-positive disease, the rate ratio for any breast cancer recurrence was 0.88 (95% CI 0.73 to 1.06) with regional nodal irradiation alone versus no radiotherapy."],
  ["p66-rt-regional-bc", "breast-cancer-mortality", "regional", "regional", "For node-positive disease, the rate ratio for breast cancer mortality was 1.00 (95% CI 0.82 to 1.20) with regional nodal irradiation alone versus no radiotherapy."],
  ["p66-cbc-withdrawal", "treatment-received", "trial", "cbcStart", "Of 610 women randomly assigned, 25 withdrew consent before starting chemotherapy."],
  ["p66-cbc-violations", "treatment-received", "trial", "protocol", "There were major protocol violations in 21 of the 585 patients who started treatment."],
  ["p66-cbc-dfs-events", "disease-free-survival", "cbc", "cbcFollow", "Disease-free survival events were recorded in 13.8% with capecitabine and 19.8% with control treatment."],
  ["p66-cbc-rfs", "recurrence-free-survival", "cbc", "cbc", "After primary surgery, the hazard ratio for recurrence-free survival was 0.59 (95% CI 0.38 to 0.93) with the capecitabine regimen versus the control regimen."],
  ["p66-cbc-os", "overall-survival", "cbc", "cbc", "The overall survival comparison was inconclusive for capecitabine versus control (hazard ratio 0.67, 95% CI 0.37 to 1.22)."],
  ["p66-cbc-rfs-5y", "recurrence-free-survival", "cbc", "cbc", "At 5 years, recurrence-free survival was 89.5% with capecitabine and 83.1% with control chemotherapy."],
  ["p66-cbc-ddfs-5y", "distant-disease-free-survival", "cbc", "cbc", "At 5 years, distant disease-free survival was 89.8% with capecitabine and 84.2% with control chemotherapy."],
  ["p66-cbc-interaction", "disease-free-survival", "cbc", "cbcSub", "The authors reported no statistically significant subgroup interactions for disease-free survival, including by nodal status."],
  ["p66-cbc-node", "disease-free-survival", "cbc", "cbcSub", "For node-positive disease, the hazard ratio for disease-free survival was 0.51 (95% CI 0.29 to 0.90) with the capecitabine regimen versus the control regimen."],
  ["p66-cbc-fever", "adverse-event", "cbc", "cbcTox", "Grade 3 or higher febrile neutropenia occurred in 16.8% with capecitabine and 16.0% with control chemotherapy."],
  ["p66-cbc-stomatitis", "adverse-event", "cbc", "cbcTox", "Grade 3 or higher stomatitis occurred in 5.1% with capecitabine and 1.0% with control chemotherapy."],
  ["p66-cbc-reductions", "treatment-received", "cbc", "cbcTox", "Docetaxel or epirubicin doses were reduced for 19 patients in the capecitabine group and 20 in the control group."],
  ["p66-cbc-completed", "treatment-received", "cbc", "cbcTox", "All six cycles were completed by 84.9% in the capecitabine group and 86.1% in the control group."],
  ["p66-cbc-initial", "treatment-discontinuation", "cbc", "cbcTox", "During the docetaxel phase, 9.4% in the capecitabine group and 8.3% in the control group did not complete treatment."],
  ["p66-cbc-later", "treatment-discontinuation", "cbc", "cbcTox", "During the epirubicin and cyclophosphamide phase, 14.5% in the capecitabine group and 12.5% in the control group did not complete treatment."],
  ["p66-cbc-hfs", "adverse-event", "cape", "cbcTox", "Hand-foot syndrome of any grade was reported in 52.5% of patients receiving capecitabine."],
  ["p66-cbc-reduced", "treatment-received", "cape", "cbcDose", "The authors reported capecitabine dose reductions in 113 patients (39.1%). The percentage does not reconcile with the full arm size."],
  ["p66-cbc-cycle-1", "treatment-received", "cape", "cbcDose", "In cycle 1, the reported capecitabine dose reduction rate was 22.5%."],
  ["p66-cbc-cycle-2", "treatment-received", "cape", "cbcDose", "In cycle 2, the reported capecitabine dose reduction rate was 24.7%."],
  ["p66-cbc-cycle-3", "treatment-received", "cape", "cbcDose", "In cycle 3, the reported capecitabine dose reduction rate was 27.3%."],
  ["p66-cbc-cycle-4", "treatment-received", "cape", "cbcDose", "In cycle 4, the reported capecitabine dose reduction rate was 28.8%."],
  ["p66-cbc-cycle-5", "treatment-received", "cape", "cbcDose", "In cycle 5, the reported capecitabine dose reduction rate was 31.5%."],
  ["p66-cbc-cycle-6", "treatment-received", "cape", "cbcDose", "In cycle 6, the reported capecitabine dose reduction rate was 33.3%."],
];

const results = new Map(["22152853", "24656685", "30739743", "32275467"]
  .flatMap(pmid => paperResults[pmid]).flatMap(r => "id" in r && r.id ? [[r.id, r] as const] : []));

// The early breast chemotherapy evidence belongs with the perioperative
// comparisons. Its population is broader than the TNBC decision model.
const owner = (id: string) => id.startsWith("p66-rt-") ? "breast-axilla-nodal-rt" : "tnbc-residual";

export function appendPool66(name: string, slice: SliceAddition) {
  if (name !== "breast-axilla-nodal-rt" && name !== "tnbc-residual") return;
  slice.cohorts.push(...cohorts.filter(c => owner(c.id) === name));
  for (const [result, endpoint, key, reason, statement] of rows) {
    if (owner(result) !== name) continue;
    const r = results.get(result);
    if (!r || !("cohort" in r) || !r.cohort) throw new Error("Missing Pool 66 cohort for " + result);
    const situation = population(r.cohort);
    const { comparatorKind, ...arms }: Treatment = treatment[key];
    const single = comparatorKind === "none";
    const safety = r.endpointType === "safety";
    const rate = r.kind === "reported-percentage" || r.kind === "observed-proportion" || r.kind === "landmark-rate";
    const limit = limits[reason];
    const applicability: Record<string, string> = {};
    if (r.subgroup && !r.subgroup.prespecified) applicability.subgroup = limit;
    if (r.analysis === "exploratory") applicability.analysis = limit;
    if (!safety && r.kind === "relative-effect" && r.confidenceInterval && r.confidenceInterval.lower < 1 && r.confidenceInterval.upper > 1) {
      applicability.imprecise = "The confidence interval includes both a decrease and an increase in the event rate.";
    }
    slice.bindings.push({ result, endpoint, population: situation, comparatorKind, ...arms });
    slice.claims.push({
      id: result, statement, situation, ...arms, outcome: { endpoint, timeOrigin: r.timeOrigin },
      kind: safety ? "safety" : rate ? "rate" : "effect",
      evidence: [{
        result, direction: "supports", applicability,
        inference: single ? "single-arm" : r.subgroup ? "randomized-subgroup" : "randomized-comparison",
      }],
    });
    slice.defeaters.push({
      id: result + (single ? "-no-control" : "-limit"), target: { claim: result }, basis: { result },
      kind: "undercutting", status: single ? "open" : "residual",
      statement: single ? "This estimate has no control group. " + limit : limit,
    });
  }
}
