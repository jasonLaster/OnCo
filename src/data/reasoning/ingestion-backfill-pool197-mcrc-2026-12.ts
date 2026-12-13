import batch from "../paper-results-fulltext-pool197-mcrc-2026-12.json";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { DEFAULT_RULES, definePool, type PoolDesign, type PoolReading } from "./ingestion-pool";
import { first, left, paradigm, right } from "./metastatic-colorectal/situations";

// SHA-256 of the cached JATS before parsing.
// PMC4201568 e03e3528505892714263a3521c35091624dee2cfa09ef13a41bfa581e3c80016
// PMC7505121 9ce8e2948c84028dfd433ace5cdf333935f343feb1152a7638ad3bb910d45631
const slice = "metastatic-colorectal";
const additions: Record<string, SliceAddition> = {
  [slice]: { bindings: [], claims: [], defeaters: [], cohorts: [
    // Tables 3 and 4. Each partition by repair status cuts across both BRAF groups.
    { id: "p197-trials", n: 6155, description: "Randomised in CAIRO, CAIRO2, COIN and FOCUS." },
    { id: "p197-markers", n: 3063, containedIn: "p197-trials", description: "Both markers assessed in primary tumour tissue." },
    { id: "p197-mmr-mut", n: 250, containedIn: "p197-markers", description: "BRAF V600E, compared by repair status." },
    { id: "p197-mmr-wt", n: 2813, containedIn: "p197-markers", description: "Wild-type BRAF, compared by repair status." },
    { id: "p197-braf-def", n: 153, containedIn: "p197-markers", overlapsWith: ["p197-mmr-mut", "p197-mmr-wt"], description: "Deficient mismatch repair, compared by BRAF status." },
    { id: "p197-braf-prof", n: 2910, containedIn: "p197-markers", overlapsWith: ["p197-mmr-mut", "p197-mmr-wt"], description: "Proficient mismatch repair, compared by BRAF status." },

    // Separate trial roots despite the shared trial record. Both contribute to the existing six-trial analysis.
    // Table 2 includes unclassified sites in the overall columns. Table 1 partitions the known sites by arm.
    { id: "p197-crystal-all", trial: "crystal-fire3", overlapsWith: ["mcrc-pooled"], n: 367, description: "CRYSTAL, RAS wild type, including three patients with unknown primary side." },
    { id: "p197-crystal-known", n: 364, containedIn: "p197-crystal-all", description: "CRYSTAL, known primary side." },
    { id: "p197-crystal-left", n: 280, containedIn: "p197-crystal-known", description: "CRYSTAL, left-sided primary." },
    { id: "p197-crystal-right", n: 84, containedIn: "p197-crystal-known", description: "CRYSTAL, right-sided primary." },
    { id: "p197-crystal-cet", n: 175, containedIn: "p197-crystal-known", overlapsWith: ["p197-crystal-left", "p197-crystal-right"], description: "CRYSTAL, FOLFIRI plus cetuximab with known side." },
    { id: "p197-crystal-control", n: 189, containedIn: "p197-crystal-known", overlapsWith: ["p197-crystal-left", "p197-crystal-right"], description: "CRYSTAL, FOLFIRI alone with known side." },
    { id: "p197-fire-all", trial: "crystal-fire3", overlapsWith: ["mcrc-pooled"], n: 400, description: "FIRE-3, RAS wild type, including six patients with unknown primary side." },
    { id: "p197-fire-known", n: 394, containedIn: "p197-fire-all", description: "FIRE-3, known primary side." },
    { id: "p197-fire-left", n: 306, containedIn: "p197-fire-known", description: "FIRE-3, left-sided primary." },
    { id: "p197-fire-right", n: 88, containedIn: "p197-fire-known", description: "FIRE-3, right-sided primary." },
    { id: "p197-fire-cet", n: 195, containedIn: "p197-fire-known", overlapsWith: ["p197-fire-left", "p197-fire-right"], description: "FIRE-3, FOLFIRI plus cetuximab with known side." },
    { id: "p197-fire-control", n: 199, containedIn: "p197-fire-known", overlapsWith: ["p197-fire-left", "p197-fire-right"], description: "FIRE-3, FOLFIRI plus bevacizumab with known side." },
  ] },
};

const observation = (id: string) => ({ kind: "observation" as const, id });
const mmr: PoolDesign = { slice, population: first, intervention: [observation("deficient-mismatch-repair")], comparator: [observation("proficient-mismatch-repair")] };
const braf: PoolDesign = { slice, population: first, intervention: [observation("braf-v600e")], comparator: [observation("braf-wild-type")] };
const cetuximab = ["folfiri", "cetuximab"];
const folfiri = ["folfiri"];
const bevacizumab = ["folfiri", "bevacizumab"];
const crystal: PoolDesign = { slice, population: paradigm, intervention: cetuximab, comparator: folfiri, comparatorKind: "active" };
const fire: PoolDesign = { ...crystal, comparator: bevacizumab };
// Table 1 reports odds of response for left versus right, but hazards for right versus left.
const bySide = (regimen: string, response = false): PoolDesign => ({
  slice, population: paradigm, regimen,
  intervention: [observation(response ? "left-sided-primary" : "right-sided-primary")],
  comparator: [observation(response ? "right-sided-primary" : "left-sided-primary")],
});

const designs = {
  mmr, braf,
  "mmr-mut": { ...mmr, population: { ...first, brafStatus: ["v600e"] } },
  "mmr-wt": { ...mmr, population: { ...first, brafStatus: ["wild-type"] } },
  "braf-def": { ...braf, population: { ...first, mismatchRepair: ["deficient"] } },
  "braf-prof": { ...braf, population: { ...first, mismatchRepair: ["proficient"] } },
  "crystal-all": crystal, "crystal-left": { ...crystal, population: left }, "crystal-right": { ...crystal, population: right },
  "fire-all": fire, "fire-left": { ...fire, population: left }, "fire-right": { ...fire, population: right },
  "crystal-cet": bySide("folfiri-cetuximab"), "crystal-control": bySide("folfiri"),
  "fire-cet": bySide("folfiri-cetuximab"), "fire-control": bySide("folfiri-bevacizumab"),
  "cet-response": bySide("folfiri-cetuximab", true), "folfiri-response": bySide("folfiri", true),
  "bev-response": bySide("folfiri-bevacizumab", true),
} satisfies Record<string, PoolDesign>;

const limits = {
  markers: "The researchers could test both markers in only about half of those enrolled. Treatments varied across trials, so these associations cannot tell us which treatment works better.",
  strata: "These groups share patients with the overall analysis. Few tumours had deficient repair, so the study could have missed a difference in how the two markers relate to survival.",
  markerTest: "This test asked how two tumour markers relate to prognosis. It had limited power and did not test whether either marker predicts treatment benefit.",
  side: "People with left-sided and right-sided tumours differed at baseline. A comparison within one treatment arm cannot tell us whether the treatment effect varies by side.",
  all: "The overall group included patients whose tumour side was unknown. The overall result cannot establish whether the treatment effect differed by side.",
  left: "This comparison by tumour side was retrospective. The result on the left alone cannot establish a difference in treatment effect between sides.",
  right: "The right-sided groups were small and differed in baseline health and later treatments. The estimates leave room for benefit or harm.",
  sideTest: "The table and adjusted model draw on the same trial. The adjusted model included sex, previous adjuvant treatment and BRAF status. The authors examined tumour side after the fact.",
};

const readings: PoolReading<keyof typeof designs, keyof typeof limits>[] = [
  ["mmr-pfs", "mmr", "progression-free-survival", "markers", "In the pooled trials, the hazard ratio for progression or death was 1.33 for deficient mismatch repair versus proficient mismatch repair (95% confidence interval 1.12 to 1.57)."],
  ["mmr-pfs-median", "mmr", "progression-free-survival", "markers", "In the pooled trials, median progression-free survival was 6.2 months with deficient mismatch repair and 7.6 months with proficient mismatch repair."],
  ["mmr-os", "mmr", "overall-survival", "markers", "In the pooled trials, the hazard ratio for death was 1.35 for deficient mismatch repair versus proficient mismatch repair (95% confidence interval 1.13 to 1.61)."],
  ["mmr-os-median", "mmr", "overall-survival", "markers", "In the pooled trials, median overall survival was 13.6 months with deficient mismatch repair and 16.8 months with proficient mismatch repair."],
  ["braf-pfs", "braf", "progression-free-survival", "markers", "In the pooled trials, the hazard ratio for progression or death was 1.34 for BRAF V600E versus wild-type BRAF (95% confidence interval 1.17 to 1.54)."],
  ["braf-pfs-median", "braf", "progression-free-survival", "markers", "In the pooled trials, median progression-free survival was 6.2 months with BRAF V600E and 7.7 months with wild-type BRAF."],
  ["braf-os", "braf", "overall-survival", "markers", "In the pooled trials, the hazard ratio for death was 1.91 for BRAF V600E versus wild-type BRAF (95% confidence interval 1.66 to 2.19)."],
  ["braf-os-median", "braf", "overall-survival", "markers", "In the pooled trials, median overall survival was 11.4 months with BRAF V600E and 17.2 months with wild-type BRAF."],
  ["mmr-mut-pfs", "mmr-mut", "progression-free-survival", "strata", "Among people whose tumours had BRAF V600E, the hazard ratio for progression or death was 0.95 for deficient mismatch repair versus proficient mismatch repair (95% confidence interval 0.62 to 1.46)."],
  ["mmr-mut-pfs-median", "mmr-mut", "progression-free-survival", "strata", "Among people whose tumours had BRAF V600E, median progression-free survival was 6.1 months with deficient mismatch repair and 6.2 months with proficient mismatch repair."],
  ["mmr-mut-os", "mmr-mut", "overall-survival", "strata", "Among people whose tumours had BRAF V600E, the hazard ratio for death was 1.05 for deficient mismatch repair versus proficient mismatch repair (95% confidence interval 0.68 to 1.63)."],
  ["mmr-mut-os-median", "mmr-mut", "overall-survival", "strata", "Among people whose tumours had BRAF V600E, median overall survival was 11.7 months with deficient mismatch repair and 11.3 months with proficient mismatch repair."],
  ["mmr-wt-pfs", "mmr-wt", "progression-free-survival", "strata", "Among people whose tumours had wild-type BRAF, the hazard ratio for progression or death was 1.32 for deficient mismatch repair versus proficient mismatch repair (95% confidence interval 1.00 to 1.75)."],
  ["mmr-wt-pfs-median", "mmr-wt", "progression-free-survival", "strata", "Among people whose tumours had wild-type BRAF, median progression-free survival was 6.3 months with deficient mismatch repair and 7.8 months with proficient mismatch repair."],
  ["mmr-wt-os", "mmr-wt", "overall-survival", "strata", "Among people whose tumours had wild-type BRAF, the hazard ratio for death was 1.22 for deficient mismatch repair versus proficient mismatch repair (95% confidence interval 0.91 to 1.65)."],
  ["mmr-wt-os-median", "mmr-wt", "overall-survival", "strata", "Among people whose tumours had wild-type BRAF, median overall survival was 15.0 months with deficient mismatch repair and 17.3 months with proficient mismatch repair."],
  ["braf-def-pfs", "braf-def", "progression-free-survival", "strata", "Among people whose tumours had deficient mismatch repair, the hazard ratio for progression or death was 1.07 for BRAF V600E versus wild-type BRAF (95% confidence interval 0.67 to 1.70)."],
  ["braf-def-pfs-median", "braf-def", "progression-free-survival", "strata", "Among people whose tumours had deficient mismatch repair, median progression-free survival was 6.1 months with BRAF V600E and 6.3 months with wild-type BRAF."],
  ["braf-def-os", "braf-def", "overall-survival", "strata", "Among people whose tumours had deficient mismatch repair, the hazard ratio for death was 1.51 for BRAF V600E versus wild-type BRAF (95% confidence interval 0.93 to 2.46)."],
  ["braf-def-os-median", "braf-def", "overall-survival", "strata", "Among people whose tumours had deficient mismatch repair, median overall survival was 11.7 months with BRAF V600E and 15.0 months with wild-type BRAF."],
  ["braf-prof-pfs", "braf-prof", "progression-free-survival", "strata", "Among people whose tumours had proficient mismatch repair, the hazard ratio for progression or death was 1.34 for BRAF V600E versus wild-type BRAF (95% confidence interval 1.10 to 1.64)."],
  ["braf-prof-pfs-median", "braf-prof", "progression-free-survival", "strata", "Among people whose tumours had proficient mismatch repair, median progression-free survival was 6.2 months with BRAF V600E and 7.8 months with wild-type BRAF."],
  ["braf-prof-os", "braf-prof", "overall-survival", "strata", "Among people whose tumours had proficient mismatch repair, the hazard ratio for death was 1.94 for BRAF V600E versus wild-type BRAF (95% confidence interval 1.57 to 2.40)."],
  ["braf-prof-os-median", "braf-prof", "overall-survival", "strata", "Among people whose tumours had proficient mismatch repair, median overall survival was 11.3 months with BRAF V600E and 17.3 months with wild-type BRAF."],
  ["markers-pfs-interaction", "mmr", "progression-free-survival", "markerTest", "The pooled analysis found no clear evidence that the association between mismatch repair and progression-free survival varied by BRAF status (interaction P = 0.234)."],
  ["markers-os-interaction", "mmr", "overall-survival", "markerTest", "The pooled analysis found no clear evidence that the association between mismatch repair and overall survival varied by BRAF status (interaction P = 0.211)."],
  ["crystal-cet-orr", "cet-response", "objective-response", "side", "In CRYSTAL patients receiving FOLFIRI plus cetuximab, the odds ratio for objective response was 3.55 (95% confidence interval 1.63 to 7.75) for left-sided versus right-sided tumours."],
  ["crystal-control-orr", "folfiri-response", "objective-response", "side", "In CRYSTAL patients receiving FOLFIRI, the odds ratio for objective response was 1.39 (95% confidence interval 0.70 to 2.76) for left-sided versus right-sided tumours."],
  ["crystal-all-orr", "crystal-all", "objective-response", "all", "In CRYSTAL, across all primary sites, the odds ratio for objective response was 3.11 (95% confidence interval 2.03 to 4.78) with FOLFIRI plus cetuximab versus FOLFIRI."],
  ["crystal-all-orr-rate", "crystal-all", "objective-response", "all", "In CRYSTAL, across all primary sites, 66.3% had an objective response with FOLFIRI plus cetuximab and 38.6% with FOLFIRI."],
  ["crystal-left-orr", "crystal-left", "objective-response", "left", "In CRYSTAL, for left-sided tumours, the odds ratio for objective response was 3.99 (95% confidence interval 2.40 to 6.62) with FOLFIRI plus cetuximab versus FOLFIRI."],
  ["crystal-left-orr-rate", "crystal-left", "objective-response", "left", "In CRYSTAL, for left-sided tumours, 72.5% had an objective response with FOLFIRI plus cetuximab and 40.6% with FOLFIRI."],
  ["crystal-right-orr", "crystal-right", "objective-response", "right", "In CRYSTAL, for right-sided tumours, the odds ratio for objective response was 1.45 (95% confidence interval 0.58 to 3.64) with FOLFIRI plus cetuximab versus FOLFIRI."],
  ["crystal-right-orr-rate", "crystal-right", "objective-response", "right", "In CRYSTAL, for right-sided tumours, 42.4% had an objective response with FOLFIRI plus cetuximab and 33.3% with FOLFIRI."],
  ["crystal-orr-interaction", "crystal-all", "objective-response", "sideTest", "In CRYSTAL, the published table showed no clear evidence that the effect of FOLFIRI plus cetuximab versus FOLFIRI on objective response varied by tumour side (interaction P = 0.07). The adjusted analysis did not find a significant interaction."],
  ["crystal-cet-pfs", "crystal-cet", "progression-free-survival", "side", "In CRYSTAL patients receiving FOLFIRI plus cetuximab, the hazard ratio for progression or death was 1.77 (95% confidence interval 1.08 to 2.91) for right-sided versus left-sided tumours."],
  ["crystal-control-pfs", "crystal-control", "progression-free-survival", "side", "In CRYSTAL patients receiving FOLFIRI, the hazard ratio for progression or death was 1.54 (95% confidence interval 0.96 to 2.46) for right-sided versus left-sided tumours."],
  ["crystal-all-pfs", "crystal-all", "progression-free-survival", "all", "In CRYSTAL, across all primary sites, the hazard ratio for progression or death was 0.56 (95% confidence interval 0.41 to 0.76) with FOLFIRI plus cetuximab versus FOLFIRI."],
  ["crystal-all-pfs-median", "crystal-all", "progression-free-survival", "all", "In CRYSTAL, across all primary sites, median progression-free survival was 11.4 months with FOLFIRI plus cetuximab and 8.4 months with FOLFIRI."],
  ["crystal-left-pfs", "crystal-left", "progression-free-survival", "left", "In CRYSTAL, for left-sided tumours, the hazard ratio for progression or death was 0.50 (95% confidence interval 0.34 to 0.72) with FOLFIRI plus cetuximab versus FOLFIRI."],
  ["crystal-left-pfs-median", "crystal-left", "progression-free-survival", "left", "In CRYSTAL, for left-sided tumours, median progression-free survival was 12.0 months with FOLFIRI plus cetuximab and 8.9 months with FOLFIRI."],
  ["crystal-right-pfs", "crystal-right", "progression-free-survival", "right", "In CRYSTAL, for right-sided tumours, the hazard ratio for progression or death was 0.87 (95% confidence interval 0.47 to 1.62) with FOLFIRI plus cetuximab versus FOLFIRI."],
  ["crystal-right-pfs-median", "crystal-right", "progression-free-survival", "right", "In CRYSTAL, for right-sided tumours, median progression-free survival was 8.1 months with FOLFIRI plus cetuximab and 7.1 months with FOLFIRI."],
  ["crystal-pfs-interaction", "crystal-all", "progression-free-survival", "sideTest", "In CRYSTAL, the published table showed no clear evidence that the effect of FOLFIRI plus cetuximab versus FOLFIRI on progression-free survival varied by tumour side (interaction P = 0.11). The adjusted analysis found a significant interaction."],
  ["crystal-cet-os", "crystal-cet", "overall-survival", "side", "In CRYSTAL patients receiving FOLFIRI plus cetuximab, the hazard ratio for death was 1.93 (95% confidence interval 1.24 to 2.99) for right-sided versus left-sided tumours."],
  ["crystal-control-os", "crystal-control", "overall-survival", "side", "In CRYSTAL patients receiving FOLFIRI, the hazard ratio for death was 1.35 (95% confidence interval 0.93 to 1.97) for right-sided versus left-sided tumours."],
  ["crystal-all-os", "crystal-all", "overall-survival", "all", "In CRYSTAL, across all primary sites, the hazard ratio for death was 0.69 (95% confidence interval 0.54 to 0.88) with FOLFIRI plus cetuximab versus FOLFIRI."],
  ["crystal-all-os-median", "crystal-all", "overall-survival", "all", "In CRYSTAL, across all primary sites, median overall survival was 28.4 months with FOLFIRI plus cetuximab and 20.2 months with FOLFIRI."],
  ["crystal-left-os", "crystal-left", "overall-survival", "left", "In CRYSTAL, for left-sided tumours, the hazard ratio for death was 0.65 (95% confidence interval 0.50 to 0.86) with FOLFIRI plus cetuximab versus FOLFIRI."],
  ["crystal-left-os-median", "crystal-left", "overall-survival", "left", "In CRYSTAL, for left-sided tumours, median overall survival was 28.7 months with FOLFIRI plus cetuximab and 21.7 months with FOLFIRI."],
  ["crystal-right-os", "crystal-right", "overall-survival", "right", "In CRYSTAL, for right-sided tumours, the hazard ratio for death was 1.08 (95% confidence interval 0.65 to 1.81) with FOLFIRI plus cetuximab versus FOLFIRI."],
  ["crystal-right-os-median", "crystal-right", "overall-survival", "right", "In CRYSTAL, for right-sided tumours, median overall survival was 18.5 months with FOLFIRI plus cetuximab and 15.0 months with FOLFIRI."],
  ["crystal-os-interaction", "crystal-all", "overall-survival", "sideTest", "In CRYSTAL, the published table showed no clear evidence that the effect of FOLFIRI plus cetuximab versus FOLFIRI on overall survival varied by tumour side (interaction P = 0.17). The adjusted analysis found a significant interaction."],
  ["fire-cet-orr", "cet-response", "objective-response", "side", "In FIRE-3 patients receiving FOLFIRI plus cetuximab, the odds ratio for objective response was 1.98 (95% confidence interval 0.97 to 4.08) for left-sided versus right-sided tumours."],
  ["fire-control-orr", "bev-response", "objective-response", "side", "In FIRE-3 patients receiving FOLFIRI plus bevacizumab, the odds ratio for objective response was 1.61 (95% confidence interval 0.85 to 3.08) for left-sided versus right-sided tumours."],
  ["fire-all-orr", "fire-all", "objective-response", "all", "In FIRE-3, across all primary sites, the odds ratio for objective response was 1.33 (95% confidence interval 0.88 to 1.99) with FOLFIRI plus cetuximab versus FOLFIRI plus bevacizumab."],
  ["fire-all-orr-rate", "fire-all", "objective-response", "all", "In FIRE-3, across all primary sites, 65.3% had an objective response with FOLFIRI plus cetuximab and 58.7% with FOLFIRI plus bevacizumab."],
  ["fire-left-orr", "fire-left", "objective-response", "left", "In FIRE-3, for left-sided tumours, the odds ratio for objective response was 1.37 (95% confidence interval 0.85 to 2.19) with FOLFIRI plus cetuximab versus FOLFIRI plus bevacizumab."],
  ["fire-left-orr-rate", "fire-left", "objective-response", "left", "In FIRE-3, for left-sided tumours, 68.8% had an objective response with FOLFIRI plus cetuximab and 61.7% with FOLFIRI plus bevacizumab."],
  ["fire-right-orr", "fire-right", "objective-response", "right", "In FIRE-3, for right-sided tumours, the odds ratio for objective response was 1.11 (95% confidence interval 0.48 to 2.59) with FOLFIRI plus cetuximab versus FOLFIRI plus bevacizumab."],
  ["fire-right-orr-rate", "fire-right", "objective-response", "right", "In FIRE-3, for right-sided tumours, 52.6% had an objective response with FOLFIRI plus cetuximab and 50.0% with FOLFIRI plus bevacizumab."],
  ["fire-orr-interaction", "fire-all", "objective-response", "sideTest", "In FIRE-3, the published table showed no clear evidence that the effect of FOLFIRI plus cetuximab versus FOLFIRI plus bevacizumab on objective response varied by tumour side (interaction P = 0.68). The adjusted analysis did not find a significant interaction."],
  ["fire-cet-pfs", "fire-cet", "progression-free-survival", "side", "In FIRE-3 patients receiving FOLFIRI plus cetuximab, the hazard ratio for progression or death was 2.00 (95% confidence interval 1.36 to 2.93) for right-sided versus left-sided tumours."],
  ["fire-control-pfs", "fire-control", "progression-free-survival", "side", "In FIRE-3 patients receiving FOLFIRI plus bevacizumab, the hazard ratio for progression or death was 1.38 (95% confidence interval 0.99 to 1.94) for right-sided versus left-sided tumours."],
  ["fire-all-pfs", "fire-all", "progression-free-survival", "all", "In FIRE-3, across all primary sites, the hazard ratio for progression or death was 0.97 (95% confidence interval 0.78 to 1.20) with FOLFIRI plus cetuximab versus FOLFIRI plus bevacizumab."],
  ["fire-all-pfs-median", "fire-all", "progression-free-survival", "all", "In FIRE-3, across all primary sites, median progression-free survival was 10.3 months with FOLFIRI plus cetuximab and 10.2 months with FOLFIRI plus bevacizumab."],
  ["fire-left-pfs", "fire-left", "progression-free-survival", "left", "In FIRE-3, for left-sided tumours, the hazard ratio for progression or death was 0.90 (95% confidence interval 0.71 to 1.14) with FOLFIRI plus cetuximab versus FOLFIRI plus bevacizumab."],
  ["fire-left-pfs-median", "fire-left", "progression-free-survival", "left", "In FIRE-3, for left-sided tumours, median progression-free survival was 10.7 months with FOLFIRI plus cetuximab and 10.7 months with FOLFIRI plus bevacizumab."],
  ["fire-right-pfs", "fire-right", "progression-free-survival", "right", "In FIRE-3, for right-sided tumours, the hazard ratio for progression or death was 1.44 (95% confidence interval 0.92 to 2.26) with FOLFIRI plus cetuximab versus FOLFIRI plus bevacizumab."],
  ["fire-right-pfs-median", "fire-right", "progression-free-survival", "right", "In FIRE-3, for right-sided tumours, median progression-free survival was 7.6 months with FOLFIRI plus cetuximab and 9.0 months with FOLFIRI plus bevacizumab."],
  ["fire-pfs-interaction", "fire-all", "progression-free-survival", "sideTest", "In FIRE-3, the published table showed no clear evidence that the effect of FOLFIRI plus cetuximab versus FOLFIRI plus bevacizumab on progression-free survival varied by tumour side (interaction P = 0.09). The adjusted analysis did not find a significant interaction."],
  ["fire-cet-os", "fire-cet", "overall-survival", "side", "In FIRE-3 patients receiving FOLFIRI plus cetuximab, the hazard ratio for death was 2.84 (95% confidence interval 1.86 to 4.33) for right-sided versus left-sided tumours."],
  ["fire-control-os", "fire-control", "overall-survival", "side", "In FIRE-3 patients receiving FOLFIRI plus bevacizumab, the hazard ratio for death was 1.48 (95% confidence interval 1.02 to 2.16) for right-sided versus left-sided tumours."],
  ["fire-all-os", "fire-all", "overall-survival", "all", "In FIRE-3, across all primary sites, the hazard ratio for death was 0.70 (95% confidence interval 0.54 to 0.90) with FOLFIRI plus cetuximab versus FOLFIRI plus bevacizumab."],
  ["fire-all-os-median", "fire-all", "overall-survival", "all", "In FIRE-3, across all primary sites, median overall survival was 33.1 months with FOLFIRI plus cetuximab and 25.0 months with FOLFIRI plus bevacizumab."],
  ["fire-left-os", "fire-left", "overall-survival", "left", "In FIRE-3, for left-sided tumours, the hazard ratio for death was 0.63 (95% confidence interval 0.48 to 0.85) with FOLFIRI plus cetuximab versus FOLFIRI plus bevacizumab."],
  ["fire-left-os-median", "fire-left", "overall-survival", "left", "In FIRE-3, for left-sided tumours, median overall survival was 38.3 months with FOLFIRI plus cetuximab and 28.0 months with FOLFIRI plus bevacizumab."],
  ["fire-right-os", "fire-right", "overall-survival", "right", "In FIRE-3, for right-sided tumours, the hazard ratio for death was 1.31 (95% confidence interval 0.81 to 2.11) with FOLFIRI plus cetuximab versus FOLFIRI plus bevacizumab."],
  ["fire-right-os-median", "fire-right", "overall-survival", "right", "In FIRE-3, for right-sided tumours, median overall survival was 18.3 months with FOLFIRI plus cetuximab and 23.0 months with FOLFIRI plus bevacizumab."],
  ["fire-os-interaction", "fire-all", "overall-survival", "sideTest", "In FIRE-3, the published table showed evidence that the effect of FOLFIRI plus cetuximab versus FOLFIRI plus bevacizumab on overall survival varied by tumour side (interaction P = 0.009). The adjusted analysis found a significant interaction."],
];

export const pool197 = definePool({
  pool: 197, prefix: "p197-", results: batch, additions, designs, limits, readings, complete: true,
  rules: {
    kind: r => r.groupBasis === "measured-characteristic" ? "prognosis" : "effect",
    inference: (r, c) => r.groupBasis === "measured-characteristic" ? "prognostic-association" : DEFAULT_RULES.inference(r, c),
    applicability(r, c) {
      const notes = DEFAULT_RULES.applicability(r, c);
      if (r.groupBasis === "measured-characteristic") delete notes.imprecise;
      return notes;
    },
  },
});
