import batch from "../paper-results-fulltext-pool201-lung-2026-12.json";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { definePool, type PoolDesign, type PoolReading } from "./ingestion-pool";

// Cached PMC JATS, SHA-256 before parsing.
// PMC6008104 b506eb5cf08e287a3693fc5e59a46614192dd0bf18ce35ba23179cf42a3ccab1
// PMC3564770 d8806087e46f16fa6f5398bfc2c4762947531612dede9c3fa801e002c9948d65

const additions: Record<string, SliceAddition> = {
  "nsclc-stage3": { bindings: [], claims: [], defeaters: [], cohorts: [
    { id: "p201-treated", n: 149, description: "Liao trial participants treated as randomly assigned with concurrent chemotherapy and radiation. The trial included selected patients outside stage III." },
    { id: "p201-protons", n: 57, containedIn: "p201-treated", description: "Participants treated with passive scattering protons as assigned." },
    { id: "p201-photons", n: 92, containedIn: "p201-treated", description: "Participants treated with intensity-modulated photons as assigned." },
  ] },
  "nsclc-early-local": { bindings: [], claims: [], defeaters: [], cohorts: [
    // The review counts studies and populations. Those counts cannot supply a patient denominator.
    { id: "p201-access", description: "Lung cancer cohorts in the Forrest review. The studies contributing to each treatment analysis differed and some populations overlapped." },
  ] },
};

const radiation: PoolDesign = {
  slice: "nsclc-stage3", population: { cancer: "nsclc", nsclcCrt: ["planning-concurrent"] },
  intervention: [{ kind: "radiotherapy", id: "passive-scattering-proton-therapy" }],
  comparator: [{ kind: "radiotherapy", id: "intensity-modulated-photon-radiotherapy" }],
  comparatorKind: "active", regimen: "Concurrent chemotherapy in both groups",
};

const factor = (id: string, reference: string, regimen?: string): PoolDesign => ({
  slice: radiation.slice, population: radiation.population,
  intervention: [{ kind: "observation", id }], comparator: [{ kind: "observation", id: reference }],
  comparatorKind: "observation", regimen,
});

const period = (regimen?: string) => factor("later-enrolment", "earlier-enrolment", regimen);

const access: PoolDesign = {
  slice: "nsclc-early-local", population: { cancer: "lung-cancer" },
  intervention: [{ kind: "observation", id: "lowest-socioeconomic-position" }],
  comparator: [{ kind: "observation", id: "highest-socioeconomic-position" }], comparatorKind: "observation",
};
const nsclcAccess: PoolDesign = { ...access, population: { cancer: "nsclc" } };

const selected = "Only people treated as assigned entered this analysis. Insurance denials and patient preferences affected who received the assigned treatment.";
const timing = "The trial randomly assigned radiation methods, but enrolment dates depended on when patients joined. Tumour size and radiation dose may help explain the difference.";
const model = "The study examined this factor alongside other patient and treatment characteristics. The confidence interval includes no association.";
const social = "Most studies measured deprivation where people lived. Other illnesses and fitness for treatment could help explain the association.";
const overlap = "Some studies included the same people. This analysis checks how sensitive the result was to including overlapping populations.";
const systems = "The studies differed in how they accounted for stage and other illnesses. Separate estimates cannot show whether the association differs between health systems.";

// The event clock stops at severe pneumonitis or local failure. The percentages below count people
// who had an event. Organ doses in Table 1 have no graph endpoint and cannot stand in for clinical harms.
const readings: PoolReading<never, string>[] = [
  ["29293386-modality", radiation, "event-free-survival",
    "The interval allows both benefit and harm. " + selected,
    "For severe lung inflammation or local failure, the adjusted hazard ratio for protons versus photons was 1.35 (95% confidence interval 0.73 to 2.48)."],
  ["29293386-combined", radiation, "event-free-survival", selected,
    "By 12 months, severe lung inflammation or local failure occurred in 21.1% with protons and 17.4% with photons."],
  ["29293386-local", radiation, "local-treatment-failure",
    "Local failure measures cancer in or near the treated area. It leaves out spread to distant sites.",
    "At 12 months, the local failure rate was 10.5% with protons and 10.9% with photons."],
  ["29293386-pneumonitis", radiation, "adverse-event", selected,
    "At one year, grade 3 or worse radiation pneumonitis affected 10.5% with protons and 6.5% with photons."],
  ["29293386-fatal", radiation, "adverse-event",
    "Fatal lung inflammation was rare, so these counts leave considerable uncertainty about the risk with either method.",
    "Two people receiving photons died of radiation pneumonitis and none receiving protons did."],
  ["29293386-survival", radiation, "overall-survival",
    "The trial was designed to assess lung inflammation and local failure. It could not establish a survival advantage.",
    "Median overall survival from registration was 26.1 months with protons and 29.5 months with photons."],
  ["29293386-period", period(), "event-free-survival", timing,
    "People who enrolled later had a lower hazard of severe lung inflammation or local failure than earlier participants (adjusted hazard ratio 0.35)."],
  ["29293386-period-protons", period("Passive scattering protons"), "event-free-survival", timing,
    "Among people receiving protons, severe lung inflammation or local failure by 12 months occurred in 13.1% of later participants and 31% of earlier participants."],
  ["29293386-period-photons", period("Intensity-modulated photons"), "event-free-survival", timing,
    "Among people receiving photons, severe lung inflammation or local failure by 12 months occurred in 18.2% of later participants and 21.1% of earlier participants."],
  ["29293386-performance", factor("performance-status-at-least-90", "performance-status-at-most-80"), "event-free-survival", model,
    "The adjusted hazard ratio for severe lung inflammation or local failure was 1.00 for people with higher versus lower performance scores."],
  ["29293386-total-dose", factor("at-least-74-gy", "below-74-gy"), "event-free-survival", model,
    "The adjusted hazard ratio for severe lung inflammation or local failure was 0.99 with higher versus lower total radiation dose."],
  ["29293386-histology", factor("other-nsclc", "adenocarcinoma"), "event-free-survival", model,
    "For severe lung inflammation or local failure, the adjusted hazard ratio was 0.99 for other tumour types compared with adenocarcinoma."],
  ["29293386-heart-model", factor("higher-mean-heart-dose", "lower-mean-heart-dose"), "event-free-survival",
    "The model treated heart dose as a continuous measure and the interval includes no association. The outcome did not measure heart damage.",
    "The study found no clear association between mean heart dose and severe lung inflammation or local failure (adjusted hazard ratio 1.02)."],

  ["23393428-any", access, "treatment-received", social,
    "Across studies of surgery, chemotherapy and radiotherapy, people in the lowest socioeconomic group had lower odds of receiving treatment than those in the highest group (odds ratio 0.79)."],
  ["23393428-surgery", access, "treatment-received", social,
    "The odds of lung cancer surgery were lower in the lowest socioeconomic group than in the highest (odds ratio 0.68)."],
  ["23393428-chemo", access, "treatment-received", social,
    "The odds of receiving chemotherapy were lower in the lowest socioeconomic group than in the highest (odds ratio 0.82)."],
  ["23393428-rt", access, "treatment-received",
    "The interval allows lower or higher odds. A pooled estimate close to equal odds can hide differences between settings.",
    "The review found no clear difference in receipt of radiotherapy between the lowest and highest socioeconomic groups (odds ratio 0.99)."],
  ["23393428-unspecified", access, "treatment-received",
    "These studies recorded whether people received treatment without identifying the type of treatment.",
    "Where treatment type was unspecified, the odds of treatment were lower in the lowest socioeconomic group than in the highest (odds ratio 0.78)."],
  ["23393428-surgery-nsclc", nsclcAccess, "treatment-received", social,
    "In studies limited to non-small cell lung cancer, the odds ratio for receiving surgery was 0.73 for the lowest versus highest socioeconomic group."],
  ["23393428-surgery-universal", nsclcAccess, "treatment-received", systems,
    "In universal health care systems, the odds ratio for surgery for non-small cell lung cancer was 0.75 for the lowest versus highest socioeconomic group."],
  ["23393428-surgery-us", nsclcAccess, "treatment-received", systems,
    "In non-universal systems, studies of early non-small cell lung cancer accounting for other illnesses reported a surgery odds ratio of 0.71 for the lowest versus highest socioeconomic group."],
  ["23393428-chemo-universal", access, "treatment-received", systems,
    "In universal health care systems, the odds ratio for receiving chemotherapy was 0.80 for the lowest versus highest socioeconomic group."],
  ["23393428-chemo-us", access, "treatment-received", systems,
    "In non-universal systems, the chemotherapy estimate was uncertain for the lowest versus highest socioeconomic group (odds ratio 0.85, 95% confidence interval 0.68 to 1.07)."],
  ["23393428-surgery-all", access, "treatment-received", overlap,
    "Including overlapping populations, the odds ratio for surgery was 0.72 for the lowest versus highest socioeconomic group."],
  ["23393428-chemo-all", access, "treatment-received", overlap,
    "Including overlapping populations, the odds ratio for chemotherapy was 0.81 for the lowest versus highest socioeconomic group."],
  ["23393428-rt-all", access, "treatment-received", overlap,
    "Including overlapping populations, there was no clear difference in radiotherapy receipt between the lowest and highest socioeconomic groups (odds ratio 0.95)."],
  ["23393428-unspecified-all", access, "treatment-received", overlap,
    "Including overlapping populations, the odds ratio for treatment of unspecified type was 0.80 for the lowest versus highest socioeconomic group."],
  ["23393428-any-all", access, "treatment-received", overlap,
    "Including overlapping populations across surgery, chemotherapy and radiotherapy, the odds ratio for treatment was 0.80 for the lowest versus highest socioeconomic group."],
];

export const pool201 = definePool({
  pool: 201, results: batch, additions, readings,
  rules: {
    applicability(r, { limit }) {
      const notes: Record<string, string> = {};
      if (r.subgroup) notes.subgroup = limit;
      if (r.analysis === "exploratory") notes.analysis = limit;
      if (r.id === "29293386-modality") notes.imprecise = limit;
      return notes;
    },
    kind: (r, { endpoint }) => endpoint === "treatment-received" ? "practice"
      : r.groupBasis !== "assigned-treatment" ? "prognosis" : r.endpointType === "safety" ? "safety" : "effect",
    inference: (r, { endpoint }) => endpoint === "treatment-received" ? "systematic-review"
      : r.groupBasis !== "assigned-treatment" ? "prognostic-association"
      : r.endpointType === "safety" ? "rate-description" : "randomized-comparison",
  },
});
