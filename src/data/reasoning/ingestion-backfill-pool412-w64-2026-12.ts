import batch from "../paper-results-fulltext-pool412-w64-2026-12.json";
import { definePool, type PoolDesign, type PoolReading } from "./ingestion-pool";
import { later } from "./metastatic-colorectal/situations";

// SHA-256 of the cached PMC JATS XMLs before parsing.
// PMC6781620  be177b5f3e17269c9cf2e6b22022335fb3d5ecfee74ea58853192ee98fb73822
// PMC6434839  89bd8b6b88c11d817dadf364fd34f8ac13b648bb458dbb0118b735423e68f115

// Kumasi Cancer Registry 2015 incidence and basis-of-diagnosis statistics (PMID 30909876, Amoako et al.,
// BMC Cancer 2019) are descriptive population-based registry data with no treatment comparison and stay
// unbound on the paper. Clinical cohort efficacy and safety outcomes from the MyPathway HER2-amplified
// metastatic colorectal cancer cohort (PMID 30857956, Meric-Bernstam et al., Lancet Oncology 2019) bind
// to metastatic-colorectal; biomarker assay concordance, copy-number distributions, treatment duration,
// clinical benefit rate, and responder-only duration of response remain unbound on the paper.

const slice = "metastatic-colorectal";
const trial = "mypathway";

const mpAll: PoolDesign["population"] = {
  ...later,
  crcChemoRefractory: ["yes"],
  her2Status: ["amplified"],
  priorHer2Targeted: ["none"],
};

const mpKrasWt: PoolDesign["population"] = { ...mpAll, rasStatus: ["wild-type"] };
const mpKrasMut: PoolDesign["population"] = { ...mpAll, rasStatus: ["kras-g12c", "other-mutant"] };
const mpMss: PoolDesign["population"] = { ...mpAll, mismatchRepair: ["proficient"] };
const mpLeft: PoolDesign["population"] = { ...mpAll, primarySide: ["left"] };
const mpRight: PoolDesign["population"] = { ...mpAll, primarySide: ["right"] };

const singleArm = (population: PoolDesign["population"], regimen: string): PoolDesign => ({
  slice,
  population,
  intervention: ["pertuzumab", "trastuzumab"],
  comparator: [],
  comparatorKind: "none",
  regimen,
});

const designs = {
  all: singleArm(mpAll, "Pertuzumab 840 mg loading then 420 mg IV q3w plus trastuzumab 8 mg/kg loading then 6 mg/kg IV q3w"),
  krasWt: singleArm(mpKrasWt, "Pertuzumab plus trastuzumab in KRAS wild-type HER2-amplified mCRC"),
  krasMut: singleArm(mpKrasMut, "Pertuzumab plus trastuzumab in KRAS-mutated HER2-amplified mCRC"),
  pik3caWt: singleArm(mpAll, "Pertuzumab plus trastuzumab in PIK3CA wild-type HER2-amplified mCRC"),
  pik3caMut: singleArm(mpAll, "Pertuzumab plus trastuzumab in PIK3CA-mutated HER2-amplified mCRC"),
  tripleWt: singleArm(mpKrasWt, "Pertuzumab plus trastuzumab in KRAS, PIK3CA, and BRAF wild-type HER2-amplified mCRC"),
  mss: singleArm(mpMss, "Pertuzumab plus trastuzumab in MSI-low or microsatellite-stable HER2-amplified mCRC"),
  krasWtEgfr: singleArm(mpKrasWt, "Pertuzumab plus trastuzumab in KRAS wild-type HER2-amplified mCRC with prior anti-EGFR therapy"),
  krasWtNoEgfr: singleArm(mpKrasWt, "Pertuzumab plus trastuzumab in KRAS wild-type HER2-amplified mCRC without prior anti-EGFR therapy"),
  krasWtF1: singleArm(mpKrasWt, "Pertuzumab plus trastuzumab in KRAS wild-type HER2-amplified mCRC identified by FoundationOne NGS"),
  left: singleArm(mpLeft, "Pertuzumab plus trastuzumab in left-sided colon HER2-amplified mCRC"),
  right: singleArm(mpRight, "Pertuzumab plus trastuzumab in right-sided colon HER2-amplified mCRC"),
  rectum: singleArm(mpLeft, "Pertuzumab plus trastuzumab in rectal HER2-amplified mCRC"),
  priorLt4: singleArm(mpAll, "Pertuzumab plus trastuzumab in HER2-amplified mCRC after fewer than four prior regimens"),
  priorGe4: singleArm(mpAll, "Pertuzumab plus trastuzumab in HER2-amplified mCRC after four or more prior regimens"),
  noOverexpr: singleArm(mpAll, "Pertuzumab plus trastuzumab in HER2-amplified mCRC without IHC overexpression"),
  her2Mut: singleArm(mpAll, "Pertuzumab plus trastuzumab in HER2-amplified mCRC with co-occurring HER2 mutation"),
} satisfies Record<string, PoolDesign>;

const limits = {
  primaryOrr:
    "MyPathway was an open-label basket cohort with investigator-reported tumour responses and no protocol requirement for confirmatory scans. Tumour response is a surrogate endpoint and cannot establish a survival gain without a concurrent comparator.",
  stage1:
    "This interim Simon stage one count evaluated early futility for cohort expansion and is nested within the later expanded cohort analysis.",
  stage2:
    "This Simon stage two primary efficacy count evaluated the prespecified threshold against historical activity and is nested within the expanded cohort.",
  pfs:
    "Progression-free survival was a secondary endpoint in an open-label single-arm cohort with investigator assessment and limited follow-up.",
  os:
    "Overall survival remained immature at the data cutoff, with the upper confidence limit not estimable, and cannot measure a survival gain without a control arm.",
  krasWt:
    "Exploratory biomarker subgroup analysis without adjustment for multiple testing, based on local archival tissue KRAS testing supplemented by central sequencing where available.",
  krasMut:
    "Small exploratory biomarker subgroup with wide confidence intervals and no concurrent comparator.",
  pik3caWt:
    "Exploratory biomarker subgroup overlapping with the KRAS wild-type cohort and reported without adjustment for multiple testing.",
  pik3caMut:
    "Very small exploratory biomarker subgroup, including patients with concurrent KRAS mutations, leaving wide confidence intervals.",
  tripleWt:
    "Exploratory biomarker subgroup restricted to patients tested across all three genes without multiplicity control or a concurrent comparator.",
  mss:
    "Exploratory subgroup restricted to patients with available microsatellite instability testing.",
  priorEgfr:
    "Exploratory subgroup within KRAS wild-type disease stratified by prior anti-EGFR exposure; small group sizes leave wide confidence intervals.",
  f1:
    "Post-hoc sensitivity subgroup restricted to KRAS wild-type patients whose HER2 amplification was identified by a single sequencing assay.",
  sided:
    "Exploratory tumour-location subgroup confounded by differing KRAS mutation prevalence across primary sites; left-sided colon and rectal tumours were analysed separately.",
  priorLines:
    "Exploratory subgroup split by prior systemic regimen count without adjustment for multiple testing.",
  smallBio:
    "Very small exploratory biomarker subgroup with no concurrent comparator, leaving wide uncertainty.",
  safety:
    "Single-arm safety population of heavily pretreated patients with no randomised comparator.",
};

const readings: PoolReading<keyof typeof designs, keyof typeof limits>[] = [
  // Primary & overall cohort outcomes (n = 57)
  ["orr", "all", "objective-response", "primaryOrr",
    "In MyPathway, pertuzumab plus trastuzumab achieved an investigator-reported objective response in 18 of 57 patients with HER2-amplified metastatic colorectal cancer (32%, 95% confidence interval 20 to 45)."],
  ["cr", "all", "complete-response", "primaryOrr",
    "In MyPathway, 1 of 57 patients with HER2-amplified metastatic colorectal cancer achieved a complete response with pertuzumab plus trastuzumab."],
  ["stage1-orr", "all", "objective-response", "stage1",
    "At the Simon stage one interim analysis of MyPathway, 3 of 13 patients with HER2-amplified metastatic colorectal cancer had a partial response."],
  ["stage2-orr", "all", "objective-response", "stage2",
    "At the Simon stage two primary efficacy evaluation of MyPathway, 13 of 34 patients with HER2-amplified metastatic colorectal cancer had a partial response."],
  ["pfs", "all", "progression-free-survival", "pfs",
    "In MyPathway, estimated median progression-free survival with pertuzumab plus trastuzumab was 2.9 months (95% confidence interval 1.4 to 5.3; 50 events in 57 patients)."],
  ["os", "all", "overall-survival", "os",
    "In MyPathway, estimated median overall survival with pertuzumab plus trastuzumab was 11.5 months (95% confidence interval 7.7 to not estimable; 25 deaths in 57 patients)."],

  // KRAS subgroups
  ["kras-wt-orr", "krasWt", "objective-response", "krasWt",
    "In the KRAS wild-type subgroup of MyPathway, 17 of 43 patients responded to pertuzumab plus trastuzumab (40%, 95% confidence interval 25 to 56)."],
  ["kras-wt-pfs", "krasWt", "progression-free-survival", "krasWt",
    "In the KRAS wild-type subgroup of MyPathway, median progression-free survival with pertuzumab plus trastuzumab was 5.3 months (95% confidence interval 2.7 to 6.1)."],
  ["kras-wt-os", "krasWt", "overall-survival", "krasWt",
    "In the KRAS wild-type subgroup of MyPathway, median overall survival with pertuzumab plus trastuzumab was 14.0 months (95% confidence interval 8.0 to not estimable)."],

  ["kras-mut-orr", "krasMut", "objective-response", "krasMut",
    "In the KRAS-mutated subgroup of MyPathway, 1 of 13 patients responded to pertuzumab plus trastuzumab (8%, 95% confidence interval 0.2 to 36)."],
  ["kras-mut-pfs", "krasMut", "progression-free-survival", "krasMut",
    "In the KRAS-mutated subgroup of MyPathway, median progression-free survival with pertuzumab plus trastuzumab was 1.4 months (95% confidence interval 1.2 to 2.8)."],
  ["kras-mut-os", "krasMut", "overall-survival", "krasMut",
    "In the KRAS-mutated subgroup of MyPathway, median overall survival with pertuzumab plus trastuzumab was 8.5 months (95% confidence interval 3.9 to not estimable)."],

  // PIK3CA & triple wild-type subgroups
  ["pik3ca-wt-orr", "pik3caWt", "objective-response", "pik3caWt",
    "In the PIK3CA wild-type subgroup of MyPathway, 17 of 40 patients responded to pertuzumab plus trastuzumab (43%, 95% confidence interval 27 to 59)."],
  ["pik3ca-wt-pfs", "pik3caWt", "progression-free-survival", "pik3caWt",
    "In the PIK3CA wild-type subgroup of MyPathway, median progression-free survival with pertuzumab plus trastuzumab was 5.3 months (95% confidence interval 2.8 to 6.1)."],
  ["pik3ca-wt-os", "pik3caWt", "overall-survival", "pik3caWt",
    "In the PIK3CA wild-type subgroup of MyPathway, median overall survival with pertuzumab plus trastuzumab was 14.0 months (95% confidence interval 8.5 to not estimable)."],

  ["pik3ca-mut-orr", "pik3caMut", "objective-response", "pik3caMut",
    "In the PIK3CA-mutated subgroup of MyPathway, 1 of 8 patients responded to pertuzumab plus trastuzumab (13%, 95% confidence interval 0.3 to 53)."],
  ["pik3ca-mut-pfs", "pik3caMut", "progression-free-survival", "pik3caMut",
    "In the PIK3CA-mutated subgroup of MyPathway, median progression-free survival with pertuzumab plus trastuzumab was 1.4 months (95% confidence interval 1.1 to 5.7)."],
  ["pik3ca-mut-os", "pik3caMut", "overall-survival", "pik3caMut",
    "In the PIK3CA-mutated subgroup of MyPathway, median overall survival with pertuzumab plus trastuzumab was 7.3 months (95% confidence interval 1.2 to 12.6)."],

  ["triple-wt-orr", "tripleWt", "objective-response", "tripleWt",
    "Among 33 patients in MyPathway with no KRAS, PIK3CA, or BRAF mutations, 16 responded to pertuzumab plus trastuzumab (48%)."],

  // MSI-low/stable subgroup
  ["msi-mss-orr", "mss", "objective-response", "mss",
    "Among 28 patients in MyPathway with known MSI-low or microsatellite-stable tumours, 7 responded to pertuzumab plus trastuzumab (25%, 95% confidence interval 11 to 45)."],
  ["msi-mss-pfs", "mss", "progression-free-survival", "mss",
    "Among 28 patients in MyPathway with MSI-low or microsatellite-stable tumours, median progression-free survival was 2.7 months (95% confidence interval 1.4 to 4.3)."],
  ["msi-mss-os", "mss", "overall-survival", "mss",
    "Among 28 patients in MyPathway with MSI-low or microsatellite-stable tumours, median overall survival was 7.7 months (95% confidence interval 4.5 to not estimable)."],

  // Prior anti-EGFR in KRAS wild-type
  ["kras-wt-prior-egfr-orr", "krasWtEgfr", "objective-response", "priorEgfr",
    "Among 31 KRAS wild-type patients in MyPathway with prior anti-EGFR therapy, 11 responded to pertuzumab plus trastuzumab (36%, 95% confidence interval 19 to 55)."],
  ["kras-wt-prior-egfr-pfs", "krasWtEgfr", "progression-free-survival", "priorEgfr",
    "Among 31 KRAS wild-type patients in MyPathway with prior anti-EGFR therapy, median progression-free survival was 4.1 months (95% confidence interval 1.6 to 8.2)."],
  ["kras-wt-prior-egfr-os", "krasWtEgfr", "overall-survival", "priorEgfr",
    "Among 31 KRAS wild-type patients in MyPathway with prior anti-EGFR therapy, median overall survival was 11.5 months (95% confidence interval 7.2 to 22.1)."],

  ["kras-wt-no-egfr-orr", "krasWtNoEgfr", "objective-response", "priorEgfr",
    "Among 12 KRAS wild-type patients in MyPathway with no prior anti-EGFR therapy, 6 responded to pertuzumab plus trastuzumab (50%, 95% confidence interval 21 to 79)."],
  ["kras-wt-no-egfr-pfs", "krasWtNoEgfr", "progression-free-survival", "priorEgfr",
    "Among 12 KRAS wild-type patients in MyPathway with no prior anti-EGFR therapy, median progression-free survival was 5.6 months (95% confidence interval 1.3 to 14.7)."],
  ["kras-wt-no-egfr-os", "krasWtNoEgfr", "overall-survival", "priorEgfr",
    "Among 12 KRAS wild-type patients in MyPathway with no prior anti-EGFR therapy, median overall survival was not estimable (95% confidence interval 3.2 to not estimable)."],

  ["kras-wt-f1-orr", "krasWtF1", "objective-response", "f1",
    "Among 30 KRAS wild-type patients in MyPathway whose HER2 amplification was identified by FoundationOne next-generation sequencing, 13 responded to pertuzumab plus trastuzumab (43%)."],

  // Tumour location subgroups
  ["left-colon-orr", "left", "objective-response", "sided",
    "Among 23 patients in MyPathway with left-sided colon primaries, 8 responded to pertuzumab plus trastuzumab (35%, 95% confidence interval 16 to 57)."],
  ["left-colon-pfs", "left", "progression-free-survival", "sided",
    "Among 23 patients in MyPathway with left-sided colon primaries, median progression-free survival was 4.1 months (95% confidence interval 1.4 to 9.8)."],
  ["left-colon-os", "left", "overall-survival", "sided",
    "Among 23 patients in MyPathway with left-sided colon primaries, median overall survival was 22.1 months (95% confidence interval 11.5 to 22.1)."],

  ["right-colon-orr", "right", "objective-response", "sided",
    "Among 12 patients in MyPathway with right-sided colon primaries, 1 responded to pertuzumab plus trastuzumab (8%, 95% confidence interval 0.2 to 39)."],
  ["right-colon-pfs", "right", "progression-free-survival", "sided",
    "Among 12 patients in MyPathway with right-sided colon primaries, median progression-free survival was 1.4 months (95% confidence interval 1.2 to 3.9)."],
  ["right-colon-os", "right", "overall-survival", "sided",
    "Among 12 patients in MyPathway with right-sided colon primaries, median overall survival was 5.7 months (95% confidence interval 1.3 to 14.0)."],

  ["rectum-orr", "rectum", "objective-response", "sided",
    "Among 20 patients in MyPathway with rectal primaries, 8 responded to pertuzumab plus trastuzumab (40%, 95% confidence interval 19 to 64)."],
  ["rectum-pfs", "rectum", "progression-free-survival", "sided",
    "Among 20 patients in MyPathway with rectal primaries, median progression-free survival was 2.8 months (95% confidence interval 1.4 to 5.6)."],
  ["rectum-os", "rectum", "overall-survival", "sided",
    "Among 20 patients in MyPathway with rectal primaries, median overall survival was 10.3 months (95% confidence interval 5.6 to not estimable)."],

  // Prior regimens subgroups
  ["prior-lt4-orr", "priorLt4", "objective-response", "priorLines",
    "Among 25 patients in MyPathway with fewer than 4 prior regimens, 8 responded to pertuzumab plus trastuzumab (32%, 95% confidence interval 15 to 54)."],
  ["prior-lt4-pfs", "priorLt4", "progression-free-survival", "priorLines",
    "Among 25 patients in MyPathway with fewer than 4 prior regimens, median progression-free survival was 2.8 months (95% confidence interval 1.4 to 5.6)."],
  ["prior-lt4-os", "priorLt4", "overall-survival", "priorLines",
    "Among 25 patients in MyPathway with fewer than 4 prior regimens, median overall survival was not estimable (95% confidence interval 5.7 to not estimable)."],

  ["prior-ge4-orr", "priorGe4", "objective-response", "priorLines",
    "Among 32 patients in MyPathway with 4 or more prior regimens, 10 responded to pertuzumab plus trastuzumab (31%, 95% confidence interval 16 to 50)."],
  ["prior-ge4-pfs", "priorGe4", "progression-free-survival", "priorLines",
    "Among 32 patients in MyPathway with 4 or more prior regimens, median progression-free survival was 3.0 months (95% confidence interval 1.4 to 5.7)."],
  ["prior-ge4-os", "priorGe4", "overall-survival", "priorLines",
    "Among 32 patients in MyPathway with 4 or more prior regimens, median overall survival was 10.3 months (95% confidence interval 7.2 to 14.0)."],

  // Small HER2 biology subgroups
  ["no-overexpr-orr", "noOverexpr", "objective-response", "smallBio",
    "In MyPathway, 0 of 8 patients with HER2 gene amplification without immunohistochemistry overexpression responded to pertuzumab plus trastuzumab."],
  ["her2-mut-orr", "her2Mut", "objective-response", "smallBio",
    "In MyPathway, 1 of 3 patients with a co-occurring HER2 mutation had a partial response to pertuzumab plus trastuzumab."],

  // Safety outcomes (n = 57)
  ["ae-any", "all", "adverse-event", "safety",
    "In MyPathway, 53 of 57 patients (93%) experienced at least one treatment-emergent adverse event with pertuzumab plus trastuzumab."],
  ["ae-g34", "all", "adverse-event", "safety",
    "In MyPathway, grade 3 or 4 treatment-emergent adverse events occurred in 21 of 57 patients (37%) receiving pertuzumab plus trastuzumab."],
  ["ae-sae", "all", "adverse-event", "safety",
    "In MyPathway, serious treatment-emergent adverse events occurred in 10 of 57 patients (18%) receiving pertuzumab plus trastuzumab."],
  ["ae-srae", "all", "adverse-event", "safety",
    "In MyPathway, 2 of 57 patients had serious drug-related adverse events (one infusion-related reaction and one chills)."],
  ["ae-dose-red", "all", "adverse-event", "safety",
    "In MyPathway, 3 of 57 patients (5%) had a dose reduction due to adverse events."],
  ["ae-discont", "all", "treatment-discontinuation", "safety",
    "In MyPathway, 1 of 57 patients (2%) discontinued pertuzumab plus trastuzumab due to an adverse event (increased bilirubin)."],
  ["ae-fatal", "all", "adverse-event", "safety",
    "In MyPathway, 0 of 57 patients had a fatal treatment-emergent adverse event."],
  ["ae-diarrhoea-all", "all", "adverse-event", "safety",
    "In MyPathway, diarrhoea of any grade occurred in 19 of 57 patients (33%) receiving pertuzumab plus trastuzumab."],
  ["ae-hypokalaemia-g34", "all", "adverse-event", "safety",
    "In MyPathway, grade 3 or 4 hypokalaemia occurred in 3 of 57 patients (5%) receiving pertuzumab plus trastuzumab."],
  ["ae-abdpain-g34", "all", "adverse-event", "safety",
    "In MyPathway, grade 3 or 4 abdominal pain occurred in 3 of 57 patients (5%) receiving pertuzumab plus trastuzumab."],
  ["ae-lvd-g4", "all", "adverse-event", "safety",
    "In MyPathway, grade 4 left ventricular dysfunction occurred in 1 of 57 patients (2%) receiving pertuzumab plus trastuzumab."],
];

export const pool412 = definePool({
  pool: 412,
  prefix: "30857956-",
  results: batch,
  additions: {
    [slice]: {
      claims: [],
      bindings: [],
      defeaters: [],
      cohorts: [
        { id: "p412-mp-all", n: 57, trial, description: "MyPathway HER2-amplified treatment-refractory metastatic colorectal cancer cohort treated with pertuzumab plus trastuzumab up to August 1, 2017." },
        { id: "p412-mp-stage1", n: 13, trial, containedIn: "p412-mp-all", description: "MyPathway HER2-amplified mCRC Simon stage 1 interim cohort." },
        { id: "p412-mp-stage2", n: 34, trial, containedIn: "p412-mp-all", description: "MyPathway HER2-amplified mCRC Simon stage 2 primary efficacy cohort." },
        { id: "p412-mp-responders", n: 18, trial, containedIn: "p412-mp-all", description: "MyPathway HER2-amplified mCRC patients achieving an objective response." },
        { id: "p412-mp-kras-tested", n: 56, trial, containedIn: "p412-mp-all", description: "MyPathway HER2-amplified mCRC patients with known KRAS status." },
        { id: "p412-mp-kras-wt", n: 43, trial, containedIn: "p412-mp-kras-tested", description: "MyPathway HER2-amplified mCRC KRAS wild-type subgroup." },
        { id: "p412-mp-kras-mut", n: 13, trial, containedIn: "p412-mp-kras-tested", description: "MyPathway HER2-amplified mCRC KRAS-mutated subgroup." },
        { id: "p412-mp-kras-wt-egfr", n: 31, trial, containedIn: "p412-mp-kras-wt", description: "MyPathway KRAS wild-type subgroup with prior anti-EGFR therapy." },
        { id: "p412-mp-kras-wt-no-egfr", n: 12, trial, containedIn: "p412-mp-kras-wt", description: "MyPathway KRAS wild-type subgroup without prior anti-EGFR therapy." },
        { id: "p412-mp-kras-wt-f1", n: 30, trial, containedIn: "p412-mp-kras-wt", description: "MyPathway KRAS wild-type subgroup with HER2 amplification determined by FoundationOne NGS." },
        { id: "p412-mp-pik3ca-tested", n: 48, trial, containedIn: "p412-mp-all", description: "MyPathway HER2-amplified mCRC patients with known PIK3CA status." },
        { id: "p412-mp-pik3ca-wt", n: 40, trial, containedIn: "p412-mp-pik3ca-tested", description: "MyPathway HER2-amplified mCRC PIK3CA wild-type subgroup." },
        { id: "p412-mp-pik3ca-mut", n: 8, trial, containedIn: "p412-mp-pik3ca-tested", description: "MyPathway HER2-amplified mCRC PIK3CA-mutated subgroup." },
        { id: "p412-mp-triple-wt", n: 33, trial, containedIn: "p412-mp-pik3ca-tested", description: "MyPathway HER2-amplified mCRC subgroup with no KRAS, PIK3CA, or BRAF mutations." },
        { id: "p412-mp-msi-tested", n: 28, trial, containedIn: "p412-mp-all", description: "MyPathway HER2-amplified mCRC patients with known MSI status (all 28 MSI-low or microsatellite-stable)." },
        { id: "p412-mp-loc-known", n: 56, trial, containedIn: "p412-mp-all", description: "MyPathway HER2-amplified mCRC patients with known primary tumour location." },
        { id: "p412-mp-left", n: 23, trial, containedIn: "p412-mp-loc-known", description: "MyPathway HER2-amplified mCRC left-sided colon primary subgroup." },
        { id: "p412-mp-right", n: 12, trial, containedIn: "p412-mp-loc-known", description: "MyPathway HER2-amplified mCRC right-sided colon primary subgroup." },
        { id: "p412-mp-rectum", n: 20, trial, containedIn: "p412-mp-loc-known", description: "MyPathway HER2-amplified mCRC rectal primary subgroup." },
        { id: "p412-mp-prior-lt4", n: 25, trial, containedIn: "p412-mp-all", description: "MyPathway HER2-amplified mCRC subgroup with fewer than four prior systemic regimens." },
        { id: "p412-mp-prior-ge4", n: 32, trial, containedIn: "p412-mp-all", description: "MyPathway HER2-amplified mCRC subgroup with four or more prior systemic regimens." },
        { id: "p412-mp-no-overexpr", n: 8, trial, containedIn: "p412-mp-all", description: "MyPathway HER2-amplified mCRC patients without HER2 overexpression by IHC." },
        { id: "p412-mp-her2-mut", n: 3, trial, containedIn: "p412-mp-all", description: "MyPathway HER2-amplified mCRC patients with co-occurring HER2 mutations." },
        { id: "p412-mp-both-assays", n: 32, trial, containedIn: "p412-mp-all", description: "MyPathway HER2-amplified mCRC patients tested by both NGS and FISH/CISH." },
        { id: "p412-mp-ihc-tested", n: 35, trial, containedIn: "p412-mp-all", description: "MyPathway HER2-amplified mCRC patients tested for HER2 overexpression by IHC." },
      ],
    },
  },
  designs,
  limits,
  readings,
  rules: {
    kind: r => r.endpointType === "safety" ? "safety" : "rate",
    inference: r => r.endpointType === "safety" ? "rate-description" : "single-arm",
    uncontrolled: {
      when: () => true,
      note: "MyPathway was a single-arm basket cohort with no concurrent control group. ",
    },
  },
});
