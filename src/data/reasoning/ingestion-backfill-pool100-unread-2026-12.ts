import results from "../paper-results-fulltext-pool100-unread-2026-12.json";
import type { Endpoint, EvidenceLine, InterventionItem, ResultBindingInput } from "@/lib/reasoning/argument";
import type { SliceAddition } from "./ingestion-backfill-2026-12";

// Public author manuscripts, NCBI PMC efetch JATS, SHA-256 of the unparsed responses.
// PMC10880046 e72f90eba892d975a5a80f8b2284a5761bdb492dd86c1a8f87e93c9f39469577
// PMC7616947 be3d38f26c3f22f9db48dc509d00ce33fa442a7d5f706e5837be1b655976b015
// PMC5548388 264d0b1f9a17e3f4703ba890c65a3c3308b7492bf24e1bd5d3a9c8313cee4775
// PMC5444881 5025d66c11cd607437eb2d6709f0705c1991e133c5b5a4e1f0f8827f88c2c132

const limits = {
  msPrimary: "The monitoring board recommended reporting at an interim analysis. More people declined dissection than observation. A survival difference remains possible.",
  msItt: "The main text gives no numerical intention-to-treat estimate. A non-significant test does not establish equivalent survival.",
  msRegional: "The primary survival comparison did not show a difference. These secondary findings depend on access to frequent nodal ultrasound and timely surgery.",
  msSub: "The trial had few large sentinel-node deposits. Within-group tests cannot rule out differences in the effect of surgery between subgroups.",
  msPath: "The model excluded molecular-only findings. This association within one arm cannot identify who benefits from dissection.",
  msNodes: "Surgery revealed deposits immediately. Surveillance relied on clinical or ultrasound detection over time, so ascertainment differed between arms.",
  msHarm: "The analysis followed the protocol groups. People declining surgery may have had a different risk of swelling.",
  msSeverity: "Severity was reported only among affected patients, pooled across arms. The authors did not assign a numerical toxicity grade.",
  msDecline: "This counts refusals before surgery among exclusions. It is not a rate of stopping treatment after it began.",
  msAll: "This prognostic model included people with molecular-only evidence of nodal disease. The main article gives no numerical estimate for this model.",
  rtMain: "The trial used long-term high-dose bicalutamide and older radiation techniques. It cannot establish the same effect for other hormone treatments.",
  rtCause: "Investigators centrally reviewed cause of death. The disease-specific definition included treatment complications and some deaths of unknown cause.",
  rtOther: "Death from causes other than prostate cancer is a competing event. The interval includes both lower and higher hazards.",
  rtPsa: "The detection limits for PSA changed during enrolment. Starting subsequent hormone therapy could count as recurrence.",
  rtSub: "These were post hoc comparisons. The authors found no significant variation in the metastasis effect across subgroups. Individual subgroup estimates are uncertain.",
  rtInteraction: "Investigators examined several subgroups after the fact. The main text gives no numerical interaction test, and within-group significance cannot establish an interaction.",
  rtAdhere: "These percentages measure continued tablet use. The paper does not give each reason for stopping or separate toxicity from other causes.",
  rtHarm: "These grades use the trial’s toxicity criteria. The trial did not use preventive measures for breast enlargement.",
  rtCardiac: "Only cardiac events reported as adverse events were collected. This comparison cannot exclude unreported cardiac harm.",
  radB: "The biochemical composite includes hormone treatment and death. It was added as a secondary endpoint and cannot establish a difference in survival.",
  radHormone: "Starting hormone therapy depends on clinical decisions. The manuscript abstract differs from the body. The published abstract agrees with the body hazard ratio.",
  radHormonePolicy: "Starting hormone therapy depends on clinical decisions, and the trial was open label. It does not measure control of prostate cancer directly.",
  radImmature: "This first report gives only the salvage policy result. Too few events had accrued to compare long-term outcomes between policies.",
  radSafety: "The table reports the highest grade per period. Participants can contribute to both periods. Its probability values compare grade distributions rather than single grades.",
  radConflict: "The pooled early cystitis count does not equal the sum of the printed arm counts. These arm counts need clarification.",
  radSerious: "These are events, so one participant may contribute more than once. Investigators considered only a minority probably related to treatment.",
  radSymptoms: "The trial was open label. Patients knew their assignment when rating symptoms and the difference did not persist at later assessments.",
  radBowelLong: "The trial was open label, so participants knew their assignment when rating bowel symptoms at 1 and 10 years.",
  radUptake: "The policies had different treatment triggers and observation windows. Starting treatment does not measure control of prostate cancer.",
  radConcomitant: "This analysis selects patients who began radiation. Hormone therapy was sometimes chosen clinically and sometimes separately randomised.",
  radFatal: "The footnote covers the listed radiation toxicities. It does not rule out deaths from other causes or rare fatal harm.",
  curbPfs: "The trial stopped early at a planned efficacy analysis. Progression follow-up ended after a year. The pooled result need not apply to each cancer separately.",
  curbEr: "Receptor status was examined in an exploratory analysis of a small cohort. The estimates were not shown.",
  curbSub: "The disease groups were prespecified but small. The trial stopped early. A difference in significance between the groups does not establish an interaction.",
  curbAdjusted: "Systemic therapy could change at enrolment. The adjusted analysis relies on the model and remains subject to early stopping and limited subgroup size.",
  curbOS: "The trial lacked power for survival and closed early. Many control patients later received radiation. The main text gives no numerical survival contrast.",
  curbTime: "Decisions to change systemic treatment were open label and left to clinicians. Treatment duration can reflect these choices as well as progression.",
  curbSites: "Multiple sites belonged to the same person. Local control at irradiated sites cannot establish control elsewhere.",
  curbProgress: "The comparison conditions on progression after randomisation. The cancer groups also differed in previous therapy and metastatic burden.",
  curbBreast: "Few participants provided paired plasma samples and no numerical comparison was reported. A null result cannot exclude differences between receptor groups.",
  curbBlood: "Only a subset provided paired samples. These are exploratory changes within an arm. They do not test the difference in change between arms.",
  curbAe: "Adverse events include events during systemic therapy. The table does not attribute each event to radiation. Patients can have more than one type of event.",
  curbRelated: "The investigator attribution is descriptive. The published abstract and manuscript disagree on the number affected.",
  curbDrop: "Leaving follow-up does not necessarily mean treatment was stopped. The analysis retained these participants as assigned.",
  curbQol: "Very few people remained progression free at later assessments. Investigators did not test the apparent decline statistically.",
  curbGrade: "These events were attributed to radiation by investigators. Systemic treatment and underlying disease can also produce symptoms.",
};

const additions: Record<string, SliceAddition> = {
  "melanoma-io": {
    bindings: [], claims: [], defeaters: [],
    cohorts: [
      { id: "p100-ms-all", description: "MSLT-II participants randomised after a positive sentinel node in cutaneous melanoma.", n: 1939, trial: "mslt-ii" },
      { id: "p100-ms-itt", description: "MSLT-II participants with melanoma evaluable by intention to treat.", n: 1934, containedIn: "p100-ms-all", trial: "mslt-ii" },
      { id: "p100-ms-pp", description: "MSLT-II participants with melanoma in the per-protocol analysis.", n: 1755, containedIn: "p100-ms-itt", trial: "mslt-ii" },
      { id: "p100-ms-op", description: "MSLT-II participants who underwent completion dissection per protocol.", n: 824, containedIn: "p100-ms-pp", trial: "mslt-ii" },
      { id: "p100-ms-watch", description: "MSLT-II participants followed by nodal ultrasound per protocol.", n: 931, containedIn: "p100-ms-pp", trial: "mslt-ii" },
      { id: "p100-ms-op-path", description: "MSLT-II participants with pathologically positive sentinel nodes under immediate dissection.", containedIn: "p100-ms-op", trial: "mslt-ii" },
      { id: "p100-ms-watch-path", description: "MSLT-II participants with pathologically positive sentinel nodes under ultrasound surveillance.", containedIn: "p100-ms-watch", trial: "mslt-ii" },
      { id: "p100-ms-declined", description: "MSLT-II exclusions from the dissection per-protocol analysis.", n: 143, containedIn: "p100-ms-all", trial: "mslt-ii" },
      { id: "p100-ms-swelling", description: "MSLT-II participants who developed lymphoedema in either arm.", containedIn: "p100-ms-pp", trial: "mslt-ii" },
    ],
  },
  "prostate-localised": {
    bindings: [], claims: [], defeaters: [],
    cohorts: [
      { id: "p100-rt-all", description: "RTOG 9601 participants randomised after prostatectomy.", n: 840, trial: "rtog-9601" },
      { id: "p100-rt-eligible", description: "RTOG 9601 eligible patients with detectable PSA after prostatectomy and no nodal involvement.", n: 760, containedIn: "p100-rt-all", trial: "rtog-9601" },
      { id: "p100-rad-all", description: "RADICALS-RT participants with recurrence risk factors after prostatectomy.", n: 1396, trial: "radicals-rt" },
      { id: "p100-rad-control", description: "RADICALS-RT participants assigned observation with early salvage radiotherapy.", n: 699, containedIn: "p100-rad-all", trial: "radicals-rt" },
      { id: "p100-rad-adj", description: "RADICALS-RT participants assigned adjuvant radiotherapy.", n: 697, containedIn: "p100-rad-all", trial: "radicals-rt" },
      { id: "p100-rad-early", description: "RADICALS-RT participants with early toxicity data after prostatectomy.", n: 1379, containedIn: "p100-rad-all", trial: "radicals-rt" },
      { id: "p100-rad-late", description: "RADICALS-RT participants with late toxicity data after prostatectomy.", n: 1282, containedIn: "p542-rad-late", trial: "radicals-rt" },
    ],
  },
  "metastatic-nsclc": {
    bindings: [], claims: [], defeaters: [],
    cohorts: [
      { id: "p100-curb-all", description: "CURB participants with oligoprogressive metastatic breast cancer or non-small-cell lung cancer.", n: 106, trial: "curb-oligoprogression" },
      { id: "p100-curb-lung", description: "CURB participants with oligoprogressive non-small-cell lung cancer.", n: 59, containedIn: "p100-curb-all", trial: "curb-oligoprogression" },
      { id: "p100-curb-breast", description: "CURB participants with oligoprogressive breast cancer.", n: 47, containedIn: "p100-curb-all", trial: "curb-oligoprogression" },
      { id: "p100-curb-sbrt", description: "CURB participants assigned stereotactic body radiotherapy and systemic care.", n: 55, containedIn: "p100-curb-all", trial: "curb-oligoprogression" },
      { id: "p100-curb-soc", description: "CURB participants assigned systemic therapy alone.", n: 51, containedIn: "p100-curb-all", trial: "curb-oligoprogression" },
      { id: "p100-curb-lung-rt", description: "CURB participants with lung cancer assigned to radiation and systemic therapy.", n: 31, containedIn: ["p100-curb-lung", "p100-curb-sbrt"], trial: "curb-oligoprogression" },
      { id: "p100-curb-lung-soc", description: "CURB participants with lung cancer assigned systemic therapy alone.", n: 28, containedIn: ["p100-curb-lung", "p100-curb-soc"], trial: "curb-oligoprogression" },
      { id: "p100-curb-breast-soc", description: "CURB participants with breast cancer assigned systemic therapy alone.", n: 23, containedIn: ["p100-curb-breast", "p100-curb-soc"], trial: "curb-oligoprogression" },
    ],
  },
  "breast-radiotherapy": {
    bindings: [], claims: [], defeaters: [],
    cohorts: [
    ],
  },
};

const operation: InterventionItem = { kind: "procedure", id: "completion-lymph-node-dissection" };
const surveillance: InterventionItem = { kind: "observation", id: "nodal-ultrasound-surveillance" };
const salvage: InterventionItem = { kind: "radiotherapy", id: "salvage-prostate-bed-radiotherapy" };
const adjuvant: InterventionItem = { kind: "radiotherapy", id: "adjuvant-postoperative-radiotherapy" };
const deferred: InterventionItem = { kind: "strategy", id: "observation-with-early-salvage-radiotherapy" };
const care: InterventionItem = { kind: "strategy", id: "standard-systemic-therapy" };
const sbrt: InterventionItem = { kind: "radiotherapy", id: "stereotactic-body-radiotherapy" };

function contrast(slice: string, cancer: string, regimen: string, intervention: InterventionItem[],
  comparator: InterventionItem[] = [], comparatorKind: ResultBindingInput["comparatorKind"] = comparator.length ? "active" : "none") {
  return { slice, situation: { cancer }, regimen, intervention, comparator, comparatorKind };
}
const melanoma = "melanoma-io";
const prostate = "prostate-localised";
const lung = "metastatic-nsclc";
const breast = "breast-radiotherapy";
const timing = "Adjuvant radiation versus observation with early salvage radiation after prostatectomy";
const curb = "Stereotactic radiation added to systemic care for oligoprogressive breast cancer or non-small-cell lung cancer";
const contrasts = {
  ms: contrast(melanoma, "stage-iii-melanoma", "Immediate completion dissection versus nodal ultrasound surveillance", [operation], [surveillance], "observation"),
  riskOp: contrast(melanoma, "stage-iii-melanoma", "Prognostic factors after immediate completion dissection", [operation]),
  riskWatch: contrast(melanoma, "stage-iii-melanoma", "Prognostic factors during nodal surveillance", [surveillance]),
  oneOp: contrast(melanoma, "stage-iii-melanoma", "Assignment to immediate completion dissection", [operation]),
  onePooled: contrast(melanoma, "stage-iii-melanoma", "Both MSLT-II groups pooled among people with lymphoedema", [{ kind: "strategy", id: "mslt-ii-pooled" }]),
  rt: contrast(prostate, "prostate-bcr", "Bicalutamide versus placebo with salvage radiation after prostatectomy", ["bicalutamide", salvage], [salvage], "placebo"),
  rad: contrast(prostate, "prostate", timing, [adjuvant], [deferred]),
  treated: contrast(prostate, "prostate", "Hormone treatment among radiation recipients under each timing policy", [adjuvant], [deferred]),
  oneAdj: contrast(prostate, "prostate", "Adjuvant radiotherapy policy", [adjuvant]),
  oneSalvage: contrast(prostate, "prostate", "Observation with early salvage radiation", [deferred]),
  oneRad: contrast(prostate, "prostate", "Both RADICALS-RT policies pooled", [{ kind: "strategy", id: "radicals-rt-pooled" }]),
  curb: contrast(lung, "metastatic-cancer", curb, [sbrt, care], [care]),
  lung: contrast(lung, "nsclc", "Stereotactic radiation added to systemic care for oligoprogressive NSCLC", [sbrt, care], [care]),
  breast: contrast(breast, "breast-cancer", "Stereotactic radiation added to systemic care for oligoprogressive breast cancer", [sbrt, care], [care]),
  progressors: contrast(lung, "metastatic-cancer", "Subsequent radiation among CURB participants who progressed", [sbrt, care], [care]),
  sites: contrast(lung, "metastatic-cancer", "New lesions in breast versus lung cancer under systemic care alone", [care]),
  oneSbrt: contrast(lung, "metastatic-cancer", "Stereotactic radiation arm of CURB", [sbrt, care]),
  oneLungRt: contrast(lung, "nsclc", "Paired blood samples with radiation and systemic therapy", [sbrt, care]),
  oneLungSoc: contrast(lung, "nsclc", "Paired blood samples with systemic therapy alone", [care]),
  oneBreast: contrast(breast, "breast-cancer", "Systemic care alone in the CURB breast cancer cohort", [care]),
};

// Only the fields needed to distinguish applicability and inference here.
// The complete batch is validated with PaperResultSchema in paper-results.ts.
type Row = {
  id: string;
  kind: string;
  endpointType: string;
  analysis?: string;
  maturity?: { note: string; final?: boolean };
  subgroup?: { definition: string; prespecified?: boolean };
  confidenceInterval?: { lower: number; upper: number };
};
const rows = new Map<string, Row>();
for (const batch of Object.values(results)) for (const row of batch) rows.set(row.id, row);

function cite(result: string, endpoint: Endpoint, design: keyof typeof contrasts, limit: keyof typeof limits, statement: string, head?: string) {
  const row = rows.get(result);
  if (!row) throw new Error("Missing Pool 100 result " + result);
  const { slice, situation, comparatorKind, ...arms } = contrasts[design];
  const data = additions[slice];
  const id = result + "-claim";
  const cited = head ?? result;
  const single = comparatorKind === "none";
  const prognostic = design === "riskOp" || design === "riskWatch" || design === "sites";
  const inference: EvidenceLine["inference"] = prognostic ? "prognostic-association" :
    single ? "single-arm" : design === "treated" || design === "progressors" ? "observational-comparison" :
    row.subgroup || design === "breast" || design === "lung" ? "randomized-subgroup" : "randomized-comparison";
  const kind = row.endpointType === "safety" ? "safety" : prognostic ? "prognosis" :
    row.kind === "relative-effect" ? "effect" : "rate";
  const note = limits[limit];
  const applicability: Record<string, string> = {};
  if (row.subgroup && !row.subgroup.prespecified) applicability.subgroup = note;
  if (row.analysis === "post-hoc" || row.analysis === "exploratory") applicability.analysis = note;
  if (row.maturity?.final === false) applicability.immature = note;
  const ci = row.confidenceInterval;
  if (kind === "effect" && ci && ci.lower < 1 && ci.upper > 1) {
    applicability.imprecise = "The confidence interval allows a higher or lower hazard.";
  }
  data.bindings.push({ result, population: situation, endpoint, ...arms, comparatorKind });
  data.claims.push({
    id, statement, situation, ...arms, outcome: { endpoint }, kind,
    evidence: [{ result: cited, direction: "supports", inference, applicability }],
  });
  data.defeaters.push({
    id: id + (single ? "-no-control" : "-limit"), target: { claim: id }, basis: { result: cited },
    kind: "undercutting", status: single ? "open" : "residual",
    statement: (single ? "This analysis has no concurrent treatment control. " : "") + note,
  });
}

export function appendPool100(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra = additions[name];
  if (!extra) return;
  Object.assign(slice, {
    cohorts: [...slice.cohorts, ...extra.cohorts],
    bindings: [...slice.bindings, ...extra.bindings],
    claims: [...slice.claims, ...extra.claims],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}

// MSLT-II. The reported rates are per protocol. Table 2 excludes molecular-only positivity.
cite("p100-ms-survival", "disease-specific-survival", "ms", "msPrimary",
  "At 3 years, melanoma-specific survival was 86% with dissection and 86% with ultrasound surveillance.");
cite("p100-ms-death-hr", "disease-specific-survival", "ms", "msPrimary",
  "The adjusted hazard ratio for death from melanoma with dissection versus surveillance was 1.08.");
cite("p100-ms-itt", "disease-specific-survival", "ms", "msItt",
  "The intention-to-treat analysis found no significant difference in melanoma-specific survival.");
cite("p100-ms-subgroups", "disease-specific-survival", "ms", "msSub",
  "No subgroup showed a statistically significant melanoma-specific survival advantage from dissection.");
cite("p100-ms-dfs", "disease-free-survival", "ms", "msRegional",
  "At 3 years, disease-free survival was 68% with dissection and 63% with surveillance.");
cite("p100-ms-nodes", "locoregional-recurrence-free", "ms", "msRegional",
  "At 3 years, regional nodal control was 92% with dissection and 77% with surveillance.");
cite("p100-ms-node-hr", "locoregional-recurrence", "ms", "msRegional",
  "For pathologically confirmed sentinel-node disease the adjusted hazard ratio for nodal recurrence with dissection was 0.31.");
cite("p100-ms-dmfs", "distant-disease-free-survival", "ms", "msRegional",
  "The adjusted hazard ratio for distant metastasis-free survival with dissection versus surveillance was 1.10.");
cite("p100-ms-detected", "locoregional-recurrence", "oneOp", "msNodes",
  "Pathology found melanoma in additional nodes in 11.5% of patients undergoing dissection.");
cite("p100-ms-involved-3y", "locoregional-recurrence", "ms", "msNodes",
  "By 3 years, nonsentinel-node metastases had been detected in 17.9% with dissection and 22.9% with surveillance.");
cite("p100-ms-involved-5y", "locoregional-recurrence", "ms", "msNodes",
  "By 5 years, nonsentinel-node metastases had been detected in 19.9% with dissection and 26.1% with surveillance.");
cite("p100-ms-oedema", "adverse-event", "ms", "msHarm",
  "Lymphoedema affected 24.1% after dissection and 6.3% with surveillance.");
cite("p100-ms-oedema-mild", "adverse-event", "onePooled", "msSeverity",
  "Among those with lymphoedema, 64% had mild swelling.");
cite("p100-ms-oedema-moderate", "adverse-event", "onePooled", "msSeverity",
  "Among those with lymphoedema, 33% had moderate swelling.");
cite("p100-ms-oedema-severe", "adverse-event", "onePooled", "msSeverity",
  "Among those with lymphoedema, 3% had severe swelling.");
cite("p100-ms-refusal", "treatment-received", "oneOp", "msDecline",
  "Of 143 patients excluded from the dissection per-protocol group, 140 declined surgery.");
cite("p100-ms-prognosis-op-sex", "disease-specific-survival", "riskOp", "msPath",
  "With dissection, the adjusted hazard ratio for melanoma death was 1.13 for male versus female.");
cite("p100-ms-prognosis-watch-sex", "disease-specific-survival", "riskWatch", "msPath",
  "With surveillance, the adjusted hazard ratio for melanoma death was 1.41 for male versus female.");
cite("p100-ms-prognosis-op-age", "disease-specific-survival", "riskOp", "msPath",
  "With dissection, the adjusted hazard ratio for melanoma death was 1.0 for each additional year of age.");
cite("p100-ms-prognosis-watch-age", "disease-specific-survival", "riskWatch", "msPath",
  "With surveillance, the adjusted hazard ratio for melanoma death was 1.01 for each additional year of age.");
cite("p100-ms-prognosis-op-mid", "disease-specific-survival", "riskOp", "msPath",
  "With dissection, the adjusted hazard ratio for melanoma death was 1.64 for intermediate Breslow thickness versus the thinnest category.");
cite("p100-ms-prognosis-watch-mid", "disease-specific-survival", "riskWatch", "msPath",
  "With surveillance, the adjusted hazard ratio for melanoma death was 2.46 for intermediate Breslow thickness versus the thinnest category.");
cite("p100-ms-prognosis-op-high", "disease-specific-survival", "riskOp", "msPath",
  "With dissection, the adjusted hazard ratio for melanoma death was 3.82 for the thickest versus the thinnest Breslow category.");
cite("p100-ms-prognosis-watch-high", "disease-specific-survival", "riskWatch", "msPath",
  "With surveillance, the adjusted hazard ratio for melanoma death was 4.32 for the thickest versus the thinnest Breslow category.");
cite("p100-ms-prognosis-op-ulcer", "disease-specific-survival", "riskOp", "msPath",
  "With dissection, the adjusted hazard ratio for melanoma death was 1.97 for ulceration present versus absent.");
cite("p100-ms-prognosis-watch-ulcer", "disease-specific-survival", "riskWatch", "msPath",
  "With surveillance, the adjusted hazard ratio for melanoma death was 2.17 for ulceration present versus absent.");
cite("p100-ms-prognosis-op-head", "disease-specific-survival", "riskOp", "msPath",
  "With dissection, the adjusted hazard ratio for melanoma death was 0.81 for head or neck versus arm or leg.");
cite("p100-ms-prognosis-watch-head", "disease-specific-survival", "riskWatch", "msPath",
  "With surveillance, the adjusted hazard ratio for melanoma death was 1.6 for head or neck versus arm or leg.");
cite("p100-ms-prognosis-op-trunk", "disease-specific-survival", "riskOp", "msPath",
  "With dissection, the adjusted hazard ratio for melanoma death was 1.26 for trunk versus arm or leg.");
cite("p100-ms-prognosis-watch-trunk", "disease-specific-survival", "riskWatch", "msPath",
  "With surveillance, the adjusted hazard ratio for melanoma death was 1.05 for trunk versus arm or leg.");
cite("p100-ms-prognosis-op-two", "disease-specific-survival", "riskOp", "msPath",
  "With dissection, the adjusted hazard ratio for melanoma death was 1.08 for two positive sentinel nodes versus one positive node.");
cite("p100-ms-prognosis-watch-two", "disease-specific-survival", "riskWatch", "msPath",
  "With surveillance, the adjusted hazard ratio for melanoma death was 1.27 for two positive sentinel nodes versus one positive node.");
cite("p100-ms-prognosis-op-many", "disease-specific-survival", "riskOp", "msPath",
  "With dissection, the adjusted hazard ratio for melanoma death was 1.17 for at least three positive sentinel nodes versus one positive node.");
cite("p100-ms-prognosis-watch-many", "disease-specific-survival", "riskWatch", "msPath",
  "With surveillance, the adjusted hazard ratio for melanoma death was 2.01 for at least three positive sentinel nodes versus one positive node.");
cite("p100-ms-prognosis-op-extra", "disease-specific-survival", "riskOp", "msPath",
  "With dissection, the adjusted hazard ratio for melanoma death was 1.78 for positive nonsentinel nodes versus negative nonsentinel nodes.");
cite("p100-ms-large-deposits", "disease-specific-survival", "ms", "msSub",
  "Patients with deposits larger than 1 mm did not show clear evidence of greater benefit from dissection.");
cite("p100-ms-full-op-thickness", "disease-specific-survival", "riskOp", "msAll",
  "When molecular findings were included, Breslow thickness was associated with melanoma-specific survival under dissection.");
cite("p100-ms-full-op-number", "disease-specific-survival", "riskOp", "msAll",
  "When molecular findings were included, the presence of a pathologically positive sentinel node was associated with melanoma-specific survival under dissection.");
cite("p100-ms-full-watch-thickness", "disease-specific-survival", "riskWatch", "msAll",
  "When molecular findings were included, Breslow thickness was associated with melanoma-specific survival under surveillance.");
cite("p100-ms-full-watch-number", "disease-specific-survival", "riskWatch", "msAll",
  "When molecular findings were included, the presence of a pathologically positive sentinel node was associated with melanoma-specific survival under surveillance.");
cite("p100-ms-full-watch-sex", "disease-specific-survival", "riskWatch", "msAll",
  "When molecular findings were included, male sex was associated with melanoma-specific survival under surveillance.");

// RTOG 9601. The eligible population excludes ineligible patients and one consent withdrawal.
cite("p100-rt-os-12y", "overall-survival", "rt", "rtMain",
  "At 12 years, the rate of overall survival was 76.3% with bicalutamide and 71.3% with placebo alongside salvage radiation.");
cite("p100-rt-os-hr", "overall-survival", "rt", "rtMain",
  "With salvage radiation, the hazard ratio for death from any cause with bicalutamide versus placebo was 0.77.");
cite("p100-rt-pc-12y", "prostate-cancer-mortality", "rt", "rtCause",
  "At 12 years, the rate of death from prostate cancer was 5.8% with bicalutamide and 13.4% with placebo alongside salvage radiation.");
cite("p100-rt-pc-hr", "prostate-cancer-mortality", "rt", "rtCause",
  "With salvage radiation, the hazard ratio for death from prostate cancer with bicalutamide versus placebo was 0.49.");
cite("p100-rt-met-12y", "distant-metastasis", "rt", "rtMain",
  "At 12 years, the rate of distant metastases was 14.5% with bicalutamide and 23% with placebo alongside salvage radiation.");
cite("p100-rt-met-hr", "distant-metastasis", "rt", "rtMain",
  "With salvage radiation, the hazard ratio for distant metastases with bicalutamide versus placebo was 0.63.");
cite("p100-rt-other-12y", "overall-survival", "rt", "rtOther",
  "At 12 years, the rate of death from other causes was 17.9% with bicalutamide and 15.3% with placebo alongside salvage radiation.");
cite("p100-rt-other-hr", "overall-survival", "rt", "rtOther",
  "With salvage radiation, the hazard ratio for death from other causes with bicalutamide versus placebo was 1.1.");
cite("p100-rt-second-12y", "biochemical-or-clinical-failure", "rt", "rtPsa",
  "At 12 years, the rate of second biochemical recurrence was 44% with bicalutamide and 67.9% with placebo alongside salvage radiation.");
cite("p100-rt-second-hr", "biochemical-or-clinical-failure", "rt", "rtPsa",
  "With salvage radiation, the hazard ratio for second biochemical recurrence with bicalutamide versus placebo was 0.48.");
cite("p100-rt-pc-deaths", "prostate-cancer-mortality", "rt", "rtCause",
  "Investigators counted 21 prostate cancer deaths with bicalutamide and 46 with placebo.");
cite("p100-rt-met-low", "distant-metastasis", "rt", "rtSub",
  "For Gleason scores two to six, 12-year metastasis incidence was 7.8% with bicalutamide and 16.5% with placebo.");
cite("p100-rt-met-low-hr", "distant-metastasis", "rt", "rtSub",
  "For Gleason scores two to six, the hazard ratio for metastasis with bicalutamide versus placebo was 0.64.");
cite("p100-rt-met-seven", "distant-metastasis", "rt", "rtSub",
  "For Gleason score seven, 12-year metastasis incidence was 15.4% with bicalutamide and 19.8% with placebo.");
cite("p100-rt-met-seven-hr", "distant-metastasis", "rt", "rtSub",
  "For Gleason score seven, the hazard ratio for metastasis with bicalutamide versus placebo was 0.8.");
cite("p100-rt-met-high", "distant-metastasis", "rt", "rtSub",
  "For Gleason scores eight to ten, 12-year metastasis incidence was 21.2% with bicalutamide and 44.7% with placebo.");
cite("p100-rt-met-high-hr", "distant-metastasis", "rt", "rtSub",
  "For Gleason scores eight to ten, the hazard ratio for metastasis with bicalutamide versus placebo was 0.35.");
cite("p100-rt-met-psa-low", "distant-metastasis", "rt", "rtSub",
  "For entry PSA below 0.7 ng/mL, 12-year metastasis incidence was 13.4% with bicalutamide and 17.1% with placebo.");
cite("p100-rt-met-psa-low-hr", "distant-metastasis", "rt", "rtSub",
  "For entry PSA below 0.7 ng/mL, the hazard ratio for metastasis with bicalutamide versus placebo was 0.76.");
cite("p100-rt-met-psa-mid", "distant-metastasis", "rt", "rtSub",
  "For entry PSA from 0.7 to 1.5 ng/mL, 12-year metastasis incidence was 17.4% with bicalutamide and 28.4% with placebo.");
cite("p100-rt-met-psa-mid-hr", "distant-metastasis", "rt", "rtSub",
  "For entry PSA from 0.7 to 1.5 ng/mL, the hazard ratio for metastasis with bicalutamide versus placebo was 0.67.");
cite("p100-rt-met-psa-high", "distant-metastasis", "rt", "rtSub",
  "For entry PSA above 1.5 ng/mL, 12-year metastasis incidence was 13.1% with bicalutamide and 31.1% with placebo.");
cite("p100-rt-met-psa-high-hr", "distant-metastasis", "rt", "rtSub",
  "For entry PSA above 1.5 ng/mL, the hazard ratio for metastasis with bicalutamide versus placebo was 0.36.");
cite("p100-rt-met-negative", "distant-metastasis", "rt", "rtSub",
  "For negative surgical margins, 12-year metastasis incidence was 22.9% with bicalutamide and 31.1% with placebo.");
cite("p100-rt-met-negative-hr", "distant-metastasis", "rt", "rtSub",
  "For negative surgical margins, the hazard ratio for metastasis with bicalutamide versus placebo was 0.79.");
cite("p100-rt-met-positive", "distant-metastasis", "rt", "rtSub",
  "For positive surgical margins, 12-year metastasis incidence was 11.8% with bicalutamide and 20.3% with placebo.");
cite("p100-rt-met-positive-hr", "distant-metastasis", "rt", "rtSub",
  "For positive surgical margins, the hazard ratio for metastasis with bicalutamide versus placebo was 0.56.");
cite("p100-rt-local", "local-recurrence", "rt", "rtPsa",
  "Local progression was less frequent with bicalutamide.");
cite("p100-rt-progression", "clinical-progression", "rt", "rtPsa",
  "Progression including biochemical recurrence was less frequent with bicalutamide.");
cite("p100-rt-os-psa", "overall-survival", "rt", "rtInteraction",
  "The authors singled out entry PSA as the exception to the non-significant survival interaction tests.");
cite("p100-rt-os-gleason", "overall-survival", "rt", "rtInteraction",
  "The survival analysis found no significant interaction between Gleason score and treatment.");
cite("p100-rt-os-margin", "overall-survival", "rt", "rtInteraction",
  "The survival analysis found no significant interaction between surgical margin status and treatment.");
cite("p100-rt-met-modifiers", "distant-metastasis", "rt", "rtSub",
  "The authors found no significant variation in the metastasis effect by baseline risk factors.");
cite("p100-rt-adherence-18m", "treatment-received", "rt", "rtAdhere",
  "At 18 months, 69.8% continued bicalutamide and 74.7% continued placebo.");
cite("p100-rt-adherence-24m", "treatment-received", "rt", "rtAdhere",
  "At 24 months, 67.2% continued bicalutamide and 68.6% continued placebo.");
cite("p100-rt-ae-urinary-3", "adverse-event", "rt", "rtHarm",
  "Grade 3 genitourinary events occurred in 7% with bicalutamide and 6% with placebo.");
cite("p100-rt-ae-urinary-4", "adverse-event", "rt", "rtHarm",
  "Grade 4 genitourinary events occurred in 0.3% with bicalutamide and 0.8% with placebo.");
cite("p100-rt-ae-hepatic-3", "adverse-event", "rt", "rtHarm",
  "Grade 3 hepatic toxicity occurred in 0.8% with bicalutamide and 0.3% with placebo.");
cite("p100-rt-ae-flush-3", "adverse-event", "rt", "rtHarm",
  "Grade 3 hot flashes occurred in 0.8% with bicalutamide and 0% with placebo.");
cite("p100-rt-ae-breast-3", "adverse-event", "rt", "rtHarm",
  "Grade 3 gynaecomastia occurred in 3.7% with bicalutamide and 0% with placebo.");
cite("p100-rt-ae-breast-any", "adverse-event", "rt", "rtHarm",
  "Any grade of gynaecomastia occurred in 69.7% with bicalutamide and 10.9% with placebo.");
cite("p100-rt-cardiac", "cardiac-event", "rt", "rtCardiac",
  "Reported cardiovascular deaths were not significantly more frequent with bicalutamide.");
cite("p100-rt-survival-psa", "overall-survival", "rt", "rtInteraction",
  "The authors described a larger survival benefit with bicalutamide in patients with high entry PSA.");
cite("p100-rt-survival-seven", "overall-survival", "rt", "rtInteraction",
  "The authors described a larger survival benefit with bicalutamide for Gleason score seven.");
cite("p100-rt-survival-high", "overall-survival", "rt", "rtInteraction",
  "In the small group with the highest Gleason scores, the survival difference did not reach statistical significance.");
cite("p100-rt-survival-margins", "overall-survival", "rt", "rtInteraction",
  "The authors described an apparently larger survival benefit with bicalutamide when surgical margins were positive.");
cite("p100-rt-early-urinary", "adverse-event", "rt", "rtHarm",
  "The trial found no significant difference in early urinary reactions between bicalutamide and placebo.");
cite("p100-rt-early-bowel", "adverse-event", "rt", "rtHarm",
  "The trial found no significant difference in early bowel reactions between bicalutamide and placebo.");
cite("p100-rt-early-blood", "adverse-event", "rt", "rtHarm",
  "The trial found no significant difference in early haematological reactions between bicalutamide and placebo.");

// RADICALS-RT. Compare timing policies, including participants who never required salvage treatment.
// Head claims superseded by the long-term 7.8-year report (PMID 38583574, pool 542) cite only the latest cut.
cite("p100-rad-bpfs-hr", "biochemical-or-clinical-failure", "rad", "radB",
  "In RADICALS-RT long-term follow-up, the hazard ratio for biochemical progression or another composite event with adjuvant versus early salvage radiation was 0.972 (95% confidence interval 0.758 to 1.247, p = 0.822).",
  "38583574-bpfs-hr");
cite("p100-rad-bpfs-events", "biochemical-or-clinical-failure", "rad", "radB",
  "In RADICALS-RT long-term follow-up, biochemical progression events occurred in 125 of 697 men under the adjuvant policy and 135 of 699 under early salvage.",
  "38583574-bpfs-events");
cite("p100-rad-hormone-hr", "time-to-treatment", "rad", "radHormonePolicy",
  "In RADICALS-RT long-term follow-up, the hazard ratio for starting non-protocol hormone therapy under the adjuvant versus salvage policy was 0.832 (95% confidence interval 0.589 to 1.176, p = 0.297).",
  "38583574-hormone-hr");
cite("p100-rad-hormone-5y", "treatment-received", "rad", "radHormone",
  "By 5 years, 7% under the adjuvant policy and 8% under the salvage policy had started non-protocol hormone therapy.");
cite("p100-rad-hormone-events", "treatment-received", "rad", "radHormonePolicy",
  "In RADICALS-RT long-term follow-up, 59 of 697 men started non-protocol hormone therapy under the adjuvant policy and 75 of 699 under salvage.",
  "38583574-hormone-events");
cite("p100-rad-ffdm", "distant-metastasis", "oneSalvage", "radImmature",
  "In the salvage policy group, freedom from distant metastases was 91% at 9 years.");
cite("p100-rad-deaths", "overall-survival", "oneSalvage", "radImmature",
  "The early salvage group had 26 deaths from any cause at this analysis.");
cite("p100-rad-pc", "prostate-cancer-mortality", "oneSalvage", "radImmature",
  "The early salvage group had 8 deaths attributed to prostate cancer at this analysis.");
cite("p100-rad-started", "treatment-received", "oneAdj", "radUptake",
  "In RADICALS-RT, 648 of 697 men in the adjuvant group reported starting radiation within 6 months.",
  "38583574-started-adj");
cite("p100-rad-salvage", "treatment-received", "oneSalvage", "radUptake",
  "In the salvage group, 223 of 699 started salvage radiation within five years.");
cite("p100-rad-waiting", "treatment-received", "oneSalvage", "radUptake",
  "In RADICALS-RT long-term follow-up, 82 of 699 men in the salvage group met PSA failure criteria without reported salvage radiation.",
  "38583574-waiting-salvage");
cite("p100-rad-concomitant", "treatment-received", "treated", "radConcomitant",
  "In RADICALS-RT long-term follow-up, among patients starting radiation, 156 of 650 under the adjuvant policy and 72 of 270 under salvage also received hormone therapy.",
  "38583574-concomitant-ht");
cite("p100-rad-ae-diarrhoea-3-early", "adverse-event", "rad", "radSafety",
  "In RADICALS-RT long-term follow-up, before two years, grade 3 diarrhoea affected 12 of 682 men under the adjuvant policy and 4 of 697 under salvage.",
  "38583574-ae-diarrhoea-3-early");
cite("p100-rad-ae-diarrhoea-3-late", "adverse-event", "rad", "radSafety",
  "In RADICALS-RT long-term follow-up, from two years onwards, grade 3 diarrhoea affected 5 of 662 men under the adjuvant policy and 2 of 681 under salvage.",
  "38583574-ae-diarrhoea-3-late");
cite("p100-rad-ae-diarrhoea-4-early", "adverse-event", "rad", "radSafety",
  "In RADICALS-RT long-term follow-up, before two years, grade 4 diarrhoea affected 0 of 682 men under the adjuvant policy and 0 of 697 under salvage.",
  "38583574-ae-diarrhoea-4-early");
cite("p100-rad-ae-diarrhoea-4-late", "adverse-event", "rad", "radSafety",
  "In RADICALS-RT long-term follow-up, from two years onwards, grade 4 diarrhoea affected 1 of 662 men under the adjuvant policy and 0 of 681 under salvage.",
  "38583574-ae-diarrhoea-4-late");
cite("p100-rad-ae-proctitis-3-early", "adverse-event", "rad", "radSafety",
  "In RADICALS-RT long-term follow-up, before two years, grade 3 proctitis affected 8 of 682 men under the adjuvant policy and 3 of 697 under salvage.",
  "38583574-ae-proctitis-3-early");
cite("p100-rad-ae-proctitis-3-late", "adverse-event", "rad", "radSafety",
  "In RADICALS-RT long-term follow-up, from two years onwards, grade 3 proctitis affected 8 of 662 men under the adjuvant policy and 2 of 681 under salvage.",
  "38583574-ae-proctitis-3-late");
cite("p100-rad-ae-proctitis-4-early", "adverse-event", "rad", "radSafety",
  "In RADICALS-RT long-term follow-up, before two years, grade 4 proctitis affected 0 of 682 men under the adjuvant policy and 0 of 697 under salvage.",
  "38583574-ae-proctitis-4-early");
cite("p100-rad-ae-proctitis-4-late", "adverse-event", "rad", "radSafety",
  "In RADICALS-RT long-term follow-up, from two years onwards, grade 4 proctitis affected 0 of 662 men under the adjuvant policy and 0 of 681 under salvage.",
  "38583574-ae-proctitis-4-late");
cite("p100-rad-ae-cystitis-3-early", "adverse-event", "rad", "radSafety",
  "In RADICALS-RT long-term follow-up, before two years, grade 3 cystitis affected 14 of 682 men under the adjuvant policy and 6 of 697 under salvage.",
  "38583574-ae-cystitis-3-early");
cite("p100-rad-ae-cystitis-3-late", "adverse-event", "rad", "radSafety",
  "In RADICALS-RT long-term follow-up, from two years onwards, grade 3 cystitis affected 7 of 662 men under the adjuvant policy and 7 of 681 under salvage.",
  "38583574-ae-cystitis-3-late");
cite("p100-rad-ae-cystitis-4-early", "adverse-event", "rad", "radSafety",
  "In RADICALS-RT long-term follow-up, before two years, grade 4 cystitis affected 1 of 682 men under the adjuvant policy and 0 of 697 under salvage.",
  "38583574-ae-cystitis-4-early");
cite("p100-rad-ae-cystitis-4-late", "adverse-event", "rad", "radSafety",
  "In RADICALS-RT long-term follow-up, from two years onwards, grade 4 cystitis affected 0 of 662 men under the adjuvant policy and 0 of 681 under salvage.",
  "38583574-ae-cystitis-4-late");
cite("p100-rad-ae-haematuria-3-early", "adverse-event", "rad", "radSafety",
  "In RADICALS-RT long-term follow-up, before two years, grade 3 haematuria affected 24 of 682 men under the adjuvant policy and 5 of 697 under salvage.",
  "38583574-ae-haematuria-3-early");
cite("p100-rad-ae-haematuria-3-late", "adverse-event", "rad", "radSafety",
  "In RADICALS-RT long-term follow-up, from two years onwards, grade 3 haematuria affected 30 of 662 men under the adjuvant policy and 5 of 681 under salvage.",
  "38583574-ae-haematuria-3-late");
cite("p100-rad-ae-haematuria-4-early", "adverse-event", "rad", "radSafety",
  "In RADICALS-RT long-term follow-up, before two years, grade 4 haematuria affected 0 of 682 men under the adjuvant policy and 0 of 697 under salvage.",
  "38583574-ae-haematuria-4-early");
cite("p100-rad-ae-haematuria-4-late", "adverse-event", "rad", "radSafety",
  "In RADICALS-RT long-term follow-up, from two years onwards, grade 4 haematuria affected 0 of 662 men under the adjuvant policy and 0 of 681 under salvage.",
  "38583574-ae-haematuria-4-late");
cite("p100-rad-ae-urethral-stricture-3-early", "adverse-event", "rad", "radSafety",
  "In RADICALS-RT long-term follow-up, before two years, grade 3 urethral stricture affected 44 of 682 men under the adjuvant policy and 32 of 697 under salvage.",
  "38583574-ae-urethral-stricture-3-early");
cite("p100-rad-ae-urethral-stricture-3-late", "adverse-event", "rad", "radSafety",
  "In RADICALS-RT long-term follow-up, from two years onwards, grade 3 urethral stricture affected 36 of 662 men under the adjuvant policy and 19 of 681 under salvage.",
  "38583574-ae-urethral-stricture-3-late");
cite("p100-rad-ae-urethral-stricture-4-early", "adverse-event", "rad", "radSafety",
  "In RADICALS-RT long-term follow-up, before two years, grade 4 urethral stricture affected 2 of 682 men under the adjuvant policy and 3 of 697 under salvage.",
  "38583574-ae-urethral-stricture-4-early");
cite("p100-rad-ae-urethral-stricture-4-late", "adverse-event", "rad", "radSafety",
  "In RADICALS-RT long-term follow-up, from two years onwards, grade 4 urethral stricture affected 0 of 662 men under the adjuvant policy and 3 of 681 under salvage.",
  "38583574-ae-urethral-stricture-4-late");
cite("p100-rad-stricture", "adverse-event", "rad", "radSafety",
  "Within 2 years, grade 3 or 4 urethral stricture affected 6% under the adjuvant policy and 4% under salvage.");
cite("p100-rad-blood-early", "adverse-event", "rad", "radSafety",
  "In the early period, grade 3 or 4 haematuria affected 3% under the adjuvant policy and less than 1% under salvage.");
cite("p100-rad-blood-late", "adverse-event", "rad", "radSafety",
  "In the late period, grade 3 or 4 haematuria affected 4% under the adjuvant policy and less than 1% under salvage.");
cite("p100-rad-serious", "adverse-event", "rad", "radSerious",
  "Investigators recorded 33 serious events under the adjuvant policy and 13 under salvage.");
cite("p100-rad-related", "adverse-event", "oneRad", "radSerious",
  "Investigators judged 3 serious events probably treatment related.");
cite("p100-rad-urinary", "urinary-incontinence", "rad", "radSymptoms",
  "In RADICALS-RT long-term follow-up, patients assigned adjuvant radiation reported significantly worse urinary incontinence at 1 year (p = 0.001), with lessening difference at later timepoints.",
  "38583574-urinary");
cite("p100-rad-bowel", "faecal-leakage", "rad", "radBowelLong",
  "In RADICALS-RT long-term follow-up, patients assigned adjuvant radiation reported significantly worse faecal incontinence at 1 year (p < 0.001) and still at 10 years (p = 0.017).",
  "38583574-bowel");
cite("p100-rad-fatal", "adverse-event", "rad", "radFatal",
  "In RADICALS-RT long-term follow-up, the RTOG radiation toxicity table reports no grade 5 events under either policy.",
  "38583574-fatal");
cite("p100-rad-time-adj", "time-to-treatment", "oneAdj", "radUptake",
  "Among those starting early adjuvant radiation, the median time from surgery was 4.9 months.");
cite("p100-rad-started-total", "treatment-received", "oneSalvage", "radUptake",
  "In RADICALS-RT long-term follow-up, 270 of 699 men (39%) in the salvage policy group had started salvage radiation following PSA failure.",
  "38583574-started-salvage");

// CURB. Pooled estimates are limited to oligoprogressive breast cancer and NSCLC.
cite("p100-curb-all-median", "progression-free-survival", "curb", "curbPfs",
  "In the pooled CURB population, median progression-free survival was 7.2 months with added stereotactic radiation and 3.2 months with systemic care alone.");
cite("p100-curb-all-hr", "progression-free-survival", "curb", "curbPfs",
  "In the pooled CURB population, the hazard ratio for progression or death with added stereotactic radiation was 0.53.");
cite("p100-curb-lung-median", "progression-free-survival", "lung", "curbSub",
  "In the lung cancer subgroup, median progression-free survival was 10 months with added stereotactic radiation and 2.2 months with systemic care alone.");
cite("p100-curb-lung-hr", "progression-free-survival", "lung", "curbSub",
  "In the lung cancer subgroup, the hazard ratio for progression or death with added stereotactic radiation was 0.41.");
cite("p100-curb-breast-median", "progression-free-survival", "breast", "curbSub",
  "In the breast cancer subgroup, median progression-free survival was 4.4 months with added stereotactic radiation and 4.2 months with systemic care alone.");
cite("p100-curb-breast-hr", "progression-free-survival", "breast", "curbSub",
  "In the breast cancer subgroup, the hazard ratio for progression or death with added stereotactic radiation was 0.78.");
cite("p100-curb-adjusted", "progression-free-survival", "lung", "curbAdjusted",
  "After adjustment, the hazard ratio for progression or death with added radiation in the lung cancer subgroup was 0.33.");
cite("p100-curb-adjusted-breast", "progression-free-survival", "breast", "curbAdjusted",
  "The adjusted analysis did not identify a progression-free survival benefit in breast cancer.");
cite("p100-curb-er", "progression-free-survival", "breast", "curbEr",
  "The exploratory breast cancer analysis by oestrogen receptor status also found no significant progression-free survival improvement.");
cite("p100-curb-all-os", "overall-survival", "curb", "curbOS",
  "The investigators reported no clear overall survival advantage from adding radiation in the full trial.");
cite("p100-curb-lung-os", "overall-survival", "lung", "curbOS",
  "The investigators reported no clear overall survival advantage from adding radiation in the lung cancer subgroup.");
cite("p100-curb-breast-os", "overall-survival", "breast", "curbOS",
  "The investigators reported no clear overall survival advantage from adding radiation in the breast cancer subgroup.");
cite("p100-curb-duration", "time-to-treatment", "curb", "curbTime",
  "Median time on current systemic therapy was 8.1 months with added radiation and 5.3 months with systemic therapy alone.");
cite("p100-curb-local", "local-treatment-failure", "oneSbrt", "curbSites",
  "None of the 114 irradiated lesions progressed during study follow-up.");
cite("p100-curb-salvage", "treatment-received", "progressors", "curbProgress",
  "After progression, 15 of 42 in the radiation arm and 26 of 44 in standard care received further or salvage stereotactic radiation.");
cite("p100-curb-new", "clinical-progression", "sites", "curbProgress",
  "Among those progressing on systemic therapy alone, new lesions appeared in 61% with breast cancer and 14% with lung cancer.");
cite("p100-curb-existing", "clinical-progression", "lung", "curbProgress",
  "In the lung cancer analysis, progression in existing lesions was reported in 26% with added radiation and 68% with standard care.");
cite("p100-curb-allele-rt", "ctdna-detection", "oneLungRt", "curbBlood",
  "In paired lung cancer samples, mutant allele fraction showed a significant decline with radiation.");
cite("p100-curb-allele-soc", "ctdna-detection", "oneLungSoc", "curbBlood",
  "In paired lung cancer samples, mutant allele fraction showed no significant change with systemic therapy alone.");
cite("p100-curb-allele-breast", "ctdna-detection", "breast", "curbBreast",
  "The breast cancer analysis found no significant difference in mutant allele changes overall or by oestrogen receptor status.");
cite("p100-curb-qol", "quality-of-life", "curb", "curbQol",
  "Investigators described similar quality of life across the treatment groups.");
cite("p100-curb-drop", "treatment-received", "oneBreast", "curbDrop",
  "A breast cancer participant in standard care left follow-up for off-protocol radiation.");
cite("p100-curb-withdraw", "treatment-received", "lung", "curbDrop",
  "The lung cohort had withdrawals before planned follow-up was complete in both arms.");
cite("p100-curb-ae-any", "adverse-event", "curb", "curbAe",
  "Grade 2 or worse events affected 34 of 55 with radiation and 21 of 51 with standard care.");
cite("p100-curb-ae-related", "adverse-event", "oneSbrt", "curbRelated",
  "The manuscript reports 8 patients with grade 2 or worse radiation-related toxicity.");
cite("p100-curb-ae-anemia-3", "adverse-event", "curb", "curbAe",
  "Grade 3 anemia was reported in 3 of 55 with added radiation and 0 of 51 with systemic care alone.");
cite("p100-curb-ae-inr-increased-3", "adverse-event", "curb", "curbAe",
  "Grade 3 inr increased was reported in 2 of 55 with added radiation and 0 of 51 with systemic care alone.");
cite("p100-curb-ae-lymphocyte-count-decreased-3", "adverse-event", "curb", "curbAe",
  "Grade 3 lymphocyte count decreased was reported in 12 of 55 with added radiation and 1 of 51 with systemic care alone.");
cite("p100-curb-ae-lymphocyte-count-decreased-4", "adverse-event", "curb", "curbAe",
  "Grade 4 lymphocyte count decreased was reported in 2 of 55 with added radiation and 1 of 51 with systemic care alone.");
cite("p100-curb-ae-neutrophil-count-decreased-3", "adverse-event", "curb", "curbAe",
  "Grade 3 neutrophil count decreased was reported in 6 of 55 with added radiation and 0 of 51 with systemic care alone.");
cite("p100-curb-ae-neutrophil-count-decreased-4", "adverse-event", "curb", "curbAe",
  "Grade 4 neutrophil count decreased was reported in 0 of 55 with added radiation and 1 of 51 with systemic care alone.");
cite("p100-curb-ae-platelet-count-decreased-3", "adverse-event", "curb", "curbAe",
  "Grade 3 platelet count decreased was reported in 2 of 55 with added radiation and 0 of 51 with systemic care alone.");
cite("p100-curb-ae-white-blood-cell-decreased-3", "adverse-event", "curb", "curbAe",
  "Grade 3 white blood cell decreased was reported in 5 of 55 with added radiation and 0 of 51 with systemic care alone.");
cite("p100-curb-ae-aspartate-aminotransferase-increased-3", "adverse-event", "curb", "curbAe",
  "Grade 3 aspartate aminotransferase increased was reported in 1 of 55 with added radiation and 0 of 51 with systemic care alone.");
cite("p100-curb-ae-hyperglycemia-3", "adverse-event", "curb", "curbAe",
  "Grade 3 hyperglycemia was reported in 4 of 55 with added radiation and 1 of 51 with systemic care alone.");
cite("p100-curb-ae-hyperglycemia-4", "adverse-event", "curb", "curbAe",
  "Grade 4 hyperglycemia was reported in 1 of 55 with added radiation and 0 of 51 with systemic care alone.");
cite("p100-curb-ae-hypocalcemia-4", "adverse-event", "curb", "curbAe",
  "Grade 4 hypocalcemia was reported in 0 of 55 with added radiation and 1 of 51 with systemic care alone.");
cite("p100-curb-ae-hypokalemia-3", "adverse-event", "curb", "curbAe",
  "Grade 3 hypokalemia was reported in 0 of 55 with added radiation and 1 of 51 with systemic care alone.");
cite("p100-curb-ae-hyponatremia-3", "adverse-event", "curb", "curbAe",
  "Grade 3 hyponatremia was reported in 1 of 55 with added radiation and 0 of 51 with systemic care alone.");
cite("p100-curb-ae-hypophosphatemia-3", "adverse-event", "curb", "curbAe",
  "Grade 3 hypophosphatemia was reported in 2 of 55 with added radiation and 0 of 51 with systemic care alone.");
cite("p100-curb-ae-dyspnea-3", "adverse-event", "curb", "curbAe",
  "Grade 3 dyspnea was reported in 0 of 55 with added radiation and 1 of 51 with systemic care alone.");
cite("p100-curb-ae-hypoxia-3", "adverse-event", "curb", "curbAe",
  "Grade 3 hypoxia was reported in 0 of 55 with added radiation and 1 of 51 with systemic care alone.");
cite("p100-curb-ae-pneumonitis-3", "adverse-event", "curb", "curbAe",
  "Grade 3 pneumonitis was reported in 1 of 55 with added radiation and 0 of 51 with systemic care alone.");
cite("p100-curb-ae-pain-3", "adverse-event", "curb", "curbAe",
  "Grade 3 pain was reported in 1 of 55 with added radiation and 0 of 51 with systemic care alone.");
cite("p100-curb-related-pneumonitis", "adverse-event", "oneSbrt", "curbGrade",
  "The investigators attributed 1 case of grade 3 pneumonitis to radiation.");
cite("p100-curb-related-pain", "adverse-event", "oneSbrt", "curbGrade",
  "The investigators attributed 2 cases of worsening pain across grades 2 and 3 to radiation.");
cite("p100-curb-lung-duration", "time-to-treatment", "lung", "curbTime",
  "The authors attributed the longer time on current systemic treatment mainly to the lung cancer subgroup.");
