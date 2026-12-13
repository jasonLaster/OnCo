import batch from "../paper-results-fulltext-pool220-pancreatic-2026-12.json";
import { DEFAULT_RULES, definePool, type PoolDesign } from "./ingestion-pool";
import { PDAC, UNRESECTABLE } from "./pancreatic-first/situations";

// SHA-256 of the cached PMC JATS before parsing.
// PMC5856632  85230bffc90026d89ab597dbd8122c5264ce57ff6654cfa049cf7648231e3cd2
// PMC7380542  bef634e85211c6409cf6d4a6259f70bda20c3aca5d67db683b45cdf828cbb335

const slice = "pancreatic-first";
const cohorts = [
  { id: "p220-hu", description: "Hu, consecutive patients with pancreatic ductal adenocarcinoma", n: 833 },
  { id: "p220-mmrd", description: "Hu, mismatch repair deficient tumours", n: 7, containedIn: "p220-hu" },
  { id: "p220-ngs", description: "Hu, deficient tumours with sequencing data", n: 5, containedIn: "p220-mmrd" },
  { id: "p220-park", description: "Park, advanced pancreatic cancer with paired tumour and germline sequencing", n: 262 },
  { id: "p220-plat", description: "Park, first-line platinum", n: 160, containedIn: "p220-park" },
  { id: "p220-other", description: "Park, first-line non-platinum", n: 102, containedIn: "p220-park" },
  { id: "p220-hrd", description: "Park, pathogenic variant in a homologous recombination gene", n: 50, containedIn: "p220-park", overlapsWith: ["p220-plat", "p220-other"] },
  { id: "p220-later", description: "Park, variant carriers who started without platinum", n: 15, containedIn: ["p220-hrd", "p220-other"] },
  { id: "p220-biallelic", description: "Park, both copies of a repair gene affected", n: 29, containedIn: "p220-hrd" },
  { id: "p220-monoallelic", description: "Park, one copy of a repair gene affected", n: 21, containedIn: "p220-hrd" },
  { id: "p220-germline", description: "Park, germline repair gene alteration", n: 40, containedIn: "p220-hrd", overlapsWith: ["p220-biallelic", "p220-monoallelic"] },
  { id: "p220-sig", description: "Park, tumours with mutational signature 3", n: 49, containedIn: "p220-park" },
  { id: "p220-both", description: "Park, both the gene panel and signature positive", n: 15, containedIn: ["p220-hrd", "p220-sig"] },
];

const observation = (id: string) => ({ kind: "observation" as const, id });
const panel = (regimen: string, marker = "pathogenic-hr-gene-variant"): PoolDesign => ({
  slice, population: UNRESECTABLE, regimen,
  intervention: [observation(marker)], comparator: [observation("no-pathogenic-hr-gene-variant")], comparatorKind: "active",
});
const platinum: PoolDesign = {
  slice, population: UNRESECTABLE,
  intervention: [{ kind: "strategy", id: "first-line-platinum" }],
  comparator: [{ kind: "strategy", id: "first-line-non-platinum" }], comparatorKind: "active",
};
const designs = {
  hu: { slice, population: { ...PDAC, mismatchRepair: ["deficient"] }, intervention: [], comparatorKind: "none" },
  park: { slice, population: UNRESECTABLE, intervention: [], comparatorKind: "none" },
  pooled: panel("Repair gene status across first-line treatments"),
  onPlatinum: panel("Repair gene status among patients receiving first-line platinum"),
  withoutPlatinum: panel("Repair gene status among patients starting without platinum"),
  core: panel("Core gene status among patients receiving first-line platinum", "brca-or-palb2-pathogenic-variant"),
  noncore: panel("Non-core gene status among patients receiving first-line platinum", "non-core-hr-gene-variant"),
  platinum,
  hrd: { ...platinum, population: { ...UNRESECTABLE, hrdStatus: ["hrd-positive"] }, regimen: "First-line chemotherapy by platinum exposure in patients with a pathogenic repair gene variant" },
} satisfies Record<string, PoolDesign>;

const limits = {
  hu: "This small series included people still alive at last follow-up. None had metastatic disease at diagnosis. The mean cannot establish a survival advantage or predict response to immunotherapy.",
  park: "This single-centre study included people with both germline and tumour sequencing. Outcomes describe the treatments they received and may differ for other patients.",
  prognosis: "The model adjusted for stage, age and initial platinum use. Many patients received platinum later, so this association cannot show who benefits from starting with platinum.",
  treatment: "Doctors selected treatment. The interval includes no difference, and some people who started without platinum received it later.",
  osMarker: "Both groups started with platinum. Their survival difference cannot tell us how either group would have done without platinum.",
  marker: "The model compared people with and without a pathogenic variant within each treatment group. It included an interaction term, but the main report gives no separate interaction test result. Treatment was not randomised.",
  subset: "These exploratory comparisons used the same reference group on platinum. They cannot tell whether one gene group benefits more from platinum than another.",
  hrd: "Treatment was not randomised. The study grouped inherited and tumour-only variants together. The difference could partly reflect who received each treatment.",
};

// The endpoint vocabulary has no panel prevalence, signature or mutational load.
// Zygosity, signature positivity and germline variants across the whole panel also
// lack matching population bands. Keep these rows without a broader treatment claim.
export const pool220 = definePool({
  pool: 220, results: batch, prefix: "p220-",
  additions: { [slice]: { cohorts, bindings: [], claims: [], defeaters: [] } },
  designs, limits,
  readings: [
    ["hu-os", "hu", "overall-survival", "hu", "In Hu's series of pancreatic cancers with deficient mismatch repair, mean survival from diagnosis was 96.6 months."],
    ["os", "park", "overall-survival", "park", "In Park's advanced pancreatic cancer cohort, median survival from the start of treatment was 15.5 months."],
    ["pfs", "park", "progression-free-survival", "park", "In Park's advanced pancreatic cancer cohort, the median time from starting treatment to cancer growth or death was 7.1 months."],
    ["os-hrd", "pooled", "overall-survival", "prognosis", "People with a harmful variant in a homologous recombination gene had a lower risk of death than those without one in Park's adjusted analysis."],
    ["os-platinum", "platinum", "overall-survival", "treatment", "Across the cohort, the adjusted analysis found no clear difference in survival between people who started treatment with platinum and those who started without it."],
    ["os-plat", "onPlatinum", "overall-survival", "osMarker", "Among people who started with platinum, median survival was 25.1 months with a harmful repair gene variant and 15.3 months without one."],
    ["pfs-plat", "onPlatinum", "progression-free-survival", "marker", "Among people who started with platinum, those with a harmful repair gene variant had a lower risk of progression or death than those without one."],
    ["pfs-other", "withoutPlatinum", "progression-free-survival", "marker", "Among people who started without platinum, there was no clear difference in progression or death by repair gene status."],
    ["pfs-core", "core", "progression-free-survival", "subset", "Among people who started with platinum, those with a harmful BRCA or PALB2 variant had a lower risk of progression or death than those without a harmful variant on the repair panel."],
    ["pfs-noncore", "noncore", "progression-free-survival", "subset", "Among people who started with platinum, those with harmful variants in other repair genes also had a lower risk of progression or death than those without a harmful variant on the panel."],
    ["pfs-hrd", "hrd", "progression-free-survival", "hrd", "Among people with a harmful repair gene variant, median time to progression or death was 12.6 months with first-line platinum and 4.4 months with other first-line treatment."],
  ],
  rules: {
    kind: r => r.groupBasis === "single-group" ? "rate" : r.groupBasis === "received-treatment" ? "effect" : "prognosis",
    inference: r => r.groupBasis === "single-group" ? "observational-rate" : r.groupBasis === "received-treatment" ? "observational-comparison" : "prognostic-association",
    applicability(r, c) {
      const notes = DEFAULT_RULES.applicability(r, c);
      if (r.groupBasis === "received-treatment") notes.confounded = c.limit;
      else delete notes.imprecise; // The interval-crossing doubt applies only to effect claims.
      return notes;
    },
    uncontrolled: { when: r => r.groupBasis === "single-group", note: "There was no comparison group for this estimate. " },
  },
});
