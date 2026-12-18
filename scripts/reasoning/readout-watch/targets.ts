import { z } from "zod";

const text = z.string().trim().min(1);
const id = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/);
const link = z.strictObject({
  claim: id,
  relationship: z.enum(["direct", "partial", "background", "excluded", "unreviewed"]),
  reason: text,
  options: z.array(z.string().regex(/^[a-z0-9-]+\/[a-z0-9-]+$/)).default([]),
  defeaters: z.array(id).default([]),
  assumptions: z.array(z.strictObject({ claim: id, assumption: id })).default([]),
  inputs: z.array(id).default([]),
});

// A design review cannot close a question. Null means the cited source did not establish the field.
export const ReadoutTarget = z.strictObject({
  nct: z.string().regex(/^NCT\d{8}$/),
  name: text, comparison: id, cohort: id, endpoint: id, analysis: id,
  checkedOn: z.iso.date(), registryVersion: z.iso.date(), locator: text,
  population: text, excludes: text.nullable(), prior: text.nullable(),
  intervention: text, comparator: text.nullable(), origin: text.nullable(),
  objective: z.enum(["superiority", "noninferiority", "equivalence", "comparison", "unclear"]),
  direction: z.enum(["longer", "shorter", "higher", "lower"]).nullable(),
  margin: text.nullable(), analysisSet: text.nullable(), maturity: text.nullable(),
  links: z.array(link).min(1),
}).superRefine((t, ctx) => {
  if (t.registryVersion > t.checkedOn || new Set(t.links.map(l => l.claim)).size !== t.links.length)
    ctx.addIssue({ code: "custom", message: "Invalid registry version or duplicate question" });
  if (t.links.some(l => l.relationship === "direct") &&
      (!t.comparator || !t.origin || !t.analysisSet || !t.direction || t.objective === "unclear" ||
        (["noninferiority", "equivalence"].includes(t.objective) && !t.margin)))
    ctx.addIssue({ code: "custom", message: "Incomplete comparison cannot be direct" });
}).transform(t => ({
  ...t, key: [t.nct, t.comparison, t.cohort, t.endpoint, t.analysis].join("/"),
  url: "https://clinicaltrials.gov/api/v2/studies/" + t.nct,
}));
export type Target = z.output<typeof ReadoutTarget>;

// Reviewed against the v2 records at each registryVersion. These are design limits, never results.
// Keep the publication analysis set and statistical margins open until independently verified.
const common = {
  checkedOn: "2026-12-17", analysis: "primary", direction: "longer", origin: "randomization",
  locator: "protocolSection.armsInterventionsModule, outcomesModule.primaryOutcomes, descriptionModule and eligibilityModule",
  analysisSet: null, margin: null, maturity: null, excludes: null, prior: null, objective: "comparison",
} as const;
const adjuvant = "tnbc-residual-adjuvant-decision/";
const backbone = "tnbc-neoadjuvant-backbone-decision/";

export const pilotTargets = z.array(ReadoutTarget).parse([
  {
    ...common, name: "OptimICE-pCR", nct: "NCT05812807", registryVersion: "2026-08-05",
    comparison: "observe-vs-continue", cohort: "pcr", endpoint: "recurrence-free-survival",
    population: "Early triple-negative breast cancer with pathologic complete response", excludes: "Residual disease",
    prior: "Neoadjuvant chemotherapy with pembrolizumab", intervention: "Observation", comparator: "Adjuvant pembrolizumab",
    objective: "noninferiority",
    links: [{ claim: "no-rct-stopping-pembrolizumab-after-pcr", relationship: "partial",
      options: [adjuvant + "opt-tnbc-pcr-observe-after-neoadjuvant-chemo-immunotherapy", adjuvant + "opt-tnbc-pcr-continue-adjuvant-pembrolizumab"],
      reason: "Matches the choice after complete response. Verify the margin and analysis population." }],
  },
  {
    ...common, name: "SCARLET", nct: "NCT05929768", registryVersion: "2026-12-14",
    comparison: "shorter-vs-usual", cohort: "early-tnbc", endpoint: "breast-cancer-event-free-survival",
    population: "Early triple-negative breast cancer before surgery", intervention: "Docetaxel, carboplatin and pembrolizumab",
    comparator: "Anthracycline-containing chemo-immunotherapy", objective: "noninferiority",
    links: [{ claim: "no-rct-anthracycline-free-pembrolizumab", relationship: "partial",
      options: [backbone + "opt-tnbc-neoadjuvant-neopact", backbone + "opt-tnbc-neoadjuvant-anthracycline"],
      reason: "A response rate alone cannot answer the primary survival question. Verify the margin." }],
  },
  {
    ...common, name: "PLANET", nct: "NCT07486687", registryVersion: "2026-03-20",
    comparison: "add-pembrolizumab", cohort: "residual-tnbc", endpoint: "invasive-disease-free-survival",
    population: "Early triple-negative breast cancer with residual disease", prior: "Neoadjuvant chemotherapy with pembrolizumab",
    intervention: "Pembrolizumab plus capecitabine or olaparib", comparator: "Capecitabine or olaparib",
    links: [
      { claim: "no-reported-rct-adjuvant-pembrolizumab-in-residual-disease-after-io", relationship: "partial", reason: "Check the analysis and background treatment." },
      { claim: "no-rct-olaparib-vs-capecitabine-gbrca", relationship: "excluded", reason: "The background drugs are not randomized against each other." },
      { claim: "no-rct-olaparib-with-pembrolizumab", relationship: "partial", reason: "Requires an olaparib-specific analysis." },
      { claim: "no-rct-olaparib-after-neoadjuvant-io", relationship: "background", reason: "Olaparib is a background treatment." },
    ],
  },
  {
    ...common, name: "CARE1", nct: "NCT06364631", registryVersion: "2025-01-16",
    comparison: "checkpoint-strategies", cohort: "intermediate-poor-risk", endpoint: "overall-survival",
    population: "First-line metastatic clear-cell renal cell cancer, intermediate or poor IMDC risk", excludes: "Favorable risk",
    intervention: "Nivolumab and ipilimumab", comparator: "Investigator choice of checkpoint inhibitor plus VEGFR inhibitor",
    links: [{ claim: "rcc-no-checkpoint-tki-versus-checkpoint-pair-head-to-head", relationship: "partial",
      reason: "The randomized strategy comparison does not establish three separate randomized comparisons." }],
  },
  {
    ...common, name: "HORIZON-01", nct: "NCT05170204", registryVersion: "2026-11-02",
    comparison: "alectinib-vs-durvalumab", cohort: "a1", endpoint: "progression-free-survival",
    population: "Unresectable stage III ALK-positive non-small cell lung cancer", excludes: "ROS1 cohort A2",
    intervention: "Alectinib", comparator: "Durvalumab",
    links: [{ claim: "siii-alk-gap", relationship: "partial", reason: "Require the ALK cohort A1 analysis after chemoradiotherapy." }],
  },
  {
    ...common, name: "STORM", nct: "NCT07368543", registryVersion: "2026-01-28",
    comparison: "adc-sequence", cohort: "receptor-cohorts", endpoint: "pfs-1", origin: "First ADC start",
    population: "Metastatic breast cancer, receptor-defined cohorts", intervention: "SG and T-DXd sequencing",
    comparator: null, objective: "unclear",
    links: ["mtnbc-no-order-rct", "mhrpos-no-adc-order"].map(claim => ({
      claim, relationship: "unreviewed", reason: "Arm labels describe receptor cohorts. Randomization to sequence remains unclear.",
    })),
  },
  {
    ...common, name: "DREAM3R", nct: "NCT04334759", registryVersion: "2026-10-22",
    locator: common.locator + ", resultsSection.outcomeMeasuresModule.outcomeMeasures",
    comparison: "durvalumab-chemotherapy", cohort: "first-line", endpoint: "median-overall-survival",
    population: "First-line advanced pleural mesothelioma", intervention: "Durvalumab with chemotherapy then maintenance durvalumab",
    comparator: "Chemotherapy then observation or ipilimumab with nivolumab",
    links: [{ claim: "meso-no-direct-comparison", relationship: "excluded",
      reason: "Posted overall survival does not address the specified pembrolizumab regimen." }],
  },
] satisfies z.input<typeof ReadoutTarget>[]);
