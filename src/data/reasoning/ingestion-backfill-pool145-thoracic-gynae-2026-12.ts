import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import batch from "../paper-results-fulltext-pool145-thoracic-gynae-2026-12.json";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { ovarian } from "./ovarian-recurrent/situations";

// SHA-256 before parsing. NCBI PMC efetch JATS:
// PMC10351614 1ccbc3802bca11bc1ccfaa6287a19de2b7efe833ae54d40f36d0a0d7a2aad3ac
// PMC5901715 09c99c2d84596ba5b5a5776e4da173b90f665e5f44e085d2998031a5698432b1
// PMC12440240 768c0f3fc0d9d6ba538c60bf3f428f146d08e41547a9d55ddfcc3fa911d3499d
// Europe PMC fullTextXML:
// PMC9499854 37b477b0bbffd30d2cbe412037b77f936dacb7aecb1fbc2de648feebd3646d5d
// MOCCA (NCT03405454), PMC12440240 Supplementary Data S1 defines PFS and OS
// from first dose. ARIEL3 (NCT01968213) and MOCCA have no corpus trial id.

type Reading = {
  id?: string; kind: string; endpoint?: string; population?: string; estimate?: number;
  groups?: unknown; difference?: unknown; cohort?: string; endpointType?: string;
  analysis?: string; timeOrigin?: string;
  confidenceInterval?: { lower: number; upper: number };
  subgroup?: { prespecified?: boolean }; maturity?: { final?: boolean; eventsObserved?: number; note?: string };
};

// Keep the cited identities, and identify previously anonymous readings by
// population and published values. Only the following endpoints are new.
const added = new Set([
  "bf-histology", "bf-central", "bf-grade34", "bf-stop",
  "mo-stratified", "mo-regimens", "mo-no-switch", "mo-fatal",
].map(key => "p145-" + key));

export function supplementPool145(byPmid: Record<string, unknown[]>) {
  for (const [pmid, records] of Object.entries(batch)) {
    const rows = byPmid[pmid] as Reading[];
    for (const record of records) {
      if (added.has(record.id)) {
        rows.push(record);
        continue;
      }
      const next: Reading = record;
      const matches = rows.filter(r =>
        r.id === (record.id.startsWith("p145-") ? undefined : record.id) &&
        r.kind === next.kind && r.endpoint === next.endpoint && r.population === next.population &&
        r.estimate === next.estimate && JSON.stringify(r.groups) === JSON.stringify(next.groups) &&
        JSON.stringify(r.difference) === JSON.stringify(next.difference));
      if (matches.length !== 1) throw new Error("Check original Pool 145 estimate " + record.id);
      rows[rows.indexOf(matches[0])] = next;
    }
  }

  // Distinguish the tissue denominators of the existing MOCCA prevalence rows
  // from the smaller groups with both sequencing and durvalumab exposure.
  const mocca = byPmid["40705396"] as Reading[];
  for (const [i, row] of mocca.entries()) {
    if (row.kind !== "reported-percentage" || row.endpointType !== "biomarker" || row.cohort) continue;
    if (row.population?.endsWith(", sequenced tumours (MOCCA)")) mocca[i] = { ...row, cohort: "p145-mo-sequenced" };
    if (row.population?.endsWith(", tumours scored (MOCCA)")) mocca[i] = { ...row, cohort: "p145-mo-scored" };
  }
}

const ov = "ovarian-recurrent";
const lung = "metastatic-nsclc";
const additions: Record<string, SliceAddition> = {
  [lung]: {
    claims: [], bindings: [], defeaters: [], cohorts: [
      { id: "p145-bf-all", trial: "nct03178552", n: 471, overlapsWith: ["blood-tmb-pfs-cohort"], description: "BFAST cohort C, blood tumour mutational burden at least 10 on the trial assay. The analysis excluded one mistaken randomisation and includes the primary population at 16 or above." },
      { id: "p145-bf-safe", trial: "nct03178552", n: 455, containedIn: "p145-bf-all", description: "BFAST cohort C treated population, 234 on atezolizumab and 221 on chemotherapy, Table 3." },
      { id: "p145-bf-cdx", trial: "nct03178552", containedIn: "p145-bf-all", overlapsWith: ["blood-tmb-pfs-cohort"], description: "BFAST cohort C with at least 13.6 mutations per megabase by FoundationOne Liquid CDx, a post hoc analysis with a different assay." },
    ],
  },
  [ov]: {
    claims: [], bindings: [], defeaters: [], cohorts: [
      { id: "p145-mo-chemo", n: 16, containedIn: "mocca-cohort", description: "MOCCA chemotherapy recipients after one withdrawal before treatment." },
      { id: "p145-mo-no-switch", containedIn: "mocca-cohort", description: "Post hoc MOCCA survival analysis excluding patients who crossed over to durvalumab." },
      { id: "p145-mo-qol", containedIn: "mocca-cohort", description: "MOCCA participants with a baseline questionnaire and at least one assessment during cycles two to seven." },
      { id: "p145-mo-scored", n: 38, containedIn: "mocca-cohort", description: "MOCCA tumours scored for PD-L1." },
      { id: "p145-mo-sequenced", n: 35, containedIn: "mocca-cohort", description: "MOCCA tumours successfully sequenced from both treatment groups." },
      { id: "p145-mo-exposed", containedIn: "p145-mo-sequenced", description: "MOCCA participants with sequencing who received durvalumab, including crossover." },
      { id: "p145-mo-assigned", n: 23, containedIn: "p145-mo-exposed", description: "MOCCA participants with sequencing assigned to durvalumab at randomisation." },
    ],
  },
};

type Design = Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind" | "regimen"> & {
  slice: string; population: Situation;
};
const bf: Design = {
  slice: lung, population: { cancer: "nsclc", clinicalStage: ["III", "IV"], driverAlteration: ["no-egfr-alk"], resectability: ["locally-advanced", "metastatic"] },
  intervention: ["atezolizumab"], comparator: [{ kind: "strategy", id: "platinum-chemotherapy" }], comparatorKind: "active",
  regimen: "First-line BFAST cohort C, trial assay score at least 16",
};
const mo: Design = {
  slice: ov, population: ovarian, intervention: ["durvalumab"],
  comparator: [{ kind: "strategy", id: "physician-choice-chemotherapy" }], comparatorKind: "active",
  regimen: "Recurrent ovarian clear cell carcinoma after platinum",
};
function marker(positive: string, negative: string): Design {
  return { ...mo, regimen: "Tumour marker comparison within durvalumab recipients",
    intervention: [{ kind: "observation", id: positive }], comparator: [{ kind: "observation", id: negative }] };
}
const designs = {
  bf, all: { ...bf, regimen: "First-line BFAST cohort C, trial assay score at least 10" },
  cdx: { ...bf, regimen: "First-line BFAST cohort C, FoundationOne Liquid CDx at least 13.6 mutations per megabase" },
  mo, chemo: { slice: ov, population: ovarian, comparatorKind: "active",
    intervention: [{ kind: "strategy", id: "platinum-based-combination-chemotherapy" }],
    comparator: [{ kind: "strategy", id: "single-agent-chemotherapy" }] },
  pik: marker("pik3ca-mutant", "pik3ca-wild-type"), pathway: marker("pi3k-pathway-altered", "pi3k-pathway-unaltered"),
  erbb: marker("erbb2-amplified", "erbb2-not-amplified"),
} satisfies Record<string, Design>;

const limits = {
  early: "This interim analysis had short follow-up. Delayed progression cannot establish longer overall survival or separate the effects of initial and maintenance therapy.",
  gyGrade: "The safety analysis counted events regardless of cause until 30 days after the last dose. Both groups received chemotherapy.",
  gyFatal: "These few deaths cannot establish a difference in risk. Investigators considered a connection to the assigned treatment unlikely.",
  gyCardiac: "These counts include deaths regardless of cause. Investigators considered one cardiac arrest possibly related to pembrolizumab.",
  mmr: "Each repair cohort had its own test and follow-up duration. A favourable direction in both cannot establish an equal effect.",
  nested: "The repair-deficient population includes BRCA-mutant tumours. The nested cohorts share participants and the trial tested them in sequence.",
  review: "Central review reassessed progression in the same trial. It provides a check on the investigator assessment, without independent replication.",
  response: "The subgroup analyses were exploratory. The authors described a pattern without a test of whether the effect differed by prior response.",
  deaths: "Overall survival was immature. The percentages count deaths by the cutoff without accounting for different observation times or censoring.",
  exposure: "Median exposure was longer with rucaparib. These are crude percentages among those who started treatment.",
  stop: "The discontinuation comparison excludes disease progression and counts events that arose during treatment regardless of attribution.",
  all: "The broader population includes the primary group. The primary comparison missed its threshold, so the authors did not formally test this secondary endpoint.",
  allOs: "The testing hierarchy stopped at the primary endpoint. Subsequent immunotherapy was more common after chemotherapy and could affect overall survival.",
  local: "The trial was open label. Investigator and independent assessments differed and the primary comparison missed its significance threshold.",
  os: "The primary test failed, so this secondary survival analysis was descriptive. The hazard ratio interval included no difference.",
  landmark: "These fixed-time estimates were descriptive. They cannot replace the negative primary comparison across the full progression curves.",
  osLandmark: "The trial did not formally test secondary survival outcomes after the primary comparison failed. A fixed-time estimate cannot establish longer survival.",
  orr: "This secondary analysis was descriptive. Tumour shrinkage alone cannot establish a survival benefit.",
  later: "Treatment after study therapy was not randomly assigned. Later immunotherapy could affect the comparison of overall survival.",
  assay: "This post hoc analysis used another assay and a different cutoff. The descriptive result cannot overturn the primary test or validate a selection rule.",
  assayOs: "This was a post hoc comparison with a different assay. The survival interval included both benefit and harm.",
  histology: "BFAST cohort C missed its primary progression-free survival endpoint (stratified HR 0.77, 95% CI 0.59 to 1.00, P = 0.053). The report gives different nonsquamous point estimates in Results (0.65) and Discussion (0.68), and separate subgroup estimates cannot establish an interaction with histology.",
  central: "Independent review was secondary and the interval included benefit and harm. The same participants contributed to the investigator assessment.",
  bfSafety: "Safety includes only treated patients across the broader cohort. Fewer patients started chemotherapy than were assigned to it.",
  moPrimary: "One chemotherapy patient withdrew before treatment. The small open-label trial had wide intervals and cannot establish equivalence.",
  moOs: "Patients could switch from chemotherapy to durvalumab. The wide survival interval allows for benefit or harm.",
  moResponse: "The response comparison was imprecise. Few patients responded and the confidence interval for the difference included zero.",
  moSafety: "The study was small and chemotherapy varied by patient. Investigators judged treatment attribution in an open-label trial.",
  qol: "Only patients with baseline and follow-up questionnaires contributed. Missing responses varied by cycle and several domains were examined.",
  marker: "This exploratory analysis included crossover recipients with sequencing. A comparison within durvalumab recipients cannot establish benefit over chemotherapy.",
  erbb: "This exploratory analysis involved a small sequenced subset assigned to durvalumab. The interval was very wide and there was no treatment interaction test.",
  baseline: "This is a baseline characteristic in a small study. It cannot describe an effect of the assigned treatment.",
  stratified: "Adjustment for performance status used the same patients as the primary analysis. The interval still included no difference.",
  regimens: "Clinicians selected chemotherapy. This post hoc comparison can reflect differences between patients who received different regimens.",
  switch: "Removing patients according to treatment after randomisation breaks the original comparison. The resulting interval is wide.",
  fatal: "The treated groups were small. A rare fatal complication could go undetected.",
};

const pfs = "progression-free-survival";
const os = "overall-survival";
const ae = "adverse-event";
const qol = "quality-of-life";
const readings: [string, keyof typeof designs, Endpoint, keyof typeof limits, string][] = [
  ["bf-all-pfs", "all", pfs, "all", "In the broader trial population, the hazard ratio for progression or death was 0.91 with atezolizumab versus chemotherapy."],
  ["bf-all-os", "all", os, "allOs", "In the broader trial population, the hazard ratio for death was 0.99 with atezolizumab versus chemotherapy."],
  ["bf-pfs-med", "bf", pfs, "local", "In the primary population, median progression-free survival by investigator review was 4.5 months with atezolizumab and 4.3 months with chemotherapy."],
  ["bf-os-med", "bf", os, "os", "In the primary population, median overall survival was 13.3 months with atezolizumab and 10.3 months with chemotherapy."],
  ["bf-all-pfs-med", "all", pfs, "all", "In the broader trial population, median progression-free survival was 4.1 months with atezolizumab and 4.4 months with chemotherapy."],
  ["bf-all-os-med", "all", os, "allOs", "In the broader trial population, median overall survival was 10.8 months with atezolizumab and 10.4 months with chemotherapy."],
  ["bf-pfs-12", "bf", pfs, "landmark", "Estimated progression-free survival at 12 months was 24% with atezolizumab and 7% with chemotherapy."],
  ["bf-pfs-18", "bf", pfs, "landmark", "Estimated progression-free survival at 18 months was 14% with atezolizumab and 1% with chemotherapy."],
  ["bf-os-12", "bf", os, "osLandmark", "Estimated overall survival at 12 months was 52% with atezolizumab and 42% with chemotherapy."],
  ["bf-os-18", "bf", os, "osLandmark", "Estimated overall survival at 18 months was 42% with atezolizumab and 28% with chemotherapy."],
  ["bf-response", "bf", "objective-response", "orr", "Confirmed responses occurred in 26% with atezolizumab and 18% with chemotherapy in the primary population."],
  ["bf-later", "all", "treatment-received", "later", "In the broader population, 3.4% assigned atezolizumab and 42.2% assigned chemotherapy received subsequent immunotherapy."],
  ["bf-cdx-pfs-med", "cdx", pfs, "assay", "In the alternative assay analysis, median progression-free survival was 4.9 months with atezolizumab and 4.2 months with chemotherapy."],
  ["bf-cdx-pfs", "cdx", pfs, "assay", "In the alternative assay analysis, the hazard ratio for progression or death was 0.71 with atezolizumab versus chemotherapy."],
  ["bf-cdx-os-med", "cdx", os, "assayOs", "In the alternative assay analysis, median overall survival was 15.4 months with atezolizumab and 10.6 months with chemotherapy."],
  ["bf-cdx-os", "cdx", os, "assayOs", "In the alternative assay analysis, the hazard ratio for death was 0.75 with atezolizumab versus chemotherapy."],
  ["bf-histology", "bf", pfs, "histology", "In BFAST cohort C (first-line stage IIIB or IV NSCLC with blood tumour mutational burden at least 16), investigator-assessed progression-free survival with atezolizumab versus platinum-based chemotherapy had an unstratified hazard ratio of 0.65 (95% CI 0.48 to 0.88) in nonsquamous disease and 1.14 (95% CI 0.68 to 1.92) in squamous disease, within a trial that missed its primary progression-free survival endpoint (stratified hazard ratio 0.77, 95% CI 0.59 to 1.00, P = 0.053)."],
  ["bf-central", "bf", pfs, "central", "Independent review in the primary population gave a hazard ratio for progression or death of 1.11 with atezolizumab versus chemotherapy."],
  ["bf-grade34", "all", ae, "bfSafety", "Grade 3 or 4 treatment-related adverse events occurred in 18% with atezolizumab and 46% with chemotherapy."],
  ["bf-stop", "all", "treatment-discontinuation", "bfSafety", "Adverse events led to treatment withdrawal in 10% with atezolizumab and 20% with chemotherapy."],
  ["mo-pfs-med", "mo", pfs, "moPrimary", "Median progression-free survival was 7.6 weeks with durvalumab and 14.0 weeks with chemotherapy."],
  ["mo-pfs-6", "mo", pfs, "moPrimary", "Estimated progression-free survival at 6 months was 10% with durvalumab and 38% with chemotherapy."],
  ["mo-os-med", "mo", os, "moOs", "Median overall survival was 37.9 weeks with durvalumab and 40.6 weeks with chemotherapy."],
  ["mo-orr", "mo", "objective-response", "moResponse", "Objective responses occurred in 9.7% with durvalumab and 18.8% with chemotherapy."],
  ["mo-tox", "mo", ae, "moSafety", "Treatment-related adverse events occurred in 35.5% with durvalumab and 68.8% with chemotherapy."],
  ["mo-tox-rr", "mo", ae, "moSafety", "The risk ratio for a treatment-related adverse event was 0.52 with durvalumab versus chemotherapy."],
  ["mo-emotion", "mo", qol, "qol", "Mean emotional functioning scores were 7.0 points higher with durvalumab than chemotherapy, with an interval that included no difference."],
  ["mo-constipation", "mo", qol, "qol", "The mean difference in constipation scores with durvalumab versus chemotherapy was −18.6 points."],
  ["mo-neuropathy", "mo", qol, "qol", "The mean difference in peripheral neuropathy scores with durvalumab versus chemotherapy was −10.2 points."],
  ["mo-hair", "mo", qol, "qol", "The mean difference in hair loss scores with durvalumab versus chemotherapy was −19.5 points."],
  ["mo-pik3ca", "pik", "clinical-progression", "marker", "Among durvalumab recipients, the relative risk of remaining without progression for at least 12 weeks was 2.83 for PIK3CA-mutant versus wild-type tumours."],
  ["mo-pi3k", "pathway", "objective-response", "marker", "Among durvalumab recipients, the response risk ratio with versus without a PI3K pathway alteration was 4.67. The interval included no difference."],
  ["mo-erbb2", "erbb", pfs, "erbb", "Among patients assigned durvalumab with sequencing, the hazard ratio for progression or death with versus without ERBB2 amplification was 3.87."],
  ["mo-prior", "mo", "treatment-received", "baseline", "At entry, 71.0% in the durvalumab group and 75.0% in the chemotherapy group had received one prior treatment line."],
  ["mo-bev", "mo", "treatment-received", "baseline", "Before enrolment, 38.7% in the durvalumab group and 25.0% in the chemotherapy group had received bevacizumab."],
  ["mo-stratified", "mo", pfs, "stratified", "After stratification by performance status, the hazard ratio for progression or death was 1.8 with durvalumab versus chemotherapy."],
  ["mo-regimens", "chemo", pfs, "regimens", "Within the chemotherapy arm, median progression-free survival was 17.3 weeks with platinum combinations and 10.7 weeks with single agents."],
  ["mo-no-switch", "mo", os, "switch", "After excluding patients who switched to durvalumab, the hazard ratio for death with durvalumab versus chemotherapy was 1.34."],
  ["mo-fatal", "mo", ae, "fatal", "Investigators observed no treatment-related deaths in either arm."],
];

// Existing ids retain their bindings and claims. Give each newly identified
// estimate its own reading so that repeat analyses do not count as replication.
const results = new Map<string, Reading>();
for (const rows of Object.values(batch)) for (const row of rows) results.set(row.id, row);

for (const [key, route, endpoint, limitation, statement] of readings) {
  const result = "p145-" + key;
  const r = results.get(result);
  if (!r) throw new Error("Missing Pool 145 result " + result);
  const timeOrigin = r.timeOrigin;
  if (timeOrigin !== undefined && timeOrigin !== "randomization" && timeOrigin !== "start-of-treatment") {
    throw new Error("Unknown Pool 145 time origin for " + result);
  }
  const { slice, population, comparatorKind, ...contrast }: Design = designs[route];
  const extra = additions[slice];
  const limit = limits[limitation];
  const id = result + "-claim";
  const applicability: Record<string, string> = {};
  if (r.subgroup && !r.subgroup.prespecified) applicability.subgroup = limit;
  if (r.analysis === "post-hoc" || r.analysis === "exploratory") applicability.analysis = limit;
  if (r.maturity?.final === false) applicability.immature = limit;
  const safety = r.endpointType === "safety";
  const descriptive = safety || limitation === "baseline" || limitation === "later" || limitation === "deaths";
  const marker = limitation === "marker" || limitation === "erbb";
  const selected = limitation === "regimens" || limitation === "switch";
  if (!marker && !selected && !descriptive && r.kind === "relative-effect" && r.confidenceInterval && r.confidenceInterval.lower < 1 && r.confidenceInterval.upper > 1) {
    applicability.imprecise = limit;
  }
  extra.bindings.push({ result, population, endpoint, comparatorKind, ...contrast });
  extra.claims.push({
    id, situation: population, statement, ...contrast, outcome: { endpoint, timeOrigin },
    kind: safety ? "safety" : descriptive ? "rate" : marker || selected ? "prognosis" : "effect",
    evidence: [{
      result, direction: "supports", applicability,
      inference: descriptive ? "rate-description" : marker ? "prognostic-association"
        : selected ? "observational-comparison" : r.subgroup ? "randomized-subgroup" : "randomized-comparison",
    }],
  });
  extra.defeaters.push({
    id: id + "-limit", target: { claim: id }, basis: { result },
    kind: "undercutting", status: "residual", statement: limit,
  });
}

export function appendPool145(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra = additions[name];
  if (!extra) return;
  Object.assign(slice, {
    cohorts: [...slice.cohorts, ...extra.cohorts],
    bindings: [...slice.bindings, ...extra.bindings],
    claims: [...slice.claims, ...extra.claims],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}
